export type ProductCategory = {
  slug: string;
  name: string;
};

export type PublicProduct = {
  id: string;
  name: string;
  slug: string;
  category: ProductCategory;
  unit: string;
  description: string;
  image: string;
};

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
