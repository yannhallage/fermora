import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import type { Request, RequestHandler, Response } from "express";
import { env } from "../../config/env.js";

export const csrfCookieName = "fermora_admin_csrf";
const csrfLifetimeMs = 4 * 60 * 60 * 1000;
const processCsrfSecret = randomBytes(32);

function csrfSignature(token: string): string {
  const secret = env.SESSION_SECRET
    ? Buffer.from(env.SESSION_SECRET, "utf8")
    : processCsrfSecret;
  return createHmac("sha256", secret).update(token, "utf8").digest("base64url");
}

function makeCsrfCookieValue(token: string): string {
  return `${token}.${csrfSignature(token)}`;
}

function readSignedCsrfToken(
  cookieValue: string | undefined,
): string | undefined {
  if (!cookieValue) return undefined;
  const separator = cookieValue.lastIndexOf(".");
  if (separator < 1) return undefined;

  const token = cookieValue.slice(0, separator);
  const submittedSignature = cookieValue.slice(separator + 1);
  const expectedSignature = csrfSignature(token);
  const submitted = Buffer.from(submittedSignature);
  const expected = Buffer.from(expectedSignature);

  if (
    submitted.length !== expected.length ||
    !timingSafeEqual(submitted, expected)
  )
    return undefined;
  return token;
}

export function rotateCsrfToken(response: Response): string {
  const token = randomBytes(32).toString("base64url");
  response.cookie(csrfCookieName, makeCsrfCookieValue(token), {
    httpOnly: true,
    maxAge: csrfLifetimeMs,
    path: "/admin",
    sameSite: "strict",
    secure: env.NODE_ENV === "production",
  });
  response.locals.csrfToken = token;
  return token;
}

export function readRequestCookie(
  request: Request,
  name: string,
): string | undefined {
  const header = request.headers.cookie;
  if (!header) return undefined;

  for (const entry of header.split(";")) {
    const separator = entry.indexOf("=");
    if (separator < 0) continue;

    const key = entry.slice(0, separator).trim();
    if (key !== name) continue;

    const value = entry.slice(separator + 1).trim();
    try {
      return decodeURIComponent(value);
    } catch {
      return undefined;
    }
  }

  return undefined;
}

export const attachCsrfToken: RequestHandler = (request, response, next) => {
  const existingCookie = readRequestCookie(request, csrfCookieName);
  const existingToken = readSignedCsrfToken(existingCookie);
  response.locals.csrfToken = existingToken ?? rotateCsrfToken(response);
  next();
};

function constantTimeMatch(
  left: string | undefined,
  right: string | undefined,
): boolean {
  if (!left || !right) return false;
  const leftBuffer = Buffer.from(left);
  const rightBuffer = Buffer.from(right);
  return (
    leftBuffer.length === rightBuffer.length &&
    timingSafeEqual(leftBuffer, rightBuffer)
  );
}

export const verifyCsrfToken: RequestHandler = (request, response, next) => {
  const cookieToken = readSignedCsrfToken(
    readRequestCookie(request, csrfCookieName),
  );
  const submittedToken =
    typeof request.body?._csrf === "string" ? request.body._csrf : undefined;
  const submittedOrigin = request.get("origin");
  const configuredOrigin = new URL(env.APP_URL).origin;
  const forwardedProtocol = request
    .get("x-forwarded-proto")
    ?.split(",")[0]
    ?.trim();
  const requestProtocol = forwardedProtocol ?? request.protocol;
  const forwardedHost = request.get("x-forwarded-host")?.split(",")[0]?.trim();
  const requestHost = forwardedHost ?? request.get("host");
  let requestOrigin: string | undefined;
  if (requestHost) {
    try {
      requestOrigin = new URL(`${requestProtocol}://${requestHost}`).origin;
    } catch {
      requestOrigin = undefined;
    }
  }
  const originMatches =
    !submittedOrigin ||
    submittedOrigin === "null" ||
    submittedOrigin === configuredOrigin ||
    (requestOrigin !== undefined && submittedOrigin === requestOrigin);

  if (!originMatches || !constantTimeMatch(cookieToken, submittedToken)) {
    response.setHeader("Cache-Control", "private, no-store, max-age=0");
    response.setHeader("Pragma", "no-cache");
    response.status(403).render("layouts/auth", {
      errorMessage:
        "La demande a expiré. Rechargez le formulaire puis réessayez.",
      meta: { title: "Demande expirée — FERMORA" },
      page: "pages/auth/csrf-error",
      siteName: "FERMORA",
    });
    return;
  }

  next();
};
