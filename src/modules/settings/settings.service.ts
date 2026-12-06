import { z } from "zod";
import { appConfig } from "../../config/app.config.js";
import { createSupabasePrivilegedClient } from "../../config/supabase.js";

const WHATSAPP_KEY = "whatsapp_number";
const CACHE_MS = 60_000;

let cache: { value: string; expiresAt: number } | undefined;

/** Accepte « +225 07 47 17 03 70 », « 00225… » ou « 0747170370 » et renvoie 225XXXXXXXXXX. */
export const whatsappNumberSchema = z
  .string()
  .trim()
  .transform((value) => value.replace(/[\s().-]/g, "").replace(/^\+/, "").replace(/^00/, ""))
  .transform((value) => (/^0\d{9}$/.test(value) ? `225${value}` : value))
  .pipe(z.string().regex(/^\d{8,15}$/, "Saisissez un numéro WhatsApp valide avec l’indicatif pays (ex. +225 07 00 00 00 00)."));

export function formatWhatsappNumber(value: string): string {
  if (/^225\d{10}$/.test(value)) {
    return `+225 ${value.slice(3).replace(/(\d{2})(?=\d)/g, "$1 ")}`;
  }
  return value ? `+${value}` : "";
}

export const settingsService = {
  async getWhatsappNumber(): Promise<string> {
    if (cache && cache.expiresAt > Date.now()) return cache.value;
    try {
      const { data, error } = await createSupabasePrivilegedClient()
        .from("site_settings")
        .select("value_text")
        .eq("setting_key", WHATSAPP_KEY)
        .maybeSingle();
      if (error) throw error;
      const value = data?.value_text?.trim() || appConfig.whatsappNumber;
      cache = { value, expiresAt: Date.now() + CACHE_MS };
      return value;
    } catch (error) {
      console.error("Lecture du numéro WhatsApp impossible", error);
      return cache?.value ?? appConfig.whatsappNumber;
    }
  },

  async setWhatsappNumber(value: string, updatedBy: string): Promise<void> {
    const { error } = await createSupabasePrivilegedClient()
      .from("site_settings")
      .upsert(
        {
          setting_key: WHATSAPP_KEY,
          value_text: value,
          description: "Numéro WhatsApp affiché sur le site public.",
          updated_by: updatedBy,
        },
        { onConflict: "setting_key" },
      );
    if (error) throw error;
    cache = { value, expiresAt: Date.now() + CACHE_MS };
  },

  async getPublicSite(): Promise<typeof appConfig & { whatsappNumberLabel: string }> {
    const whatsappNumber = await this.getWhatsappNumber();
    return { ...appConfig, whatsappNumber, whatsappNumberLabel: formatWhatsappNumber(whatsappNumber) };
  },
};
