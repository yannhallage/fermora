import { randomBytes } from "node:crypto";
import type { Session } from "@supabase/supabase-js";
import { env } from "../../config/env.js";
import { createSupabaseAuthClient } from "../../config/supabase.js";
import type { AdminSessionFlow, AdminSessionRow } from "../../core/types/database.js";
import {
  decryptSessionPayload,
  encryptSessionPayload,
  hashOpaqueSessionId,
} from "./auth.crypto.js";
import {
  AuthServiceUnavailableError,
  InvalidCredentialsError,
  InvalidRecoveryTokenError,
  PasswordUpdateRejectedError,
} from "./auth.errors.js";
import { authRepository, type AdminProfile, type NewSessionRecord } from "./auth.repository.js";
import type { AuthContext, SessionTokenPayload } from "./auth.types.js";

const adminSessionLifetimeMs = 8 * 60 * 60 * 1000;
const recoverySessionLifetimeMs = 15 * 60 * 1000;
const tokenRefreshWindowMs = 60 * 1000;

type LiveSession = {
  authContext: AuthContext;
  client: ReturnType<typeof createSupabaseAuthClient>;
  hash: string;
  payload: SessionTokenPayload;
  row: AdminSessionRow;
};

function isTransientAuthError(error: { status?: number | undefined }): boolean {
  return error.status === undefined || error.status >= 500;
}

function sessionPayload(session: Session, flow: AdminSessionFlow): SessionTokenPayload {
  const fallbackExpiry = Math.floor((Date.now() + 60 * 60 * 1000) / 1000);

  return {
    accessToken: session.access_token,
    refreshToken: session.refresh_token,
    accessExpiresAt: (session.expires_at ?? fallbackExpiry) * 1000,
    flow,
  };
}

function isAdminProfile(profile: AdminProfile | null): profile is AdminProfile {
  return Boolean(
    profile &&
      profile.isActive &&
      (profile.role === "OWNER" || profile.role === "ADMIN"),
  );
}

async function persistSessionTokens(
  hash: string,
  payload: SessionTokenPayload,
): Promise<void> {
  const encrypted = encryptSessionPayload(payload);
  await authRepository.updateSession(hash, {
    encrypted_payload: encrypted.encryptedPayload,
    iv: encrypted.iv,
    auth_tag: encrypted.authTag,
    access_expires_at: new Date(payload.accessExpiresAt).toISOString(),
  });
}

async function createServerSession(
  userId: string,
  session: Session,
  flow: AdminSessionFlow,
  lifetimeMs: number,
): Promise<string> {
  const sessionId = randomBytes(32).toString("base64url");
  const hash = hashOpaqueSessionId(sessionId);
  const payload = sessionPayload(session, flow);
  const encrypted = encryptSessionPayload(payload);
  const now = Date.now();
  const record: NewSessionRecord = {
    session_hash: hash,
    user_id: userId,
    encrypted_payload: encrypted.encryptedPayload,
    iv: encrypted.iv,
    auth_tag: encrypted.authTag,
    flow,
    access_expires_at: new Date(payload.accessExpiresAt).toISOString(),
    session_expires_at: new Date(now + lifetimeMs).toISOString(),
  };

  await authRepository.createSession(record);
  return sessionId;
}

async function removeSession(hash: string): Promise<void> {
  try {
    await authRepository.deleteSession(hash);
  } catch {
    throw new AuthServiceUnavailableError();
  }
}

async function revokeSupabaseSession(session: Session): Promise<void> {
  try {
    const client = createSupabaseAuthClient();
    const { error: setSessionError } = await client.auth.setSession({
      access_token: session.access_token,
      refresh_token: session.refresh_token,
    });
    if (setSessionError) return;
    await client.auth.signOut({ scope: "local" });
  } catch {
    // A failed local sign-out must not create an application session.
  }
}

async function refreshPayload(
  client: ReturnType<typeof createSupabaseAuthClient>,
  payload: SessionTokenPayload,
): Promise<SessionTokenPayload | null> {
  const { data, error } = await client.auth.refreshSession({
    refresh_token: payload.refreshToken,
  });

  if (error) {
    if (isTransientAuthError(error)) throw new AuthServiceUnavailableError();
    return null;
  }
  if (!data.session) return null;

  return sessionPayload(data.session, payload.flow);
}

async function loadLiveSession(sessionId: string): Promise<LiveSession | null> {
  if (!/^[A-Za-z0-9_-]{43}$/.test(sessionId)) return null;

  const hash = hashOpaqueSessionId(sessionId);
  let row: AdminSessionRow | null;

  try {
    row = await authRepository.findSession(hash);
  } catch {
    throw new AuthServiceUnavailableError();
  }
  if (!row) return null;

  if (Date.parse(row.session_expires_at) <= Date.now()) {
    await removeSession(hash);
    return null;
  }

  let payload: SessionTokenPayload;
  try {
    payload = decryptSessionPayload(row);
  } catch {
    await removeSession(hash);
    return null;
  }

  const client = createSupabaseAuthClient();
  if (payload.accessExpiresAt <= Date.now() + tokenRefreshWindowMs) {
    const refreshed = await refreshPayload(client, payload);
    if (!refreshed) {
      await removeSession(hash);
      return null;
    }
    payload = refreshed;
    await persistSessionTokens(hash, payload);
  }

  let { data, error } = await client.auth.getUser(payload.accessToken);
  if (error && (error.status === 401 || error.status === 403)) {
    const refreshed = await refreshPayload(client, payload);
    if (!refreshed) {
      await removeSession(hash);
      return null;
    }
    payload = refreshed;
    await persistSessionTokens(hash, payload);
    ({ data, error } = await client.auth.getUser(payload.accessToken));
  }

  if (error) {
    if (isTransientAuthError(error)) throw new AuthServiceUnavailableError();
    await removeSession(hash);
    return null;
  }

  if (!data.user || data.user.id !== row.user_id) {
    await removeSession(hash);
    return null;
  }

  let profile: AdminProfile | null;
  try {
    profile = await authRepository.getAdminProfile(data.user.id);
  } catch {
    throw new AuthServiceUnavailableError();
  }

  if (!isAdminProfile(profile)) {
    await removeSession(hash);
    return null;
  }

  return {
    authContext: {
      flow: payload.flow,
      identity: {
        id: data.user.id,
        email: data.user.email ?? "",
        fullName: profile.fullName,
        role: profile.role,
      },
    },
    client,
    hash,
    payload,
    row,
  };
}

