# Configuration de l’authentification admin

## Variables serveur

Copiez `.env.example` vers `.env`, puis renseignez les quatre variables Supabase côté serveur :

- `SUPABASE_URL` : URL du projet.
- `SUPABASE_PUBLISHABLE_KEY` : clé publique utilisée uniquement par le client Auth serveur.
- `SUPABASE_SECRET_KEY` : clé privilégiée, strictement côté serveur.
- `SUPABASE_STORAGE_BUCKET` : bucket d’images du catalogue, `fermora-products` par défaut.
- `SESSION_SECRET` : secret aléatoire d’au moins 32 caractères pour chiffrer les jetons de session.

Générez un secret avec Node.js :

```bash
node -e "console.log(require('node:crypto').randomBytes(48).toString('base64url'))"
```

Ne mettez aucune de ces valeurs dans les templates ou le JavaScript public. Changer `SESSION_SECRET` invalide les sessions stockées, qui devront être supprimées puis recréées.

## Base de données et premier compte

Les migrations versionnées dans `supabase/migrations/` créent les tables d’authentification, le schéma métier et le bucket d’images. Les migrations 001 et 002 sont déjà appliquées au projet lié; la migration 003 du bucket doit être poussée avant les uploads produits.

Pour appliquer les prochaines migrations avec la CLI 2 installée sur ce poste, authentifie-toi puis lie le dépôt au bon `project-ref` (le mot de passe PostgreSQL du projet peut être demandé). Vérifie la cible et prévisualise avant l’application :

```bash
supabase login
supabase link --project-ref <project-ref>
supabase db push --dry-run --linked
supabase db push --linked
```

La CLI 3 utilise `--remote` à la place de `--linked`. La CLI applique seulement les migrations locales encore absentes du projet distant. [Workflow officiel Supabase CLI](https://supabase.com/docs/guides/local-development/cli-workflows). N’exécute pas de migrations si des tables existantes portent déjà ces noms sans avoir comparé leurs colonnes et contraintes.

Désactive les inscriptions publiques dans les paramètres Auth. Une fois les migrations appliquées et le `.env` configuré, crée le premier compte depuis le terminal :

```bash
pnpm admin:first-user
pnpm categories:seed
```

Le premier script demande l’adresse email, le nom et un mot de passe saisi sans affichage. Il crée l’utilisateur confirmé dans Supabase Auth, puis son profil `OWNER`. Il refuse de créer un deuxième propriétaire. Le second initialise les catégories Volaille, Œufs et Agriculture sans remplacer les catégories déjà présentes. Le mot de passe ne doit pas être passé dans une commande ni commité.

`auth.users` est gérée par Supabase. `public.profiles` donne le rôle et l’état d’accès. `public.admin_sessions` est remplie automatiquement par l’application après la connexion et ne doit pas être renseignée manuellement. Les tables métier sont préparées, mais les pages admin CRUD ne sont pas encore raccordées à ces données.

Le rôle `OWNER` ou `ADMIN` est requis pour accéder à `/admin`. Une personne sans profil actif et autorisé ne peut pas ouvrir l’espace. Aucune route d’inscription admin n’existe. L’écran Produits autorise uniquement l’ajout et la suppression; les autres pages admin ne sont pas encore raccordées aux données.

## Récupération du mot de passe

Ajoutez `<APP_URL>/admin/reset-password` aux URL de redirection autorisées dans Supabase Auth. Pour éviter qu’un scanner d’emails consomme le lien avant le propriétaire, configurez le template « Reset password » avec un lien vers le serveur et le `token_hash` :

```html
<a href="{{ .RedirectTo }}?token_hash={{ .TokenHash }}&type=recovery">Choisir un nouveau mot de passe</a>
```

La page affiche d’abord un bouton de confirmation. Le serveur appelle ensuite `verifyOtp` en POST, range les jetons chiffrés dans `admin_sessions`, pose un cookie opaque HttpOnly, puis permet la mise à jour du mot de passe. Le navigateur ne reçoit jamais les jetons Supabase.

La configuration des URL de redirection et du template email reste à faire dans Supabase. Avant toute migration future, vérifie que le CLI est lié au même projet que `SUPABASE_URL`.
