import type { PublicProduct } from "./public.types.js";

// Données provisoires reprises du HTML de référence. À remplacer par Supabase en P04.
export const demoProducts: PublicProduct[] = [
  {
    id: "chair",
    slug: "poulet-de-chair",
    name: "Poulet de chair",
    category: { slug: "volaille", name: "Volaille" },
    unit: "À l’unité",
    description: "Pour les repas du quotidien et les besoins des professionnels de la restauration.",
    image: "https://images.unsplash.com/photo-1548550023-2bdb3c5beed7?auto=format&fit=crop&w=800&q=80",
  },
  {
    id: "pondeuse",
    slug: "poules-pondeuses",
    name: "Poules pondeuses",
    category: { slug: "volaille", name: "Volaille" },
    unit: "À l’unité / en lot",
    description: "Une offre avicole à découvrir selon vos besoins et les lots disponibles.",
    image: "https://images.unsplash.com/photo-1569288052389-dac9b01c9c05?auto=format&fit=crop&w=800&q=80",
  },
  {
    id: "oeufs",
    slug: "oeufs-frais",
    name: "Œufs frais",
    category: { slug: "oeufs", name: "Œufs" },
    unit: "Par plateau",
    description: "Des œufs pour les familles, commerces et professionnels de la restauration.",
    image: "https://images.unsplash.com/photo-1518569656558-1f25e69d93d7?auto=format&fit=crop&w=800&q=80",
  },
  {
    id: "poussins",
    slug: "poussins",
    name: "Poussins",
    category: { slug: "volaille", name: "Volaille" },
    unit: "En lot",
    description: "Pour vos projets d’élevage, selon les conditions et disponibilités à confirmer.",
    image: "https://images.unsplash.com/photo-1548550023-2bdb3c5beed7?auto=format&fit=crop&w=800&q=80",
  },
  {
    id: "canards",
    slug: "canards",
    name: "Canards",
    category: { slug: "volaille", name: "Volaille" },
    unit: "À l’unité",
    description: "Une alternative pour diversifier vos approvisionnements en volaille.",
    image: "https://images.pexels.com/photos/162140/duckling-birds-yellow-fluffy-162140.jpeg?auto=compress&cs=tinysrgb&w=800",
  },
  {
    id: "agri",
    slug: "produits-agricoles",
    name: "Produits agricoles",
    category: { slug: "autres", name: "Agriculture" },
    unit: "Selon le produit",
    description: "Renseignez-vous sur les produits de saison et les possibilités d’approvisionnement.",
    image: "https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=800&q=80",
  },
];
