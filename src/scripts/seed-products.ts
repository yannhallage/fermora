import { readFile } from "node:fs/promises";
import path from "node:path";
import { createSupabasePrivilegedClient } from "../config/supabase.js";
import { productRepository } from "../modules/products/product.repository.js";

/*
 * Enregistre un catalogue de démonstration (12 produits) avec photos.
 * Idempotent : un produit déjà présent (même nom) est ignoré.
 * Prérequis : pnpm categories:seed et au moins un administrateur (pnpm admin:first-user).
 */

type SeedProduct = {
  name: string;
  category: "volaille" | "oeufs" | "agriculture";
  price: number;
  unit: string;
  description: string;
  image: "oeufs" | "pintade" | "poulets";
};

const products: SeedProduct[] = [
  { name: "Plateau de 30 œufs frais", category: "oeufs", price: 2500, unit: "plateau", image: "oeufs", description: "Œufs de poules pondeuses, ramassés chaque matin à la ferme." },
  { name: "Demi-plateau de 15 œufs", category: "oeufs", price: 1300, unit: "demi-plateau", image: "oeufs", description: "Le format idéal pour la consommation familiale de la semaine." },
  { name: "Œufs roux de ferme", category: "oeufs", price: 2800, unit: "plateau", image: "oeufs", description: "Œufs à coquille rousse issus de poules élevées en plein air." },
  { name: "Carton de 12 plateaux d’œufs", category: "oeufs", price: 28000, unit: "carton", image: "oeufs", description: "Commande en gros pour restaurants, boulangeries et revendeurs." },
  { name: "Œufs de pintade", category: "oeufs", price: 3500, unit: "plateau", image: "oeufs", description: "Œufs de pintade, plus petits et au goût plus prononcé." },
  { name: "Pintade locale", category: "volaille", price: 6500, unit: "unité", image: "pintade", description: "Pintade élevée en liberté, chair ferme et savoureuse." },
  { name: "Couple de pintades reproductrices", category: "volaille", price: 14000, unit: "couple", image: "pintade", description: "Mâle et femelle sélectionnés pour démarrer votre élevage." },
  { name: "Pintadeaux (1 mois)", category: "volaille", price: 2000, unit: "unité", image: "pintade", description: "Jeunes pintadeaux vaccinés, prêts pour l’engraissement." },
  { name: "Poulet bicyclette", category: "volaille", price: 5000, unit: "unité", image: "poulets", description: "Poulet traditionnel élevé en plein air, idéal pour le kedjenou." },
  { name: "Coq de race locale", category: "volaille", price: 7500, unit: "unité", image: "poulets", description: "Coq robuste, parfait pour les fêtes ou la reproduction." },
  { name: "Poule pondeuse réformée", category: "volaille", price: 3500, unit: "unité", image: "poulets", description: "Poule en fin de ponte, chair goûteuse pour sauces et ragoûts." },
  { name: "Lot de 5 poulets fermiers", category: "volaille", price: 23000, unit: "lot", image: "poulets", description: "Cinq poulets fermiers à prix réduit pour vos événements." },
];

async function main(): Promise<void> {
  const supabase = createSupabasePrivilegedClient();

  const { data: categories, error: categoriesError } = await supabase
    .from("categories")
    .select("id, slug")
    .eq("is_active", true);
  if (categoriesError) throw new Error(`Lecture des catégories impossible : ${categoriesError.message}`);
  const categoryIds = new Map((categories ?? []).map((category) => [category.slug, category.id]));

  const { data: profile, error: profileError } = await supabase.from("profiles").select("id").limit(1).maybeSingle();
  if (profileError) throw new Error(`Lecture des administrateurs impossible : ${profileError.message}`);
  if (!profile) throw new Error("Aucun administrateur trouvé. Lancez d’abord pnpm admin:first-user.");

  const { data: existing, error: existingError } = await supabase.from("products").select("name");
  if (existingError) throw new Error(`Lecture des produits impossible : ${existingError.message}`);
  const existingNames = new Set((existing ?? []).map((product) => product.name));

  const imageCache = new Map<string, Buffer>();
  let created = 0;
  let skipped = 0;

  for (const product of products) {
    if (existingNames.has(product.name)) {
      skipped += 1;
      console.log(`↷ ${product.name} (déjà présent)`);
      continue;
    }
    const categoryId = categoryIds.get(product.category);
    if (!categoryId) throw new Error(`Catégorie « ${product.category} » absente. Lancez pnpm categories:seed.`);

    let buffer = imageCache.get(product.image);
    if (!buffer) {
      buffer = await readFile(path.resolve("assets/seed-images", `${product.image}.webp`));
      imageCache.set(product.image, buffer);
    }

    await productRepository.create({
      categoryId,
      name: product.name,
      description: product.description,
      priceAmount: product.price,
      unit: product.unit,
      createdBy: profile.id,
      image: {
        buffer,
        mimeType: "image/webp",
        extension: "webp",
        originalName: `${product.image}.webp`,
        altText: product.name,
      },
    });
    created += 1;
    console.log(`✓ ${product.name}`);
  }

  console.log(`\nTerminé : ${created} produit(s) créé(s), ${skipped} ignoré(s).`);
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : "Enregistrement des produits impossible.");
  process.exitCode = 1;
});
