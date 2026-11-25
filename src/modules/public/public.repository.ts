import { productRepository } from "../products/product.repository.js";

export const publicRepository = {
  getCatalog() {
    return productRepository.getPublicCatalog();
  },
};
