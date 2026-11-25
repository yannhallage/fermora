import { createSupabasePrivilegedClient } from "../../config/supabase.js";
import type { AdminSessionRow, ProfileRole } from "../../core/types/database.js";
import { AuthStoreError } from "./auth.errors.js";

export type AdminProfile = {
  id: string;
  fullName: string;
  role: ProfileRole;
  isActive: boolean;
};

export type NewSessionRecord = Pick<
  AdminSessionRow,
  | "session_hash"
  | "user_id"
  | "encrypted_payload"
  | "iv"
  | "auth_tag"
  | "flow"
  | "access_expires_at"
  | "session_expires_at"
>;

export type UpdatedSessionRecord = Pick<
  AdminSessionRow,
  "encrypted_payload" | "iv" | "auth_tag" | "access_expires_at"
>;

export const authRepository = {
  async getAdminProfile(userId: string): Promise<AdminProfile | null> {
    const { data, error } = await createSupabasePrivilegedClient()
      .from("profiles")
      .select("id, full_name, role, is_active")
      .eq("id", userId)
      .maybeSingle();

    if (error) throw new AuthStoreError();
    if (!data) return null;

    return {
      id: data.id,
      fullName: data.full_name,
      role: data.role,
      isActive: data.is_active,
    };
  },

  async findSession(sessionHash: string): Promise<AdminSessionRow | null> {
    const { data, error } = await createSupabasePrivilegedClient()
      .from("admin_sessions")
      .select("*")
      .eq("session_hash", sessionHash)
      .maybeSingle();

    if (error) throw new AuthStoreError();
    return data;
  },

  async createSession(session: NewSessionRecord): Promise<void> {
    const { error } = await createSupabasePrivilegedClient()
      .from("admin_sessions")
      .insert(session);

    if (error) throw new AuthStoreError();
  },

  async updateSession(sessionHash: string, session: UpdatedSessionRecord): Promise<void> {
    const { error } = await createSupabasePrivilegedClient()
      .from("admin_sessions")
      .update({ ...session, updated_at: new Date().toISOString() })
      .eq("session_hash", sessionHash);

    if (error) throw new AuthStoreError();
  },

  async deleteSession(sessionHash: string): Promise<void> {
    const { error } = await createSupabasePrivilegedClient()
      .from("admin_sessions")
      .delete()
      .eq("session_hash", sessionHash);

    if (error) throw new AuthStoreError();
  },
};
