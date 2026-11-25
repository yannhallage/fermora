import { createSupabasePrivilegedClient } from "../config/supabase.js";

const categories = [
  { name: "Volaille", slug: "volaille", description: "Volailles et produits avicoles.", display_order: 10 },
  { name: "Œufs", slug: "oeufs", description: "Œufs frais de l’exploitation.", display_order: 20 },
  { name: "Agriculture", slug: "agriculture", description: "Produits agricoles de l’exploitation.", display_order: 30 },
];

async function main(): Promise<void> {
  const { error } = await createSupabasePrivilegedClient()
    .from("categories")
    .upsert(categories, { onConflict: "slug", ignoreDuplicates: true });
  if (error) throw new Error(`Initialisation des catégories impossible : ${error.message}`);
  console.log("Catégories FERMORA initialisées (les catégories existantes ont été conservées).");
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : "Initialisation impossible.");
  process.exitCode = 1;
});
