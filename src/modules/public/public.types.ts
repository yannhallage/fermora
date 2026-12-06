import type { ProductCatalogItem, ProductCategory } from "../products/product.types.js";

export type PublicProduct = Omit<ProductCatalogItem, "priceAmount"> & { priceAmount: number };
export type { ProductCategory };

export type HomeQuery = {
  category?: string;
  search?: string;
};

export type HomeViewModel = {
  activeCategory: string;
  categories: ProductCategory[];
  contactProducts: PublicProduct[];
  products: PublicProduct[];
  searchTerm: string;
};
