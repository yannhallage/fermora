import { describe, expect, it } from "vitest";
import request from "supertest";
import { app } from "../src/app.js";

describe("admin authentication routes", () => {
  it("renders a noindex login form and explains missing Supabase configuration", async () => {
    const response = await request(app).get("/admin/login");

    expect(response.status).toBe(200);
    expect(response.text).toContain('name="robots" content="noindex,nofollow"');
    expect(response.text).toContain("Supabase n’est pas encore configuré");
    expect(response.text).toContain('name="_csrf"');
    expect(response.headers["set-cookie"]).toEqual(
      expect.arrayContaining([expect.stringContaining("fermora_admin_csrf=")]),
    );
  });

  it("redirects unauthenticated visits to protected admin pages", async () => {
    const response = await request(app).get("/admin/dashboard");

    expect(response.status).toBe(303);
    expect(response.headers.location).toBe("/admin/login");
  });

  it("protects product creation and deletion routes with the existing admin session", async () => {
    const createResponse = await request(app).post("/admin/produits").type("form").send({
      name: "Produit test",
    });
    const deleteResponse = await request(app).post(
      "/admin/produits/00000000-0000-4000-8000-000000000001/supprimer",
    );

    expect(createResponse.status).toBe(303);
    expect(createResponse.headers.location).toBe("/admin/login");
    expect(deleteResponse.status).toBe(303);
    expect(deleteResponse.headers.location).toBe("/admin/login");
  });

  it("rejects login posts without a valid CSRF token", async () => {
    const response = await request(app)
      .post("/admin/login")
      .type("form")
      .send({ email: "owner@example.test", password: "not-a-real-password" });

    expect(response.status).toBe(403);
    expect(response.text).toContain("Demande expirée");
  });

  it("accepts login posts from the origin currently serving the app", async () => {
    const loginPage = await request(app).get("/admin/login");
    const setCookieHeader = loginPage.headers["set-cookie"];
    const csrfCookie = (Array.isArray(setCookieHeader) ? setCookieHeader : [setCookieHeader])
      .find((value) => value?.startsWith("fermora_admin_csrf="));
    const csrfToken = loginPage.text.match(/name="_csrf" value="([^"]+)"/)?.[1];

    const response = await request(app)
      .post("/admin/login")
      .set("Cookie", csrfCookie?.split(";")[0] ?? "")
      .set("Origin", "http://127.0.0.1:3000")
      .set("Host", "127.0.0.1:3000")
      .type("form")
      .send({ _csrf: csrfToken, email: "owner@example.test", password: "not-a-real-password" });

    expect(response.status).not.toBe(403);
  });

  it("does not pretend that login works without Supabase credentials", async () => {
    const loginPage = await request(app).get("/admin/login");
    const setCookieHeader = loginPage.headers["set-cookie"];
    const csrfCookie = (Array.isArray(setCookieHeader) ? setCookieHeader : [setCookieHeader])
      .find((value) => value?.startsWith("fermora_admin_csrf="));
    const csrfToken = loginPage.text.match(/name="_csrf" value="([^"]+)"/)?.[1];

    expect(csrfCookie).toBeDefined();
    expect(csrfToken).toBeDefined();

    const response = await request(app)
      .post("/admin/login")
      .set("Cookie", csrfCookie?.split(";")[0] ?? "")
      .type("form")
      .send({ _csrf: csrfToken, email: "owner@example.test", password: "not-a-real-password" });

    expect(response.status).toBe(503);
    expect(response.text).toContain("Configurez Supabase");
  });
});
