import { demoProducts } from "./demo-products.js";
import type { ProductCategory, PublicProduct } from "./public.types.js";

export const publicRepository = {
  getProducts(): PublicProduct[] {
    return demoProducts;
  },

  getCategories(): ProductCategory[] {
    const uniqueCategories = new Map<string, ProductCategory>();

    for (const product of demoProducts) {
      uniqueCategories.set(product.category.slug, product.category);
    }

    return [...uniqueCategories.values()];
  },
};
