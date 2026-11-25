import type { NextFunction, Request, Response } from "express";
import { env, isAuthConfigured } from "../../config/env.js";
import {
  rotateCsrfToken,
  readRequestCookie,
} from "../../core/middlewares/csrf.js";
import {
  adminSessionCookieName,
  adminSessionDurationMs,
  recoverySessionDurationMs,
} from "./auth.constants.js";
import {
  AuthServiceUnavailableError,
  AuthStoreError,
  InvalidCredentialsError,
  InvalidRecoveryTokenError,
  PasswordUpdateRejectedError,
} from "./auth.errors.js";
import {
  clearAdminSessionCookie,
  setAdminSessionCookie,
} from "./auth.middleware.js";
import {
  loginSchema,
  passwordRecoverySchema,
  recoveryTokenSchema,
  updatePasswordSchema,
} from "./auth.schemas.js";
import { authService } from "./auth.service.js";

const siteName = "FERMORA";

type AuthPageOptions = {
  errorMessage?: string;
  email?: string;
  infoMessage?: string;
  status?: number;
  tokenHash?: string;
};

function renderAuthPage(
  response: Response,
  page: string,
  title: string,
  options: AuthPageOptions = {},
): void {
  response.setHeader("Cache-Control", "private, no-store, max-age=0");
  response.setHeader("Pragma", "no-cache");
  response.status(options.status ?? 200).render("layouts/auth", {
    authConfigured: isAuthConfigured,
    email: options.email ?? "",
    errorMessage: options.errorMessage,
    infoMessage: options.infoMessage,
    meta: { title },
    page,
    siteName,
    tokenHash: options.tokenHash,
  });
}

function handleAuthError(
  response: Response,
  error: unknown,
  page: string,
  title: string,
  email = "",
): boolean {
  if (error instanceof InvalidCredentialsError) {
    renderAuthPage(response, page, title, {
      email,
      errorMessage: "Email ou mot de passe incorrect, ou compte non autorisé.",
      status: 401,
    });
    return true;
  }
  if (error instanceof InvalidRecoveryTokenError) {
    renderAuthPage(
      response,
      "pages/auth/verify-recovery",
      "Lien expiré — FERMORA",
      {
        errorMessage:
          "Ce lien de récupération est invalide ou a expiré. Demandez-en un nouveau.",
        status: 400,
      },
    );
    return true;
  }
  if (error instanceof PasswordUpdateRejectedError) {
    renderAuthPage(
      response,
      "pages/auth/set-password",
      "Nouveau mot de passe — FERMORA",
      {
        errorMessage:
          "Choisissez un mot de passe accepté par les règles Supabase et réessayez.",
        status: 422,
      },
    );
    return true;
  }
  if (
    error instanceof AuthServiceUnavailableError ||
    error instanceof AuthStoreError
  ) {
    renderAuthPage(response, page, title, {
      email,
      errorMessage:
        "Le service d’authentification est indisponible. Aucun changement n’a été confirmé.",
      status: 503,
    });
    return true;
  }
  return false;
}

function submittedEmail(request: Request): string {
  return typeof request.body?.email === "string"
    ? request.body.email.slice(0, 254)
    : "";
}

