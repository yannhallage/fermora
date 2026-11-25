# Schéma de base de données

## État

Aucune migration distante n’a été exécutée. Les migrations locales préparent `profiles`, `admin_sessions` et les tables métier initiales. La page publique utilise toujours une fixture serveur temporaire ; les six produits et leurs catégories ne sont pas des enregistrements métier.

## Tables préparées localement

`202611250001_admin_auth.sql` crée `profiles` et `admin_sessions`. `202611250002_business_tables.sql` crée `categories`, `products`, `product_images`, `product_attributes`, `media_assets`, `site_settings`, `site_pages`, `site_sections`, `gallery_items`, `faq_items`, `quote_requests`, `contact_messages` et `audit_logs`, avec contraintes, index, triggers `updated_at` et RLS.

`prisma/schema.prisma` est une correspondance du schéma `public` pour lecture et référence. Prisma n’est pas installé ni utilisé par l’application. Le SQL reste la source de vérité pour les contraintes CHECK, les triggers, l’index partiel et la clé étrangère vers `auth.users`; ne pas lancer Prisma Migrate ou `db push` avec cette référence.

`profiles` relie un profil autorisé à `auth.users`. Le profil porte le nom, le rôle (`OWNER`, `ADMIN`, `EDITOR`) et le statut actif. `admin_sessions` conserve uniquement le hash du cookie opaque, le flux, l’expiration et une charge utile chiffrée qui contient les jetons Supabase. Les tables métier ne sont accessibles qu’au serveur via `service_role`; RLS est activé.

Les prix sont stockés en unités entières XOF. Les produits séparent publication (`DRAFT`, `PUBLISHED`, `ARCHIVED`) et disponibilité commerciale (`AVAILABLE`, `OUT_OF_STOCK`, `ON_REQUEST`, `COMING_SOON`). Les identifiants sont des UUID, les dates `TIMESTAMPTZ`, et les clés étrangères empêchent la suppression de médias encore utilisés.

Les migrations n’ont pas été appliquées au projet distant : l’URL de `.env` ne correspond pas au projet visible dans la session Supabase CLI. Vérifier la cible avant tout `db push`; ne jamais réinitialiser une base existante.
