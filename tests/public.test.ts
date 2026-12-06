import { describe, expect, it } from "vitest";
import request from "supertest";
import { app } from "../src/app.js";

describe("public SSR routes", () => {
  it("renders the home page and product section through SSR", async () => {
    const response = await request(app).get("/");

    expect(response.status).toBe(200);
    expect(response.headers["content-type"]).toContain("text/html");
    expect(response.text).toContain("Le meilleur de la ferme,");
    expect(response.text).toContain('data-products-api="/api/public/products"');
    expect(response.text).toContain("href=\"/css/app.css\"");
  });

  it("validates public catalogue query parameters", async () => {
    const response = await request(app).get(`/api/public/products?recherche=${"x".repeat(101)}`);

    expect(response.status).toBe(400);
    expect(response.body.error).toBe("Paramètres de recherche invalides.");
  });

  it("returns a real not-found status for unknown pages", async () => {
    const response = await request(app).get("/page-inconnue");

    expect(response.status).toBe(404);
    expect(response.text).toContain("Cette page est introuvable.");
  });

  it("reports the HTTP health status", async () => {
    const response = await request(app).get("/health");

    expect(response.status).toBe(200);
    expect(response.body.status).toBe("ok");
  });
});
