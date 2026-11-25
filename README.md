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
```

Copier `.env.example` vers `.env` pour configurer le serveur et les clés Supabase. Les étapes d’application des migrations et de création du premier propriétaire sont dans [docs/AUTH_SETUP.md](docs/AUTH_SETUP.md).

## Administration et authentification

La maquette admin originale est conservée dans `references/admin.html`. Les routes `/admin/*` sont rendues par EJS et protégées par Supabase Auth. Pour configurer un compte administrateur, les variables serveur, la migration locale et le template de récupération, suivre [docs/AUTH_SETUP.md](docs/AUTH_SETUP.md). Aucun identifiant de test n’est fourni et aucune inscription publique n’est activée.

Le schéma Prisma indicatif est disponible dans `prisma/schema.prisma`. L’application utilise actuellement le SDK Supabase directement ; Prisma n’est pas installé.

## État fonctionnel

La page d’accueil et les filtres de la sélection sont rendus par Express/EJS. Les six produits proviennent temporairement du serveur et restent illustratifs ; prix, stocks, coordonnées, contact persistant et administration ne sont pas activés. Le formulaire de démonstration prépare un message dans le navigateur, sans l’envoyer ni l’enregistrer.

Le code Supabase Auth et le shell administratif sont présents, mais restent indisponibles tant que le schéma distant et le compte OWNER ne sont pas configurés. Les migrations SQL locales comprennent les tables auth et les tables métier initiales ; elles ne sont pas encore appliquées au projet distant. Les pages admin affichent des états vides plutôt que les données fictives de la maquette. Les opérations CRUD restent à implémenter.
