import type { ProductAvailability, PublicationStatus } from "../../core/types/database.js";

export type ProductCategory = {
  id: string;
  name: string;
  slug: string;
};

export type ProductCatalogItem = {
  id: string;
  categoryId: string;
  name: string;
  slug: string;
  category: ProductCategory;
  priceAmount: number | null;
  priceLabel: string | null;
  unit: string;
  description: string;
  image: string | null;
  imageAlt: string;
  availability: ProductAvailability;
  publicationStatus: PublicationStatus;
};

export type ProductCatalog = {
  categories: ProductCategory[];
  products: ProductCatalogItem[];
};

export function formatXof(amount: number): string {
  return `${new Intl.NumberFormat("fr-CI", { maximumFractionDigits: 0 }).format(amount)} FCFA`;
}
