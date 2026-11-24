import { Router } from "express";
import { publicController } from "../modules/public/public.controller.js";
import { publicRoutes } from "../modules/public/public.routes.js";

export const routes = Router();

routes.get("/health", publicController.health);
routes.use(publicRoutes);
