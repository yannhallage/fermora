# FERMORA

Site public SSR construit avec Express.js, TypeScript, EJS et Tailwind CSS. La page d’origine est conservée dans `index.html` et `references/index.html`.

## Prérequis

- Node.js 22 ou plus récent.
- pnpm 12.23.0, déclaré dans `package.json` (Corepack ou `npm exec --package=pnpm@12.23.0 -- pnpm`).

## Démarrer en développement

```bash
pnpm install
pnpm dev
```

L’application est disponible sur `http://localhost:3000`. Tailwind compile ses classes depuis les templates EJS et le JavaScript public.

## Commandes

```bash
pnpm dev        # Express et Tailwind en surveillance
pnpm build      # CSS de production et compilation TypeScript
pnpm start      # Serveur compilé
pnpm typecheck  # Vérification TypeScript
pnpm lint       # ESLint
pnpm test       # Tests HTTP SSR
pnpm admin:first-user # Créer le premier propriétaire, après les migrations Supabase
pnpm categories:seed  # Initialiser les trois catégories du catalogue
```

Copier `.env.example` vers `.env` pour configurer le serveur et les clés Supabase. Les étapes d’application des migrations et de création du premier propriétaire sont dans [docs/AUTH_SETUP.md](docs/AUTH_SETUP.md).

## Administration et authentification

La maquette admin originale est conservée dans `references/admin.html`. Les routes `/admin/*` sont rendues par EJS et protégées par Supabase Auth. Pour configurer un compte administrateur, les variables serveur, la migration locale et le template de récupération, suivre [docs/AUTH_SETUP.md](docs/AUTH_SETUP.md). Aucun identifiant de test n’est fourni et aucune inscription publique n’est activée.

Le schéma Prisma indicatif est disponible dans `prisma/schema.prisma`. L’application utilise actuellement le SDK Supabase directement ; Prisma n’est pas installé.

## État fonctionnel

La page publique et son rendu initial sont alimentés depuis Supabase. Elle n’affiche que les produits publiés avec un prix fixe en XOF; les filtres et la recherche utilisent un GET JSON et montrent des skeletons pendant le chargement. Le formulaire de contact reste une démonstration locale.

L’admin Produits permet uniquement l’ajout (prix et photo obligatoires, publication immédiate) et la suppression définitive avec confirmation. Les autres sections admin restent des pages de présentation. Le bucket `fermora-products` est créé par la migration `202611250003_product_storage.sql`; cette nouvelle migration doit encore être appliquée au projet Supabase lié. Les migrations `202611250001` et `202611250002` sont déjà appliquées.
