// Keep the suite isolated from the developer's .env and any live Supabase project.
process.env.SUPABASE_URL = "";
process.env.SUPABASE_PUBLISHABLE_KEY = "";
process.env.SUPABASE_SECRET_KEY = "";
process.env.SUPABASE_STORAGE_BUCKET = "fermora-products";
process.env.SESSION_SECRET = "";
