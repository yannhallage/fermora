# Configuration de l’authentification admin

## Variables serveur

Copiez `.env.example` vers `.env`, puis renseignez les quatre variables Supabase côté serveur :

- `SUPABASE_URL` : URL du projet.
- `SUPABASE_PUBLISHABLE_KEY` : clé publique utilisée uniquement par le client Auth serveur.
- `SUPABASE_SECRET_KEY` : clé privilégiée, strictement côté serveur.
- `SESSION_SECRET` : secret aléatoire d’au moins 32 caractères pour chiffrer les jetons de session.

Générez un secret avec Node.js :

```bash
node -e "console.log(require('node:crypto').randomBytes(48).toString('base64url'))"
```

Ne mettez aucune de ces valeurs dans les templates ou le JavaScript public. Changer `SESSION_SECRET` invalide les sessions stockées, qui devront être supprimées puis recréées.

## Base de données et premier compte

Les migrations versionnées dans `supabase/migrations/` créent les tables d’authentification et le schéma métier initial. Elles n’ont pas été appliquées à un projet distant.

Applique les migrations dans l’ordre sur le bon projet Supabase. Avec la CLI, authentifie-toi puis lie le dépôt au bon `project-ref` (le mot de passe PostgreSQL du projet peut être demandé). Vérifie le projet lié, prévisualise les changements, puis applique-les :

```bash
supabase login
supabase link --project-ref <project-ref>
supabase db push --dry-run --remote
supabase db push --remote
```

La CLI applique seulement les migrations locales encore absentes du projet distant. [Workflow officiel Supabase CLI](https://supabase.com/docs/guides/local-development/cli-workflows). Sinon, exécute le contenu des migrations dans l’éditeur SQL du bon projet, dans l’ordre. Ne lance pas ces scripts si des tables existantes portent déjà ces noms sans avoir comparé leurs colonnes et contraintes.

Désactive les inscriptions publiques dans les paramètres Auth. Une fois les migrations appliquées et le `.env` configuré, crée le premier compte depuis le terminal :

```bash
pnpm admin:first-user
```

Le script demande l’adresse email, le nom et un mot de passe saisi sans affichage. Il crée l’utilisateur confirmé dans Supabase Auth, puis son profil `OWNER`. Il refuse de créer un deuxième propriétaire. Le mot de passe ne doit pas être passé dans une commande ni commité. Pour un utilisateur Auth déjà existant, ajoute le profil via une opération d’administration contrôlée au lieu de relancer le script.

`auth.users` est gérée par Supabase. `public.profiles` donne le rôle et l’état d’accès. `public.admin_sessions` est remplie automatiquement par l’application après la connexion et ne doit pas être renseignée manuellement. Les tables métier sont préparées, mais les pages admin CRUD ne sont pas encore raccordées à ces données.

Le rôle `OWNER` ou `ADMIN` est requis pour accéder à `/admin`. Une personne sans profil actif et autorisé ne peut pas ouvrir l’espace. Aucune route d’inscription admin n’existe.

## Récupération du mot de passe

Ajoutez `<APP_URL>/admin/reset-password` aux URL de redirection autorisées dans Supabase Auth. Pour éviter qu’un scanner d’emails consomme le lien avant le propriétaire, configurez le template « Reset password » avec un lien vers le serveur et le `token_hash` :

```html
<a href="{{ .RedirectTo }}?token_hash={{ .TokenHash }}&type=recovery">Choisir un nouveau mot de passe</a>
```

La page affiche d’abord un bouton de confirmation. Le serveur appelle ensuite `verifyOtp` en POST, range les jetons chiffrés dans `admin_sessions`, pose un cookie opaque HttpOnly, puis permet la mise à jour du mot de passe. Le navigateur ne reçoit jamais les jetons Supabase.

La configuration des URL de redirection et du template email reste à faire dans Supabase. Vérifie que le CLI est lié au même projet que `SUPABASE_URL` avant d’envoyer une migration distante.
