# Schéma de base de données

## État

Les migrations `202611250001_admin_auth.sql` et `202611250002_business_tables.sql` ont été appliquées au projet Supabase lié. La migration `202611250003_product_storage.sql` ajoute le bucket public `fermora-products` pour les photos du catalogue; elle est présente localement et reste à appliquer au projet lié.

## Tables préparées localement

`202611250001_admin_auth.sql` crée `profiles` et `admin_sessions`. `202611250002_business_tables.sql` crée `categories`, `products`, `product_images`, `product_attributes`, `media_assets`, `site_settings`, `site_pages`, `site_sections`, `gallery_items`, `faq_items`, `quote_requests`, `contact_messages` et `audit_logs`, avec contraintes, index, triggers `updated_at` et RLS. `202611250003_product_storage.sql` configure les lectures publiques des images du bucket, tandis que les écritures passent par le serveur.

`prisma/schema.prisma` est une correspondance du schéma `public` pour lecture et référence. Prisma n’est pas installé ni utilisé par l’application. Le SQL reste la source de vérité pour les contraintes CHECK, les triggers, l’index partiel et la clé étrangère vers `auth.users`; ne pas lancer Prisma Migrate ou `db push` avec cette référence.

`profiles` relie un profil autorisé à `auth.users`. Le profil porte le nom, le rôle (`OWNER`, `ADMIN`, `EDITOR`) et le statut actif. `admin_sessions` conserve uniquement le hash du cookie opaque, le flux, l’expiration et une charge utile chiffrée qui contient les jetons Supabase. Les tables métier ne sont accessibles qu’au serveur via `service_role`; RLS est activé.

Les prix sont stockés en unités entières XOF. Les produits séparent publication (`DRAFT`, `PUBLISHED`, `ARCHIVED`) et disponibilité commerciale (`AVAILABLE`, `OUT_OF_STOCK`, `ON_REQUEST`, `COMING_SOON`). Les identifiants sont des UUID, les dates `TIMESTAMPTZ`, et les clés étrangères empêchent la suppression de médias encore utilisés.

Les migrations 001 et 002 ont été appliquées à la cible Supabase liée après prévisualisation. Prévisualiser puis appliquer la migration 003 avec `supabase db push --dry-run --linked` et `supabase db push --linked`; vérifier la cible avant tout futur `db push` et ne jamais réinitialiser une base existante.
