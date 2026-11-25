import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";
import { z } from "zod";
import { env } from "../../config/env.js";
import type { AdminSessionRow } from "../../core/types/database.js";
import { AuthStoreError } from "./auth.errors.js";
import type { SessionTokenPayload } from "./auth.types.js";

const payloadSchema = z.object({
  accessToken: z.string().min(1),
  refreshToken: z.string().min(1),
  accessExpiresAt: z.number().int().positive(),
  flow: z.enum(["admin", "recovery"]),
});

function encryptionKey(): Buffer {
  if (!env.SESSION_SECRET) throw new AuthStoreError();
  return createHash("sha256").update(env.SESSION_SECRET, "utf8").digest();
}

export function hashOpaqueSessionId(sessionId: string): string {
  return createHash("sha256").update(sessionId, "utf8").digest("hex");
}

export function encryptSessionPayload(payload: SessionTokenPayload): {
  encryptedPayload: string;
  iv: string;
  authTag: string;
} {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", encryptionKey(), iv);
  const encrypted = Buffer.concat([
    cipher.update(JSON.stringify(payload), "utf8"),
    cipher.final(),
  ]);

  return {
    encryptedPayload: encrypted.toString("base64url"),
    iv: iv.toString("base64url"),
    authTag: cipher.getAuthTag().toString("base64url"),
  };
}

export function decryptSessionPayload(record: AdminSessionRow): SessionTokenPayload {
  try {
    const decipher = createDecipheriv(
      "aes-256-gcm",
      encryptionKey(),
      Buffer.from(record.iv, "base64url"),
    );
    decipher.setAuthTag(Buffer.from(record.auth_tag, "base64url"));
    const cleartext = Buffer.concat([
      decipher.update(Buffer.from(record.encrypted_payload, "base64url")),
      decipher.final(),
    ]).toString("utf8");

    return payloadSchema.parse(JSON.parse(cleartext));
  } catch {
    throw new AuthStoreError();
  }
}
