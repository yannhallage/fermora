# Schéma de base de données

## État

Aucune base distante n’est connectée et aucune migration distante n’a été exécutée. Une migration locale d’authentification prépare `profiles` et `admin_sessions`. La page publique utilise toujours une fixture serveur temporaire ; les six produits et leurs catégories ne sont pas des enregistrements métier.

## Proposition P02

Préparer des migrations PostgreSQL versionnées pour `profiles`, `categories`, `products`, `product_images`, `product_attributes`, `media_assets`, `site_settings`, `site_pages`, `site_sections`, `gallery_items`, `faq_items`, `quote_requests`, `contact_messages` et `audit_logs`.

`profiles` relie un profil autorisé à `auth.users`. Le profil porte le nom, le rôle (`OWNER`, `ADMIN`, `EDITOR`) et le statut actif. `admin_sessions` conserve uniquement le hash du cookie opaque, le flux, l’expiration et une charge utile chiffrée qui contient les jetons Supabase. Seul `service_role` dispose de droits SQL sur ces tables; RLS est activé.

Les prix seront stockés en unités entières XOF. Les produits sépareront publication (`DRAFT`, `PUBLISHED`, `ARCHIVED`) et disponibilité commerciale (`AVAILABLE`, `OUT_OF_STOCK`, `ON_REQUEST`, `COMING_SOON`). Les identifiants seront des UUID, les dates `TIMESTAMPTZ`, et le schéma inclura clés étrangères, contraintes, index, RLS et règles de suppression contrôlée pour les médias.

La clé serveur privilégiée ne sera jamais exposée au navigateur. Les autorisations Express resteront obligatoires même avec RLS. Toute migration distante attendra une autorisation explicite et aucune base existante ne sera réinitialisée.
