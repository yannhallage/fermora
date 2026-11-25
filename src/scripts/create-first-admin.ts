import { createInterface } from "node:readline/promises";
import { stdin, stdout } from "node:process";
import { emitKeypressEvents } from "node:readline";
import { z } from "zod";
import { isAuthConfigured } from "../config/env.js";
import { createSupabasePrivilegedClient } from "../config/supabase.js";

const emailSchema = z.string().trim().email().max(254);
const fullNameSchema = z.string().trim().min(2).max(120);
const passwordSchema = z.string().min(12).max(128);

function readHidden(prompt: string): Promise<string> {
  if (!stdin.isTTY || typeof stdin.setRawMode !== "function") {
    return Promise.reject(
      new Error("Lance ce script depuis un terminal interactif pour saisir le mot de passe."),
    );
  }

  emitKeypressEvents(stdin);
  stdout.write(prompt);
  stdin.setRawMode(true);
  stdin.resume();

  return new Promise((resolve, reject) => {
    let value = "";
    const cleanup = (): void => {
      stdin.off("keypress", onKeypress);
      stdin.setRawMode(false);
      stdin.pause();
    };

    const onKeypress = (input: string, key: { name?: string; ctrl?: boolean }): void => {
      if (key.ctrl && key.name === "c") {
        cleanup();
        stdout.write("\n");
        reject(new Error("Création du compte annulée."));
        return;
      }

      if (key.name === "return" || key.name === "enter") {
        cleanup();
        stdout.write("\n");
        resolve(value);
        return;
      }

      if (key.name === "backspace") {
        value = [...value].slice(0, -1).join("");
        return;
      }

      if (!key.ctrl && input) value += input;
    };

    stdin.on("keypress", onKeypress);
  });
}

async function main(): Promise<void> {
  if (!isAuthConfigured) {
    throw new Error("Complète les variables Supabase dans .env avant de lancer ce script.");
  }

  const prompts = createInterface({ input: stdin, output: stdout });
  let email: string;
  let fullName: string;
  try {
    email = emailSchema.parse(
      (await prompts.question("Adresse email du propriétaire : ")).toLowerCase(),
    );
    fullName = fullNameSchema.parse(
      await prompts.question("Nom complet du propriétaire : "),
    );
  } finally {
    prompts.close();
  }

  const password = passwordSchema.parse(
    await readHidden("Mot de passe initial (12 caractères minimum, saisie masquée) : "),
  );
  const passwordConfirmation = await readHidden("Confirme le mot de passe : ");
  if (password !== passwordConfirmation) {
    throw new Error("Les deux mots de passe ne correspondent pas.");
  }

  const supabase = createSupabasePrivilegedClient();
  const { data: existingOwner, error: ownerLookupError } = await supabase
    .from("profiles")
    .select("id")
    .eq("role", "OWNER")
    .limit(1)
    .maybeSingle();

  if (ownerLookupError) {
    throw new Error(
      "Impossible de vérifier les profils. Applique d’abord les migrations Supabase.",
    );
  }
  if (existingOwner) {
    throw new Error(
      "Un profil OWNER existe déjà. Ce script ne crée que le premier propriétaire.",
    );
  }

  const { data, error: createUserError } = await supabase.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { full_name: fullName },
  });

  if (createUserError || !data.user) {
    throw new Error(
      createUserError?.message ?? "Supabase n’a pas retourné le nouvel utilisateur.",
    );
  }

  const { error: profileError } = await supabase.from("profiles").insert({
    id: data.user.id,
    full_name: fullName,
    role: "OWNER",
    is_active: true,
  });

  if (profileError) {
    const { error: cleanupError } = await supabase.auth.admin.deleteUser(data.user.id);
    if (cleanupError) {
      throw new Error(
        "Le profil OWNER n’a pas été créé et l’utilisateur Auth n’a pas pu être supprimé. Vérifie Supabase avant de relancer le script.",
      );
    }
    throw new Error(
      "Le profil OWNER n’a pas pu être créé. Le nouvel utilisateur Auth a été supprimé.",
    );
  }

  stdout.write(`Compte OWNER créé pour ${email}. Connecte-toi sur /admin/login.\n`);
}

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : "Erreur inconnue.";
  console.error(`Création du premier compte impossible : ${message}`);
  process.exitCode = 1;
});
