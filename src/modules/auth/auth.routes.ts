import { Router } from "express";
import rateLimit from "express-rate-limit";
import { env, isAuthConfigured } from "../../config/env.js";
import { authController } from "./auth.controller.js";
import { verifyCsrfToken } from "../../core/middlewares/csrf.js";
import { requireRecoverySession } from "./auth.middleware.js";

function authRateLimit(limit: number, message: string) {
  return rateLimit({
    windowMs: 15 * 60 * 1000,
    limit,
    skip: () => env.NODE_ENV === "development",
    standardHeaders: true,
    legacyHeaders: false,
    handler: (request, response) => {
      const email =
        typeof request.body?.email === "string"
          ? request.body.email.slice(0, 254)
          : "";
      response.status(429).render("layouts/auth", {
        authConfigured: isAuthConfigured,
        email,
        errorMessage: message,
        infoMessage: "",
        meta: { title: "Trop de tentatives — FERMORA" },
        page: "pages/auth/login",
        siteName: "FERMORA",
      });
    },
  });
}

const loginLimiter = authRateLimit(5, "Trop de tentatives de connexion. Réessayez dans 15 minutes.");
const recoveryLimiter = authRateLimit(3, "Trop de demandes de récupération. Réessayez dans 15 minutes.");

export const authRoutes = Router();

authRoutes.get("/login", authController.loginForm);
authRoutes.post("/login", loginLimiter, verifyCsrfToken, authController.login);

authRoutes.get("/forgot-password", authController.forgotPasswordForm);
authRoutes.post(
  "/forgot-password",
  recoveryLimiter,
  verifyCsrfToken,
  authController.requestPasswordRecovery,
);

authRoutes.get("/reset-password", authController.recoveryLinkForm);
authRoutes.post(
  "/reset-password/verify",
  recoveryLimiter,
  verifyCsrfToken,
  authController.verifyRecoveryLink,
);

authRoutes.get("/set-password", requireRecoverySession, authController.setPasswordForm);
authRoutes.post(
  "/set-password",
  requireRecoverySession,
  verifyCsrfToken,
  authController.updatePassword,
);
