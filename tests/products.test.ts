import { describe, expect, it } from "vitest";
import ejs from "ejs";
import path from "node:path";
import { productCreateSchema } from "../src/modules/products/product.schemas.js";
import { formatXof } from "../src/modules/products/product.types.js";
import { createPublicService } from "../src/modules/public/public.service.js";
import type { ProductCatalog } from "../src/modules/products/product.types.js";

const category = { id: "00000000-0000-4000-8000-000000000001", name: "Volaille", slug: "volaille" };

const catalog: ProductCatalog = {
  categories: [category, { id: "00000000-0000-4000-8000-000000000002", name: "Œufs", slug: "oeufs" }],
  products: [
    {
      id: "product-1",
      categoryId: category.id,
      name: "Poulet de chair",
      slug: "poulet-de-chair-12345678",
      category,
      priceAmount: 12500,
      priceLabel: "12 500 FCFA",
      unit: "À l’unité",
      description: "Élevé à la ferme",
      image: "https://cdn.example.test/poulet.jpg",
      imageAlt: "Poulet de chair",
      availability: "AVAILABLE",
      publicationStatus: "PUBLISHED",
    },
    {
      id: "product-2",
      categoryId: category.id,
      name: "Produit sans prix",
      slug: "produit-sans-prix-12345678",
      category,
      priceAmount: null,
      priceLabel: null,
      unit: "À l’unité",
      description: "Non public sans prix",
      image: null,
      imageAlt: "Produit sans prix",
      availability: "ON_REQUEST",
      publicationStatus: "PUBLISHED",
    },
  ],
};

describe("product creation and public catalogue", () => {
  it("requires a positive whole XOF price and a valid category", () => {
    const parsed = productCreateSchema.safeParse({
      category_id: category.id,
      name: "Poulet de chair",
      price_amount: "12500",
      description: "Élevé à la ferme",
      sale_unit: "À l’unité",
    });
    expect(parsed.success).toBe(true);
    if (parsed.success) expect(parsed.data.price_amount).toBe(12500);

    expect(productCreateSchema.safeParse({
      category_id: category.id,
      name: "Poulet",
      price_amount: "0",
    }).success).toBe(false);
  });

  it("keeps unpriced products out of public results and searches by category and text", async () => {
    const service = createPublicService({ getCatalog: async () => catalog });
    const results = await service.getHomePage({ category: "volaille", search: "poulet" });

    expect(results.products.map((product) => product.id)).toEqual(["product-1"]);
    expect(results.contactProducts.map((product) => product.id)).toEqual(["product-1"]);
    expect(results.activeCategory).toBe("volaille");
  });

  it("formats prices in FCFA", () => {
    const formatted = formatXof(12500);
    expect(formatted.endsWith("FCFA")).toBe(true);
    expect(formatted.replace(/\D/g, "")).toBe("12500");
  });

  it("renders the admin page with add, edit and delete actions", async () => {
    const html = await ejs.renderFile(path.resolve("views/pages/admin/products.ejs"), {
      adminPage: { title: "Produits", description: "Catalogue FERMORA" },
      categories: [category],
      csrfToken: "csrf-test-token",
      formValues: {},
      productFormError: undefined,
      productStatusMessage: undefined,
      products: [],
    });

    expect(html).toContain('enctype="multipart/form-data"');
    expect(html).toContain("Ajouter et publier");
    expect(html).toContain("Supprimer ce produit ?");
    expect(html).toContain("Modifier le produit");
    expect(html).toContain("data-edit-product-form");
  });

  it("renders the public product price and accessible image action", async () => {
    const product = catalog.products[0];
    if (!product) throw new Error("Expected a fixture product");
    const html = await ejs.renderFile(path.resolve("views/partials/public/product-card.ejs"), { product });

    expect(html).toContain("12 500 FCFA");
    expect(html).toContain('data-product-price="12 500 FCFA"');
    expect(html).toContain('aria-label="Voir Poulet de chair"');
  });
});
