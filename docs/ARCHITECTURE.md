# Architecture FERMORA

## Audit P00

Le dépôt initial ne contenait que `index.html`, sans manifeste, serveur, dépendances ni base de données. La référence contient une landing page française avec une barre d’information, navigation desktop/mobile, hero, services, produits, présentation de la ferme, engagements, espace professionnels, FAQ, contact, footer et deux dialogues.

Le style utilise Tailwind via son navigateur CDN, Manrope et DM Sans via Google Fonts, des images distantes Unsplash/Pexels et Lucide via un script UMD. Le JavaScript de référence gérait le menu mobile, les filtres et la recherche sur un tableau local, les fiches dans une modale, le formulaire de démonstration, WhatsApp facultatif, la copie, la FAQ native, le bouton haut de page et une révélation IntersectionObserver respectant `prefers-reduced-motion`.

Risques repérés : le catalogue et ses filtres dépendaient du JavaScript et n’étaient pas SSR ; le formulaire n’envoyait rien mais pouvait laisser croire à une opération; les produits étaient injectés par `innerHTML`; l’adresse, le numéro et l’email n’étaient pas renseignés ; les images, polices et icônes dépendaient de services tiers. Les classes responsive sont mobile-first et couvrent les breakpoints Tailwind usuels. La grille 2 colonnes à partir de `sm` et les cartes longues seront vérifiées visuellement sur petit écran.

## Architecture P01

Une application Express unique utilise TypeScript strict, EJS et Tailwind CLI. Les routes SSR appellent le contrôleur, qui valide les filtres avec Zod et demande un ViewModel au service. Le repository temporaire sert les six exemples déjà présents dans la référence. Les templates échappent les champs dynamiques via `<%=` ; le rendu HTML des partials n’est utilisé que pour inclure des templates maîtrisés.

`src/app.ts` configure Helmet, la CSP, la compression, les fichiers statiques, le moteur EJS et les routes. `src/server.ts` démarre le serveur Node. `public/js/home.js` ne contient que les interactions visuelles et la préparation locale du formulaire de démonstration. La recherche et le filtrage de la sélection sont traités sur le serveur et restent utilisables sans JavaScript.

L’admin fourni est conservé dans `references/admin.html`. Son contenu métier fictif et ses mutations localStorage ne sont pas utilisés. L’interface est convertie en shell EJS avec les mêmes groupes de navigation, palette et typographies. L’authentification passe par Supabase Auth depuis Express ; un identifiant opaque est envoyé dans un cookie HttpOnly et seul son hash est indexé en base. Les jetons sont chiffrés avec AES-256-GCM avant stockage dans `admin_sessions`. Le middleware vérifie l’utilisateur côté Auth et le profil actif côté serveur à chaque requête protégée. Les contrôles CSRF utilisent un cookie signé HttpOnly, un champ de formulaire et SameSite Strict.

Les versions installées sont gérées par `pnpm-lock.yaml`. Node 22 est la base LTS compatible avec l’environnement présent. Tailwind 4 place sa CLI dans `@tailwindcss/cli` ; le CSS est compilé localement.

## À venir

La migration locale d’authentification est préparée, mais n’est pas appliquée. Les variables de projet et le compte OWNER sont à configurer dans Supabase avant de pouvoir tester une vraie connexion. P04 raccordera catalogue et données; les actions CRUD de l’admin restent désactivées jusqu’à ces repositories. Les données de démonstration ne doivent pas être considérées comme des produits en production.
