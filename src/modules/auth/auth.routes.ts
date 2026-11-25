import { Router } from "express";
import rateLimit from "express-rate-limit";
import { authController } from "./auth.controller.js";
import { verifyCsrfToken } from "../../core/middlewares/csrf.js";
import { requireRecoverySession } from "./auth.middleware.js";

function authRateLimit(limit: number, message: string) {
  return rateLimit({
    windowMs: 15 * 60 * 1000,
    limit,
    standardHeaders: true,
    legacyHeaders: false,
    handler: (_request, response) => {
      response.status(429).render("layouts/auth", {
        errorMessage: message,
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
