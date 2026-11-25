import { publicRepository } from "./public.repository.js";
import type {
  HomeQuery,
  HomeViewModel,
  PublicProduct,
} from "./public.types.js";

function normalize(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

export const publicService = {
  getHomePage(query: HomeQuery): HomeViewModel {
    const allProducts = publicRepository.getProducts();
    const categories = publicRepository.getCategories();
    const activeCategory = categories.some(
      (category) => category.slug === query.category,
    )
      ? (query.category ?? "all")
      : "all";
    const searchTerm = query.search?.trim() ?? "";
    const normalizedSearch = normalize(searchTerm);

    const products: PublicProduct[] = allProducts.filter((product) => {
      const matchesCategory =
        activeCategory === "all" || product.category.slug === activeCategory;
      const matchesSearch = normalize(
        `${product.name} ${product.category.name} ${product.description}`,
      ).includes(normalizedSearch);

      return matchesCategory && matchesSearch;
    });

    return {
      activeCategory,
      categories,
      contactProducts: allProducts,
      products,
      searchTerm,
    };
  },
};
