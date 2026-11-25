import { createClient } from "@supabase/supabase-js";
import { env, isAuthConfigured } from "./env.js";
import type { Database } from "../core/types/database.js";

export class SupabaseConfigurationError extends Error {
  constructor() {
    super("L’authentification Supabase n’est pas configurée. Complétez les variables Supabase du fichier .env.");
    this.name = "SupabaseConfigurationError";
  }
}

function requireSupabaseSettings(): {
  url: string;
  publishableKey: string;
  secretKey: string;
} {
  if (
    !isAuthConfigured ||
    !env.SUPABASE_URL ||
    !env.SUPABASE_PUBLISHABLE_KEY ||
    !env.SUPABASE_SECRET_KEY
  ) {
    throw new SupabaseConfigurationError();
  }

  return {
    url: env.SUPABASE_URL,
    publishableKey: env.SUPABASE_PUBLISHABLE_KEY,
    secretKey: env.SUPABASE_SECRET_KEY,
  };
}

export function createSupabaseAuthClient() {
  const { url, publishableKey } = requireSupabaseSettings();

  return createClient<Database>(url, publishableKey, {
    auth: {
      autoRefreshToken: false,
      detectSessionInUrl: false,
      persistSession: false,
    },
  });
}

export function createSupabasePrivilegedClient() {
  const { url, secretKey } = requireSupabaseSettings();

  return createClient<Database>(url, secretKey, {
    auth: {
      autoRefreshToken: false,
      detectSessionInUrl: false,
      persistSession: false,
    },
  });
}
