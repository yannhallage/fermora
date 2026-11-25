# Sécurité

## Mesures présentes

- Helmet configure les en-têtes et une CSP limitée aux ressources actuellement nécessaires (self, Google Fonts, Lucide, Unsplash et Pexels).
- Les réponses EJS échappent les données dynamiques. Les cartes produits sont rendues par le serveur ; le script ne construit plus les cartes avec `innerHTML`.
- Express ne révèle pas son en-tête `X-Powered-By`, compresse les réponses, limite les corps URL-encodés à 16 Ko et refuse les dotfiles dans les fichiers statiques.
- Les variables d’environnement sont validées avec Zod. Les erreurs HTTP internes ne sont pas renvoyées au visiteur.
- Les formulaires restent explicitement en mode démonstration : aucune donnée n’est persistée ou annoncée comme envoyée.
- Les endpoints d’authentification utilisent Supabase Auth côté serveur, sans route d’inscription. Les clients Supabase sont créés à la demande avec des sessions persistantes désactivées.
- Les routes admin vérifient l’utilisateur auprès de Supabase Auth et vérifient son profil actif/autorisé côté serveur.
- Le navigateur ne reçoit qu’un identifiant aléatoire opaque dans un cookie HttpOnly, Secure en production et SameSite Strict. Le serveur conserve son hash et une charge utile chiffrée AES-256-GCM dans une table RLS réservée au rôle privilégié.
- Le formulaire de connexion, les opérations de récupération et la déconnexion sont protégés par un jeton CSRF signé, un champ de formulaire, SameSite Strict et une vérification d’Origin quand cet en-tête est présent.
- Les demandes de connexion sont limitées par adresse IP. Le stockage d’authentification reste dans PostgreSQL; le stockage en mémoire utilisé par le limiteur ne contient aucune session.

## Limites avant mise en production

Les ressources d’images, polices et icônes sont externes. Les clés Supabase et le compte OWNER ne sont pas configurés dans cet environnement; la migration locale n’a pas été appliquée à un projet distant. La connexion réelle, la récupération email et la rotation des jetons nécessitent donc une configuration Supabase et un test avec ce projet. Le formulaire public répond toujours `501` et n’enregistre aucune donnée. Les modules CRUD, l’anti-spam public et les uploads restent à raccorder avant mise en production.
