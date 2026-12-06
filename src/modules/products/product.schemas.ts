import { z } from "zod";

export const productCreateSchema = z.object({
  category_id: z.string().uuid("Choisissez une catégorie valide."),
  name: z.string().trim().min(2, "Le nom doit contenir au moins 2 caractères.").max(120),
  price_amount: z
    .string()
    .trim()
    .regex(/^\d+$/, "Saisissez un prix entier en FCFA.")
    .transform(Number)
    .pipe(z.number().int().min(1, "Le prix doit être supérieur à zéro.").max(Number.MAX_SAFE_INTEGER)),
  description: z.string().trim().max(1000).default(""),
  sale_unit: z.string().trim().min(1).max(60).default("unité"),
});

export type ProductCreateInput = z.infer<typeof productCreateSchema>;
