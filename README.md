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
```

Copier `.env.example` vers `.env` pour modifier le port ou l’URL publique. Aucune clé Supabase n’est nécessaire à cette phase.

## État fonctionnel

La page d’accueil et les filtres de la sélection sont rendus par Express/EJS. Les six produits proviennent temporairement du serveur et restent illustratifs ; prix, stocks, coordonnées, contact persistant et administration ne sont pas activés. Le formulaire de démonstration prépare un message dans le navigateur, sans l’envoyer ni l’enregistrer.

Supabase, les routes catalogue complètes, l’authentification et l’espace administratif sont prévus dans les phases suivantes. Aucune migration distante n’est incluse.
