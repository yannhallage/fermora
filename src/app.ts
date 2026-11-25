import compression from "compression";
import express from "express";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { env } from "./config/env.js";
import { securityHeaders } from "./config/security.js";
import { publicController } from "./modules/public/public.controller.js";
import { routes } from "./routes/index.js";

const projectRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "..",
);
const publicDirectory = path.join(projectRoot, "public");

export const app = express();

app.disable("x-powered-by");
app.set("views", path.join(projectRoot, "views"));
app.set("view engine", "ejs");

app.use(securityHeaders);
app.use(compression());
app.use(express.urlencoded({ extended: false, limit: "16kb" }));
app.use(
  express.static(publicDirectory, {
    dotfiles: "deny",
    etag: true,
    fallthrough: true,
    index: false,
    maxAge: env.NODE_ENV === "production" ? "1d" : 0,
  }),
);
app.use(routes);
app.use(publicController.notFound);
app.use(publicController.error);

export default app;
