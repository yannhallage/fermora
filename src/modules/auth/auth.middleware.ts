import type { RequestHandler, Response } from "express";
import { env, isAuthConfigured } from "../../config/env.js";
import { SupabaseConfigurationError } from "../../config/supabase.js";
import { readRequestCookie } from "../../core/middlewares/csrf.js";
import { AuthServiceUnavailableError } from "./auth.errors.js";
import { adminSessionCookieName } from "./auth.constants.js";
import { authService } from "./auth.service.js";

function noStore(response: Response): void {
  response.setHeader("Cache-Control", "private, no-store, max-age=0");
  response.setHeader("Pragma", "no-cache");
}

export function clearAdminSessionCookie(response: Response): void {
  response.clearCookie(adminSessionCookieName, {
    httpOnly: true,
    path: "/admin",
    sameSite: "strict",
    secure: env.NODE_ENV === "production",
  });
}

export function setAdminSessionCookie(response: Response, sessionId: string, maxAge: number): void {
  response.cookie(adminSessionCookieName, sessionId, {
    httpOnly: true,
    maxAge,
    path: "/admin",
    sameSite: "strict",
    secure: env.NODE_ENV === "production",
  });
}

function renderConfigurationError(response: Response, status = 503): void {
  response.status(status).render("layouts/auth", {
    authConfigured: isAuthConfigured,
    errorMessage: "L’authentification Supabase est indisponible. Vérifiez la configuration serveur.",
    meta: { title: "Authentification indisponible — FERMORA" },
    page: "pages/auth/unavailable",
    siteName: "FERMORA",
  });
}

function sessionIdFromRequest(request: Parameters<RequestHandler>[0]): string | undefined {
  return readRequestCookie(request, adminSessionCookieName);
}

export const requireAdmin: RequestHandler = async (request, response, next) => {
  noStore(response);
  const sessionId = sessionIdFromRequest(request);
  if (!sessionId) {
    response.redirect(303, "/admin/login");
    return;
  }

  try {
    const context = await authService.resolveSession(sessionId);
    if (!context) {
      clearAdminSessionCookie(response);
      response.redirect(303, "/admin/login");
      return;
    }
    if (context.flow === "recovery") {
      response.redirect(303, "/admin/set-password");
      return;
    }

    response.locals.admin = context.identity;
    next();
  } catch (error) {
    if (error instanceof SupabaseConfigurationError || error instanceof AuthServiceUnavailableError) {
      renderConfigurationError(response);
      return;
    }
    next(error);
  }
};

export const requireRecoverySession: RequestHandler = async (request, response, next) => {
  noStore(response);
  const sessionId = sessionIdFromRequest(request);
  if (!sessionId) {
    response.redirect(303, "/admin/login");
    return;
  }

  try {
    const context = await authService.resolveSession(sessionId);
    if (!context || context.flow !== "recovery") {
      clearAdminSessionCookie(response);
      response.redirect(303, "/admin/login");
      return;
    }

    response.locals.admin = context.identity;
    next();
  } catch (error) {
    if (error instanceof SupabaseConfigurationError || error instanceof AuthServiceUnavailableError) {
      renderConfigurationError(response);
      return;
    }
    next(error);
  }
};

export function getAdminSessionId(request: Parameters<RequestHandler>[0]): string | undefined {
  return sessionIdFromRequest(request);
}
