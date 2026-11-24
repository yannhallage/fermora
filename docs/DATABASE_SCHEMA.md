# Schéma de base de données

## État

Aucune base distante n’est connectée et aucune migration n’a été créée ou exécutée en P00/P01. La page utilise une fixture serveur temporaire ; les six produits et leurs catégories ne sont pas des enregistrements métier.

## Proposition P02

Préparer des migrations PostgreSQL versionnées pour `profiles`, `categories`, `products`, `product_images`, `product_attributes`, `media_assets`, `site_settings`, `site_pages`, `site_sections`, `gallery_items`, `faq_items`, `quote_requests`, `contact_messages` et `audit_logs`.

Les prix seront stockés en unités entières XOF. Les produits sépareront publication (`DRAFT`, `PUBLISHED`, `ARCHIVED`) et disponibilité commerciale (`AVAILABLE`, `OUT_OF_STOCK`, `ON_REQUEST`, `COMING_SOON`). Les identifiants seront des UUID, les dates `TIMESTAMPTZ`, et le schéma inclura clés étrangères, contraintes, index, RLS et règles de suppression contrôlée pour les médias.

La clé serveur privilégiée ne sera jamais exposée au navigateur. Les autorisations Express resteront obligatoires même avec RLS. Toute migration distante attendra une autorisation explicite et aucune base existante ne sera réinitialisée.
