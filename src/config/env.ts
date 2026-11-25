import "dotenv/config";
import { z } from "zod";

const optionalUrl = z.preprocess(
  (value: unknown) => (value === "" ? undefined : value),
  z.string().url().optional(),
);
const optionalSecret = z.preprocess(
  (value: unknown) => (value === "" ? undefined : value),
  z.string().min(1).optional(),
);
const storageBucket = z
  .string()
  .trim()
  .min(1)
  .default("fermora");

const environmentSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().min(1).max(65_535).default(3000),
  APP_URL: z.string().url().default("http://localhost:3000"),
  SUPABASE_URL: optionalUrl,
  SUPABASE_PUBLISHABLE_KEY: optionalSecret,
  SUPABASE_SECRET_KEY: optionalSecret,
  SUPABASE_STORAGE_BUCKET: storageBucket,
  SESSION_SECRET: z.preprocess(
    (value: unknown) => (value === "" ? undefined : value),
    z.string().min(32).optional(),
  ),
}).superRefine((values, context) => {
  const supabaseValues = [
    values.SUPABASE_URL,
    values.SUPABASE_PUBLISHABLE_KEY,
    values.SUPABASE_SECRET_KEY,
    values.SESSION_SECRET,
  ];
  const configuredCount = supabaseValues.filter(Boolean).length;

  if (configuredCount > 0 && configuredCount < supabaseValues.length) {
    context.addIssue({
      code: "custom",
      path: ["SUPABASE_URL"],
      message:
        "SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, SUPABASE_SECRET_KEY et SESSION_SECRET doivent être renseignés ensemble.",
    });
  }
});

const parsedEnvironment = environmentSchema.safeParse(process.env);

if (!parsedEnvironment.success) {
  const details = parsedEnvironment.error.issues
    .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
    .join("; ");
  throw new Error(`Configuration d’environnement invalide : ${details}`);
}

export const env = parsedEnvironment.data;
export const isAuthConfigured = Boolean(
  env.SUPABASE_URL &&
    env.SUPABASE_PUBLISHABLE_KEY &&
    env.SUPABASE_SECRET_KEY &&
    env.SESSION_SECRET,
);
