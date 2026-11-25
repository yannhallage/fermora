import { publicRepository } from "./public.repository.js";
import type { HomeQuery, HomeViewModel, PublicProduct } from "./public.types.js";
import type { ProductCatalog } from "../products/product.types.js";

type PublicCatalogProvider = {
  getCatalog(): Promise<ProductCatalog>;
};

function normalize(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

function matchesQuery(product: PublicProduct, category: string, search: string): boolean {
  const matchesCategory = category === "all" || product.category.slug === category;
  const normalizedSearch = normalize(search);
  const matchesSearch = normalize(
    `${product.name} ${product.category.name} ${product.description}`,
  ).includes(normalizedSearch);
  return matchesCategory && matchesSearch;
}

export function createPublicService(catalogProvider: PublicCatalogProvider = publicRepository) {
  return {
    async getHomePage(query: HomeQuery): Promise<HomeViewModel> {
      const catalog = await catalogProvider.getCatalog();
      const activeCategory = catalog.categories.some(
        (category) => category.slug === query.category,
      )
        ? (query.category ?? "all")
        : "all";
      const searchTerm = query.search?.trim() ?? "";
      const contactProducts = catalog.products.filter(
        (product): product is PublicProduct => product.priceAmount !== null,
      );

      return {
        activeCategory,
        categories: catalog.categories,
        contactProducts,
        products: contactProducts.filter((product) =>
          matchesQuery(product, activeCategory, searchTerm),
        ),
        searchTerm,
      };
    },

    emptyHomePage(query: HomeQuery): HomeViewModel {
      return {
        activeCategory: "all",
        categories: [],
        contactProducts: [],
        products: [],
        searchTerm: query.search?.trim() ?? "",
      };
    },
  };
}

export const publicService = createPublicService();
