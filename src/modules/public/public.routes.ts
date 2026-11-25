import { Router } from "express";
import { publicController } from "./public.controller.js";

export const publicRoutes = Router();

publicRoutes.get("/api/public/products", publicController.products);
publicRoutes.get("/", publicController.home);
publicRoutes.post("/contact", publicController.contactUnavailable);
