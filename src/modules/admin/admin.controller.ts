import type { Request, Response } from "express";
import { adminService, type AdminSection } from "./admin.service.js";

function renderSection(response: Response, section: AdminSection): void {
  const adminPage = adminService.getPage(section);
  const template =
    section === "dashboard"
      ? "pages/admin/dashboard"
      : section === "compte"
        ? "pages/admin/account"
        : "pages/admin/module";

  response.setHeader("Cache-Control", "private, no-store, max-age=0");
  response.setHeader("Pragma", "no-cache");
  response.render("layouts/admin", {
    activeSection: section,
    adminPage,
    currentYear: new Date().getFullYear(),
    meta: { title: `${adminPage.title} — FERMORA Administration` },
    navigation: adminService.getNavigation(),
    page: template,
    siteName: "FERMORA",
  });
}

export const adminController = {
  dashboard(_request: Request, response: Response): void {
    renderSection(response, "dashboard");
  },
  products(_request: Request, response: Response): void {
    renderSection(response, "produits");
  },
  categories(_request: Request, response: Response): void {
    renderSection(response, "categories");
  },
  media(_request: Request, response: Response): void {
    renderSection(response, "medias");
  },
  quoteRequests(_request: Request, response: Response): void {
    renderSection(response, "demandes");
  },
  messages(_request: Request, response: Response): void {
    renderSection(response, "messages");
  },
  content(_request: Request, response: Response): void {
    renderSection(response, "contenu");
  },
  gallery(_request: Request, response: Response): void {
    renderSection(response, "galerie");
  },
  faq(_request: Request, response: Response): void {
    renderSection(response, "faq");
  },
  settings(_request: Request, response: Response): void {
    renderSection(response, "parametres");
  },
  account(_request: Request, response: Response): void {
    renderSection(response, "compte");
  },
};