export const authController = {
  async loginForm(request: Request, response: Response): Promise<void> {
    const sessionId = readRequestCookie(request, adminSessionCookieName);
    if (sessionId) {
      try {
        const context = await authService.resolveSession(sessionId);
        if (context?.flow === "admin") {
          response.redirect(303, "/admin/dashboard");
          return;
        }
        if (context?.flow === "recovery") {
          response.redirect(303, "/admin/set-password");
          return;
        }
      } catch {
        clearAdminSessionCookie(response);
      }
    }

    const updated = request.query.updated === "1";
    renderAuthPage(response, "pages/auth/login", "Connexion — FERMORA", {
      ...(updated
        ? { infoMessage: "Le mot de passe a été mis à jour. Connectez-vous à nouveau." }
        : {}),
    });
  },

  async login(
    request: Request,
    response: Response,
    next: NextFunction,
  ): Promise<void> {
    const parsed = loginSchema.safeParse(request.body);
    const email = submittedEmail(request);

    if (!parsed.success) {
      renderAuthPage(response, "pages/auth/login", "Connexion — FERMORA", {
        email,
        errorMessage: "Saisissez un email valide et votre mot de passe.",
        status: 422,
      });
      return;
    }

    if (!isAuthConfigured) {
      renderAuthPage(response, "pages/auth/login", "Connexion — FERMORA", {
        email,
        errorMessage:
          "Configurez Supabase dans le fichier .env avant d’activer la connexion.",
        status: 503,
      });
      return;
    }

    try {
      const result = await authService.signIn(
        parsed.data.email,
        parsed.data.password,
      );
      setAdminSessionCookie(response, result.sessionId, adminSessionDurationMs);
      rotateCsrfToken(response);
      response.redirect(303, "/admin/dashboard");
    } catch (error) {
      if (
        handleAuthError(
          response,
          error,
          "pages/auth/login",
          "Connexion — FERMORA",
          email,
        )
      )
        return;
      next(error);
    }
  },

  forgotPasswordForm(request: Request, response: Response): void {
    const requested = request.query.demande === "1";
    renderAuthPage(
      response,
      "pages/auth/forgot-password",
      "Récupération du mot de passe — FERMORA",
      {
        ...(requested
          ? {
              infoMessage:
                "Si cette adresse correspond à un compte autorisé, Supabase enverra les instructions de récupération.",
            }
          : {}),
      },
    );
  },

  async requestPasswordRecovery(
    request: Request,
    response: Response,
    next: NextFunction,
  ): Promise<void> {
    const parsed = passwordRecoverySchema.safeParse(request.body);
    const email = submittedEmail(request);

    if (!parsed.success) {
      renderAuthPage(
        response,
        "pages/auth/forgot-password",
        "Récupération du mot de passe — FERMORA",
        {
          email,
          errorMessage: "Saisissez une adresse email valide.",
          status: 422,
        },
      );
      return;
    }
    if (!isAuthConfigured) {
      renderAuthPage(
        response,
        "pages/auth/forgot-password",
        "Récupération du mot de passe — FERMORA",
        {
          email,
          errorMessage:
            "Configurez Supabase dans le fichier .env avant d’activer la récupération.",
          status: 503,
        },
      );
      return;
    }

    try {
      await authService.requestPasswordRecovery(parsed.data.email);
      response.redirect(303, "/admin/forgot-password?demande=1");
    } catch (error) {
      if (
        handleAuthError(
          response,
          error,
          "pages/auth/forgot-password",
          "Récupération du mot de passe — FERMORA",
          email,
        )
      )
        return;
      next(error);
    }
  },

  recoveryLinkForm(request: Request, response: Response): void {
    const parsed = recoveryTokenSchema.safeParse({
      token_hash: request.query.token_hash,
    });
    if (!parsed.success || request.query.type !== "recovery") {
      renderAuthPage(
        response,
        "pages/auth/verify-recovery",
        "Lien expiré — FERMORA",
        {
          errorMessage:
            "Ce lien de récupération est invalide ou a expiré. Demandez-en un nouveau.",
          status: 400,
        },
      );
      return;
    }

    renderAuthPage(
      response,
      "pages/auth/verify-recovery",
      "Vérification du lien — FERMORA",
      {
        tokenHash: parsed.data.token_hash,
      },
    );
  },

  async verifyRecoveryLink(
    request: Request,
    response: Response,
    next: NextFunction,
  ): Promise<void> {
    const parsed = recoveryTokenSchema.safeParse(request.body);
    if (!parsed.success) {
      renderAuthPage(
        response,
        "pages/auth/verify-recovery",
        "Lien expiré — FERMORA",
        {
          errorMessage:
            "Ce lien de récupération est invalide ou a expiré. Demandez-en un nouveau.",
          status: 400,
        },
      );
      return;
    }

    try {
      const sessionId = await authService.verifyRecoveryToken(
        parsed.data.token_hash,
      );
      setAdminSessionCookie(response, sessionId, recoverySessionDurationMs);
      rotateCsrfToken(response);
      response.redirect(303, "/admin/set-password");
    } catch (error) {
      if (
        handleAuthError(
          response,
          error,
          "pages/auth/verify-recovery",
          "Lien expiré — FERMORA",
        )
      )
        return;
      next(error);
    }
  },

  setPasswordForm(_request: Request, response: Response): void {
    renderAuthPage(
      response,
      "pages/auth/set-password",
      "Nouveau mot de passe — FERMORA",
    );
  },

  async updatePassword(
    request: Request,
    response: Response,
    next: NextFunction,
  ): Promise<void> {
    const parsed = updatePasswordSchema.safeParse(request.body);
    if (!parsed.success) {
      renderAuthPage(
        response,
        "pages/auth/set-password",
        "Nouveau mot de passe — FERMORA",
        {
          errorMessage:
            parsed.error.issues[0]?.message ??
            "Vérifiez le nouveau mot de passe.",
          status: 422,
        },
      );
      return;
    }

    const sessionId = readRequestCookie(request, adminSessionCookieName);
    if (!sessionId) {
      clearAdminSessionCookie(response);
      response.redirect(303, "/admin/login");
      return;
    }

    try {
      await authService.changePassword(sessionId, parsed.data.password);
      clearAdminSessionCookie(response);
      response.redirect(303, "/admin/login?updated=1");
    } catch (error) {
      if (
        handleAuthError(
          response,
          error,
          "pages/auth/set-password",
          "Nouveau mot de passe — FERMORA",
        )
      )
        return;
      next(error);
    }
  },

  async logout(request: Request, response: Response): Promise<void> {
    const sessionId = readRequestCookie(request, adminSessionCookieName);
    clearAdminSessionCookie(response);
    response.clearCookie("fermora_admin_csrf", {
      httpOnly: true,
      path: "/admin",
      sameSite: "strict",
      secure: env.NODE_ENV === "production",
    });

    if (sessionId) {
      try {
        await authService.signOut(sessionId);
      } catch {
        // The opaque cookie is cleared even if Supabase cannot be reached.
      }
    }
    response.redirect(303, "/admin/login");
  },
};
