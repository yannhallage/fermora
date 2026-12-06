import multer from "multer";
import { Router } from "express";
import type { NextFunction, Request, Response } from "express";
import { verifyCsrfToken } from "../../core/middlewares/csrf.js";
import { authController } from "../auth/auth.controller.js";
import { requireAdmin } from "../auth/auth.middleware.js";
import { adminController } from "./admin.controller.js";

export const adminRoutes = Router();

const productImageUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 1, fields: 8, parts: 10 },
  fileFilter(_request, file, callback) {
    callback(null, ["image/jpeg", "image/png", "image/webp"].includes(file.mimetype));
  },
});

function parseProductImage(request: Request, response: Response, next: NextFunction): void {
  productImageUpload.single("image")(request, response, (error: unknown) => {
    if (!error) {
      next();
      return;
    }
    if (error instanceof multer.MulterError) {
      const errorCode = error.code === "LIMIT_FILE_SIZE" ? "image-too-large" : "image-invalid";
      response.redirect(303, `/admin/dashboard?error=${errorCode}`);
      return;
    }
    next(error);
  });
}

adminRoutes.use(requireAdmin);
adminRoutes.get("/", (_request, response) =>
  response.redirect(303, "/admin/dashboard"),
);
adminRoutes.get("/dashboard", adminController.dashboard);
adminRoutes.get("/produits", adminController.products);
adminRoutes.post("/produits", parseProductImage, verifyCsrfToken, adminController.createProduct);
adminRoutes.post("/produits/:productId/modifier", parseProductImage, verifyCsrfToken, adminController.updateProduct);
adminRoutes.post("/produits/:productId/supprimer", verifyCsrfToken, adminController.deleteProduct);
adminRoutes.get("/categories", adminController.categories);
adminRoutes.get("/medias", adminController.media);
adminRoutes.get("/demandes", adminController.quoteRequests);
adminRoutes.get("/messages", adminController.messages);
adminRoutes.get("/contenu", adminController.content);
adminRoutes.get("/galerie", adminController.gallery);
adminRoutes.get("/faq", adminController.faq);
adminRoutes.get("/parametres", (_request, response) => response.redirect(303, "/admin/dashboard"));
adminRoutes.post("/parametres/whatsapp", verifyCsrfToken, adminController.updateWhatsapp);
adminRoutes.get("/compte", adminController.account);
adminRoutes.post("/logout", verifyCsrfToken, authController.logout);
