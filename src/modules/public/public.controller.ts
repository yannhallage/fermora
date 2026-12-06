import type { NextFunction, Request, Response } from "express";
import { appConfig } from "../../config/app.config.js";
import { env } from "../../config/env.js";
import { homeQuerySchema } from "./public.schemas.js";
import { publicService } from "./public.service.js";
import { settingsService } from "../settings/settings.service.js";
import type { HomeViewModel } from "./public.types.js";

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
  async home(request: Request, response: Response, next: NextFunction): Promise<void> {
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

    let homePage: HomeViewModel;
    let catalogueUnavailable = false;
    try {
      homePage = await publicService.getHomePage(query);
    } catch (error) {
      console.error("Catalogue public indisponible", error);
      homePage = publicService.emptyHomePage(query);
      catalogueUnavailable = true;
    }

    const site = await settingsService.getPublicSite();
    try {
      response.render("layouts/public", {
        ...homePage,
        catalogueUnavailable,
        currentYear: new Date().getFullYear(),
        meta: {
          canonical: `${appConfig.url}/`,
          description:
            "Découvrez Fermora, son exploitation agricole, ses volailles et ses produits. Contactez-nous pour vos besoins en détail ou en gros.",
          title: "FERMORA — De la ferme à votre table",
        },
        page: "pages/public/home",
        site,
      });
    } catch (error) {
      next(error);
    }
  },

  async products(request: Request, response: Response): Promise<void> {
    const parsedQuery = homeQuerySchema.safeParse(request.query);
    if (!parsedQuery.success) {
      response.status(400).json({ error: "Paramètres de recherche invalides." });
      return;
    }
    const query = {
      ...(parsedQuery.data.categorie ? { category: parsedQuery.data.categorie } : {}),
      ...(parsedQuery.data.recherche ? { search: parsedQuery.data.recherche } : {}),
    };

    try {
      const result = await publicService.getHomePage(query);
      response.setHeader("Cache-Control", "public, max-age=30, stale-while-revalidate=120");
      response.json(result);
    } catch (error) {
      console.error("Chargement asynchrone du catalogue impossible", error);
      response.status(503).json({ error: "Le catalogue est temporairement indisponible." });
    }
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
