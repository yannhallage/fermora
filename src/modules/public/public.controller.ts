import type { NextFunction, Request, Response } from "express";
import { appConfig } from "../../config/app.config.js";
import { env } from "../../config/env.js";
import { homeQuerySchema } from "./public.schemas.js";
import { publicService } from "./public.service.js";

function renderPage(
  response: Response,
  page: string,
  title: string,
  description: string,
  status = 200,
): void {
  response.status(status).render("layouts/public", {
    currentYear: new Date().getFullYear(),
    meta: {
      canonical: `${appConfig.url}/`,
      description,
      title,
    },
    page,
    site: appConfig,
  });
}

export const publicController = {
  home(request: Request, response: Response): void {
    const parsedQuery = homeQuerySchema.safeParse(request.query);
    const query = parsedQuery.success
      ? {
          ...(parsedQuery.data.categorie
            ? { category: parsedQuery.data.categorie }
            : {}),
          ...(parsedQuery.data.recherche
            ? { search: parsedQuery.data.recherche }
            : {}),
        }
      : {};

    response.render("layouts/public", {
      ...publicService.getHomePage(query),
      currentYear: new Date().getFullYear(),
      meta: {
        canonical: `${appConfig.url}/`,
        description:
          "Découvrez Fermora, son exploitation agricole, ses volailles et ses produits. Contactez-nous pour vos besoins en détail ou en gros.",
        title: "FERMORA — De la ferme à votre table",
      },
      page: "pages/public/home",
      site: appConfig,
    });
  },

  contactUnavailable(_request: Request, response: Response): void {
    renderPage(
      response,
      "pages/public/contact-unavailable",
      "Contact — FERMORA",
      "Le formulaire de contact n’est pas encore activé.",
      501,
    );
  },

  health(_request: Request, response: Response): void {
    response.status(200).json({ status: "ok", environment: env.NODE_ENV });
  },

  notFound(_request: Request, response: Response): void {
    renderPage(
      response,
      "errors/404",
      "Page introuvable — FERMORA",
      "La page demandée est introuvable.",
      404,
    );
  },

  error(
    error: unknown,
    _request: Request,
    response: Response,
    next: NextFunction,
  ): void {
    if (response.headersSent) {
      next(error);
      return;
    }

    console.error("Erreur de rendu HTTP", error);
    renderPage(
      response,
      "errors/500",
      "Erreur — FERMORA",
      "Une erreur est survenue lors du chargement de cette page.",
      500,
    );
  },
};
