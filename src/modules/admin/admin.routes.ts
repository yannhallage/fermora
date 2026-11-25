import { Router } from "express";
import { verifyCsrfToken } from "../../core/middlewares/csrf.js";
import { authController } from "../auth/auth.controller.js";
import { requireAdmin } from "../auth/auth.middleware.js";
import { adminController } from "./admin.controller.js";

export const adminRoutes = Router();

adminRoutes.use(requireAdmin);
adminRoutes.get("/", (_request, response) =>
  response.redirect(303, "/admin/dashboard"),
);
adminRoutes.get("/dashboard", adminController.dashboard);
adminRoutes.get("/produits", adminController.products);
adminRoutes.get("/categories", adminController.categories);
adminRoutes.get("/medias", adminController.media);
adminRoutes.get("/demandes", adminController.quoteRequests);
adminRoutes.get("/messages", adminController.messages);
adminRoutes.get("/contenu", adminController.content);
adminRoutes.get("/galerie", adminController.gallery);
adminRoutes.get("/faq", adminController.faq);
adminRoutes.get("/parametres", adminController.settings);
adminRoutes.get("/compte", adminController.account);
adminRoutes.post("/logout", verifyCsrfToken, authController.logout);
