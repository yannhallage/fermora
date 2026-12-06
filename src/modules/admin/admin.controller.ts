import type { NextFunction, Request, Response } from "express";
import { adminService, type AdminSection } from "./admin.service.js";
import { ProductCategoryUnavailableError } from "../products/product.repository.js";
import { productCreateSchema } from "../products/product.schemas.js";
import { ProductImageValidationError, productService } from "../products/product.service.js";
import { formatWhatsappNumber, settingsService, whatsappNumberSchema } from "../settings/settings.service.js";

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
  updated: "Le produit a été modifié.",
  deleted: "Le produit a été supprimé.",
  "whatsapp-updated": "Le numéro WhatsApp a été mis à jour.",
};

const errorMessages: Record<string, string> = {
  "image-too-large": "La photo dépasse la limite de 5 Mo.",
  "image-invalid": "Choisissez une image JPEG, PNG ou WebP valide de 5 Mo maximum.",
  "delete-failed": "La suppression du produit a échoué. Réessayez.",
  "update-failed": "La modification du produit a échoué. Réessayez.",
  "product-not-found": "Ce produit n’existe plus ou a déjà été supprimé.",
  "whatsapp-failed": "L’enregistrement du numéro WhatsApp a échoué. Réessayez.",
};

type AdminToast = { type: "success" | "error"; message: string };

function toastFromQuery(request: Request): AdminToast | undefined {
  const status = typeof request.query.status === "string" ? statusMessages[request.query.status] : undefined;
  if (status) return { type: "success", message: status };
  const error = typeof request.query.error === "string" ? errorMessages[request.query.error] : undefined;
  if (error) return { type: "error", message: error };
  return undefined;
}

function redirectWithToast(response: Response, key: string, kind: "status" | "error"): void {
  response.redirect(303, `/admin/dashboard?${kind}=${encodeURIComponent(key)}`);
}

async function renderProductManager(
  response: Response,
  next: NextFunction,
  section: "dashboard" | "produits",
  options: {
    error?: string;
    formValues?: Record<string, string>;
    status?: number;
    toast?: AdminToast;
  } = {},
): Promise<void> {
  try {
    const [catalog, whatsappNumber] = await Promise.all([
      productService.getAdminCatalog(),
      settingsService.getWhatsappNumber(),
    ]);
    const toast = options.toast ?? (options.error ? { type: "error" as const, message: options.error } : undefined);
    renderSection(response, section, {
      adminToast: toast,
      categories: catalog.categories,
      formValues: options.formValues ?? {},
      productFormError: options.error,
      products: catalog.products,
      whatsappNumber,
      whatsappNumberLabel: formatWhatsappNumber(whatsappNumber),
    }, options.status ?? 200);
  } catch (error) {
    next(error);
  }
}

function readFormValues(request: Request): Record<string, string> {
  const field = (name: string, fallback = ""): string =>
    typeof request.body?.[name] === "string" ? request.body[name] : fallback;
  return {
    category_id: field("category_id"),
    name: field("name"),
    price_amount: field("price_amount"),
    description: field("description"),
    sale_unit: field("sale_unit", "unité"),
  };
}

function currentAdminId(response: Response): string | undefined {
  const adminId = (response.locals.admin as { id?: unknown } | undefined)?.id;
  return typeof adminId === "string" ? adminId : undefined;
}

export const adminController = {
  async dashboard(request: Request, response: Response, next: NextFunction): Promise<void> {
    const toast = toastFromQuery(request);
    await renderProductManager(response, next, "dashboard", toast ? { toast } : {});
  },
  async products(request: Request, response: Response, next: NextFunction): Promise<void> {
    const toast = toastFromQuery(request);
    await renderProductManager(response, next, "produits", toast ? { toast } : {});
  },
  async createProduct(request: Request, response: Response, next: NextFunction): Promise<void> {
    const parsed = productCreateSchema.safeParse(request.body);
    const formValues = readFormValues(request);
    if (!parsed.success) {
      await renderProductManager(response, next, "dashboard", {
        error: parsed.error.issues[0]?.message ?? "Vérifiez les informations du produit.",
        formValues,
        status: 422,
      });
      return;
    }

    const adminId = currentAdminId(response);
    if (!adminId) {
      response.redirect(303, "/admin/login");
      return;
    }

    try {
      await productService.create(parsed.data, request.file, adminId);
      redirectWithToast(response, "created", "status");
    } catch (error) {
      if (error instanceof ProductImageValidationError || error instanceof ProductCategoryUnavailableError) {
        await renderProductManager(response, next, "dashboard", { error: error.message, formValues, status: 422 });
        return;
      }
      console.error("Ajout du produit impossible", error);
      await renderProductManager(response, next, "dashboard", {
        error: "L’ajout a échoué. Vérifiez la connexion Supabase puis réessayez.",
        formValues,
        status: 503,
      });
    }
  },
  async updateProduct(request: Request, response: Response, next: NextFunction): Promise<void> {
    const parsedId = productCreateSchema.shape.category_id.safeParse(request.params.productId);
    if (!parsedId.success) {
      redirectWithToast(response, "product-not-found", "error");
      return;
    }
    const parsed = productCreateSchema.safeParse(request.body);
    if (!parsed.success) {
      await renderProductManager(response, next, "dashboard", {
        toast: { type: "error", message: parsed.error.issues[0]?.message ?? "Vérifiez les informations du produit." },
        status: 422,
      });
      return;
    }

    const adminId = currentAdminId(response);
    if (!adminId) {
      response.redirect(303, "/admin/login");
      return;
    }

    try {
      const updated = await productService.update(parsedId.data, parsed.data, request.file, adminId);
      redirectWithToast(response, updated ? "updated" : "product-not-found", updated ? "status" : "error");
    } catch (error) {
      if (error instanceof ProductImageValidationError || error instanceof ProductCategoryUnavailableError) {
        await renderProductManager(response, next, "dashboard", {
          toast: { type: "error", message: error.message },
          status: 422,
        });
        return;
      }
      console.error("Modification du produit impossible", error);
      redirectWithToast(response, "update-failed", "error");
    }
  },
  async updateWhatsapp(request: Request, response: Response, next: NextFunction): Promise<void> {
    const parsed = whatsappNumberSchema.safeParse(request.body?.whatsapp_number ?? "");
    if (!parsed.success) {
      await renderProductManager(response, next, "dashboard", {
        toast: { type: "error", message: parsed.error.issues[0]?.message ?? "Numéro WhatsApp invalide." },
        status: 422,
      });
      return;
    }
    const adminId = currentAdminId(response);
    if (!adminId) {
      response.redirect(303, "/admin/login");
      return;
    }
    try {
      await settingsService.setWhatsappNumber(parsed.data, adminId);
      redirectWithToast(response, "whatsapp-updated", "status");
    } catch (error) {
      console.error("Enregistrement du numéro WhatsApp impossible", error);
      redirectWithToast(response, "whatsapp-failed", "error");
    }
  },
  async deleteProduct(request: Request, response: Response): Promise<void> {
    const parsedId = productCreateSchema.shape.category_id.safeParse(request.params.productId);
    if (!parsedId.success) {
      redirectWithToast(response, "product-not-found", "error");
      return;
    }

    try {
      const deleted = await productService.delete(parsedId.data);
      redirectWithToast(response, deleted ? "deleted" : "product-not-found", deleted ? "status" : "error");
    } catch (error) {
      console.error("Suppression du produit impossible", error);
      redirectWithToast(response, "delete-failed", "error");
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