async function createAdminSessionFromSupabaseSession(
  session: Session,
  userId: string,
  flow: AdminSessionFlow,
  lifetimeMs: number,
): Promise<string> {
  try {
    return await createServerSession(userId, session, flow, lifetimeMs);
  } catch {
    await revokeSupabaseSession(session);
    throw new AuthServiceUnavailableError();
  }
}

export const authService = {
  async signIn(email: string, password: string): Promise<{
    admin: AuthContext["identity"];
    sessionId: string;
  }> {
    const client = createSupabaseAuthClient();
    const { data, error } = await client.auth.signInWithPassword({ email, password });

    if (error) {
      if (isTransientAuthError(error)) throw new AuthServiceUnavailableError();
      throw new InvalidCredentialsError();
    }
    if (!data.session || !data.user) throw new InvalidCredentialsError();

    let profile: AdminProfile | null;
    try {
      profile = await authRepository.getAdminProfile(data.user.id);
    } catch {
      await revokeSupabaseSession(data.session);
      throw new AuthServiceUnavailableError();
    }

    if (!isAdminProfile(profile)) {
      await revokeSupabaseSession(data.session);
      throw new InvalidCredentialsError();
    }

    const sessionId = await createAdminSessionFromSupabaseSession(
      data.session,
      data.user.id,
      "admin",
      adminSessionLifetimeMs,
    );

    return {
      admin: {
        id: data.user.id,
        email: data.user.email ?? email,
        fullName: profile.fullName,
        role: profile.role,
      },
      sessionId,
    };
  },

  async resolveSession(sessionId: string): Promise<AuthContext | null> {
    const liveSession = await loadLiveSession(sessionId);
    return liveSession?.authContext ?? null;
  },

  async signOut(sessionId: string): Promise<void> {
    const hash = hashOpaqueSessionId(sessionId);
    try {
      const row = await authRepository.findSession(hash);
      if (row && Date.parse(row.session_expires_at) > Date.now()) {
        const payload = decryptSessionPayload(row);
        const client = createSupabaseAuthClient();
        const { error } = await client.auth.setSession({
          access_token: payload.accessToken,
          refresh_token: payload.refreshToken,
        });
        if (!error) await client.auth.signOut({ scope: "local" });
      }
    } catch {
      // Always remove the local server session, even when Supabase is unreachable.
    }
    try {
      await authRepository.deleteSession(hash);
    } catch {
      throw new AuthServiceUnavailableError();
    }
  },

  async requestPasswordRecovery(email: string): Promise<void> {
    const { error } = await createSupabaseAuthClient().auth.resetPasswordForEmail(email, {
      redirectTo: `${env.APP_URL.replace(/\/$/, "")}/admin/reset-password`,
    });
    if (error) throw new AuthServiceUnavailableError();
  },

  async verifyRecoveryToken(tokenHash: string): Promise<string> {
    const { data, error } = await createSupabaseAuthClient().auth.verifyOtp({
      token_hash: tokenHash,
      type: "recovery",
    });

    if (error || !data.session || !data.user) throw new InvalidRecoveryTokenError();

    let profile: AdminProfile | null;
    try {
      profile = await authRepository.getAdminProfile(data.user.id);
    } catch {
      await revokeSupabaseSession(data.session);
      throw new AuthServiceUnavailableError();
    }

    if (!isAdminProfile(profile)) {
      await revokeSupabaseSession(data.session);
      throw new InvalidRecoveryTokenError();
    }

    return createAdminSessionFromSupabaseSession(
      data.session,
      data.user.id,
      "recovery",
      recoverySessionLifetimeMs,
    );
  },

  async changePassword(sessionId: string, password: string): Promise<void> {
    const liveSession = await loadLiveSession(sessionId);
    if (!liveSession || liveSession.authContext.flow !== "recovery") {
      throw new InvalidRecoveryTokenError();
    }

    const { error: setSessionError } = await liveSession.client.auth.setSession({
      access_token: liveSession.payload.accessToken,
      refresh_token: liveSession.payload.refreshToken,
    });
    if (setSessionError) throw new InvalidRecoveryTokenError();

    const { error } = await liveSession.client.auth.updateUser({ password });
    if (error) {
      if (isTransientAuthError(error)) throw new AuthServiceUnavailableError();
      throw new PasswordUpdateRejectedError();
    }

    try {
      await liveSession.client.auth.signOut({ scope: "global" });
    } finally {
      await removeSession(liveSession.hash);
    }
  },
};
