import { z } from "zod";

export const homeQuerySchema = z.object({
  categorie: z.string().trim().max(50).optional(),
  recherche: z.string().trim().max(100).optional(),
});
