import type { NextFunction, Request, Response } from "express";
import { adminService, type AdminSection } from "./admin.service.js";
import { ProductCategoryUnavailableError } from "../products/product.repository.js";
import { productCreateSchema } from "../products/product.schemas.js";
import { ProductImageValidationError, productService } from "../products/product.service.js";

function renderSection(
  response: Response,
  section: AdminSection,
  extra: Record<string, unknown> = {},
  status = 200,
): void {
  const adminPage = adminService.getPage(section);
  const template =
    section === "dashboard"
      ? "pages/admin/dashboard"
      : section === "compte"
        ? "pages/admin/account"
        : section === "produits"
          ? "pages/admin/products"
          : "pages/admin/module";

  response.setHeader("Cache-Control", "private, no-store, max-age=0");
  response.setHeader("Pragma", "no-cache");
  response.status(status).render("layouts/admin", {
    activeSection: section,
    adminPage,
    currentYear: new Date().getFullYear(),
    meta: { title: `${adminPage.title} — FERMORA Administration` },
    navigation: adminService.getNavigation(),
    page: template,
    siteName: "FERMORA",
    ...extra,
  });
}

const statusMessages: Record<string, string> = {
  created: "Le produit a été ajouté et publié.",
  deleted: "Le produit a été supprimé.",
};

const errorMessages: Record<string, string> = {
  "image-too-large": "La photo dépasse la limite de 5 Mo.",
  "image-invalid": "Choisissez une image JPEG, PNG ou WebP valide de 5 Mo maximum.",
  "delete-failed": "La suppression du produit a échoué. Réessayez.",
  "product-not-found": "Ce produit n’existe plus ou a déjà été supprimé.",
};

async function renderProducts(
  response: Response,
  next: NextFunction,
  options: {
    error?: string;
    formValues?: Record<string, string>;
    status?: number;
    success?: string;
  } = {},
): Promise<void> {
  try {
    const catalog = await productService.getAdminCatalog();
    renderSection(response, "produits", {
      categories: catalog.categories,
      formValues: options.formValues ?? {},
      productFormError: options.error,
      productStatusMessage: options.success,
      products: catalog.products,
    }, options.status ?? 200);
  } catch (error) {
    next(error);
  }
}

export const adminController = {
  async dashboard(_request: Request, response: Response, next: NextFunction): Promise<void> {
    try {
      const catalog = await productService.getAdminCatalog();
      renderSection(response, "dashboard", {
        categories: catalog.categories,
        products: catalog.products,
      });
    } catch (error) {
      next(error);
    }
  },
  async products(request: Request, response: Response, next: NextFunction): Promise<void> {
    const status = typeof request.query.status === "string" ? statusMessages[request.query.status] : undefined;
    const error = typeof request.query.error === "string" ? errorMessages[request.query.error] : undefined;
    await renderProducts(response, next, {
      ...(status ? { success: status } : {}),
      ...(error ? { error } : {}),
    });
  },
  async createProduct(request: Request, response: Response, next: NextFunction): Promise<void> {
    const parsed = productCreateSchema.safeParse(request.body);
    const formValues = {
      category_id: typeof request.body?.category_id === "string" ? request.body.category_id : "",
      name: typeof request.body?.name === "string" ? request.body.name : "",
      price_amount: typeof request.body?.price_amount === "string" ? request.body.price_amount : "",
      description: typeof request.body?.description === "string" ? request.body.description : "",
      sale_unit: typeof request.body?.sale_unit === "string" ? request.body.sale_unit : "unité",
    };
    if (!parsed.success) {
      await renderProducts(response, next, {
        error: parsed.error.issues[0]?.message ?? "Vérifiez les informations du produit.",
        formValues,
        status: 422,
      });
      return;
    }

    const adminId = (response.locals.admin as { id?: unknown } | undefined)?.id;
    if (typeof adminId !== "string") {
      response.redirect(303, "/admin/login");
      return;
    }

    try {
      await productService.create(parsed.data, request.file, adminId);
      response.redirect(303, "/admin/produits?status=created");
    } catch (error) {
      if (error instanceof ProductImageValidationError || error instanceof ProductCategoryUnavailableError) {
        await renderProducts(response, next, { error: error.message, formValues, status: 422 });
        return;
      }
      console.error("Ajout du produit impossible", error);
      await renderProducts(response, next, {
        error: "L’ajout a échoué. Vérifiez la connexion Supabase puis réessayez.",
        formValues,
        status: 503,
      });
    }
  },
  async deleteProduct(request: Request, response: Response): Promise<void> {
    const parsedId = productCreateSchema.shape.category_id.safeParse(request.params.productId);
    if (!parsedId.success) {
      response.redirect(303, "/admin/produits?error=product-not-found");
      return;
    }

    try {
      const deleted = await productService.delete(parsedId.data);
      response.redirect(303, `/admin/produits?${deleted ? "status=deleted" : "error=product-not-found"}`);
    } catch (error) {
      console.error("Suppression du produit impossible", error);
      response.redirect(303, "/admin/produits?error=delete-failed");
    }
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
