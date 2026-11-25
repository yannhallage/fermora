import { z } from "zod";

export const loginSchema = z.object({
  email: z.email().trim().max(254),
  password: z.string().min(1).max(256),
});

export const passwordRecoverySchema = z.object({
  email: z.email().trim().max(254),
});

export const recoveryTokenSchema = z.object({
  token_hash: z.string().trim().min(20).max(512),
});

export const updatePasswordSchema = z
  .object({
    password: z.string().min(12).max(128),
    confirmPassword: z.string().min(12).max(128),
  })
  .refine((value) => value.password === value.confirmPassword, {
    path: ["confirmPassword"],
    message: "Les deux mots de passe ne correspondent pas.",
  });
