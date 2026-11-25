import { env } from "./env.js";

export const appConfig = {
  name: "FERMORA",
  tagline: "La qualité prend racine.",
  language: "fr-CI",
  country: "Côte d’Ivoire",
  url: env.APP_URL.replace(/\/$/, ""),
  phone: "",
  email: "",
  whatsappNumber: "225747170370",
};
