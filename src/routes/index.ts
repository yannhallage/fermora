import { Router } from "express";
import { attachCsrfToken } from "../core/middlewares/csrf.js";
import { publicController } from "../modules/public/public.controller.js";
import { publicRoutes } from "../modules/public/public.routes.js";
import { adminRoutes } from "../modules/admin/admin.routes.js";
import { authRoutes } from "../modules/auth/auth.routes.js";

export const routes = Router();

routes.get("/health", publicController.health);
routes.use("/admin", attachCsrfToken);
routes.use("/admin", authRoutes);
routes.use("/admin", adminRoutes);
routes.use(publicRoutes);
