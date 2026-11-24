import { describe, expect, it } from "vitest";
import request from "supertest";
import { app } from "../src/app.js";

describe("public SSR routes", () => {
  it("renders the home page and product cards in the initial HTML", async () => {
    const response = await request(app).get("/");

    expect(response.status).toBe(200);
    expect(response.headers["content-type"]).toContain("text/html");
    expect(response.text).toContain("Le meilleur de la ferme,");
    expect(response.text.match(/data-product-open/g)).toHaveLength(6);
    expect(response.text).toContain("href=\"/css/app.css\"");
  });

  it("applies catalogue filters on the server", async () => {
    const response = await request(app).get("/?categorie=oeufs&recherche=frais");

    expect(response.status).toBe(200);
    expect(response.text).toContain("Œufs frais");
    expect(response.text.match(/data-product-open/g)).toHaveLength(1);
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
