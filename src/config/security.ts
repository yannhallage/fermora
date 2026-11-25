import helmet from "helmet";
import { env } from "./env.js";

const supabaseImageOrigin = env.SUPABASE_URL
  ? new URL(env.SUPABASE_URL).origin
  : null;

export const securityHeaders = helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      baseUri: ["'self'"],
      connectSrc: ["'self'"],
      fontSrc: ["'self'", "https://fonts.gstatic.com"],
      formAction: ["'self'"],
      frameAncestors: ["'none'"],
      imgSrc: [
        "'self'",
        "data:",
        "blob:",
        "https://images.unsplash.com",
        "https://images.pexels.com",
        ...(supabaseImageOrigin ? [supabaseImageOrigin] : []),
      ],
      objectSrc: ["'none'"],
      scriptSrc: ["'self'", "https://unpkg.com"],
      styleSrc: ["'self'", "https://fonts.googleapis.com"],
      upgradeInsecureRequests: env.NODE_ENV === "production" ? [] : null,
    },
  },
});
