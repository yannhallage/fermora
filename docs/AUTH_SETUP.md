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

## Base de données et compte initial

La migration locale `supabase/migrations/202611250001_admin_auth.sql` crée les profils et le stockage persistant des sessions chiffrées. Elle n’a pas été appliquée à un projet distant.

Après avoir configuré un projet Supabase, appliquez la migration selon votre workflow Supabase. Désactivez les inscriptions publiques dans les paramètres Auth. Créez ou invitez le premier utilisateur depuis l’interface d’administration Supabase, puis ajoutez son profil avec son UUID Auth :

```sql
insert into public.profiles (id, full_name, role, is_active)
select id, 'Nom du propriétaire', 'OWNER', true
from auth.users
where email = 'ADRESSE_ADMIN_A_REMPLACER';
```

Le rôle `OWNER` ou `ADMIN` est requis pour accéder à `/admin`. Une personne sans profil actif et autorisé ne peut pas ouvrir l’espace, même si son authentification Supabase réussit. Aucune route d’inscription admin n’existe.

## Récupération du mot de passe

Ajoutez `<APP_URL>/admin/reset-password` aux URL de redirection autorisées dans Supabase Auth. Pour éviter qu’un scanner d’emails consomme le lien avant le propriétaire, configurez le template « Reset password » avec un lien vers le serveur et le `token_hash` :

```html
<a href="{{ .RedirectTo }}?token_hash={{ .TokenHash }}&type=recovery">Choisir un nouveau mot de passe</a>
```

La page affiche d’abord un bouton de confirmation. Le serveur appelle ensuite `verifyOtp` en POST, range les jetons chiffrés dans `admin_sessions`, pose un cookie opaque HttpOnly, puis permet la mise à jour du mot de passe. Le navigateur ne reçoit jamais les jetons Supabase.

La configuration du projet, des templates emails et du compte propriétaire reste à faire dans Supabase. Aucun appel distant n’a été effectué pendant cette intégration.
