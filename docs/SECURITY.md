# Sécurité

## Mesures présentes en P01

- Helmet configure les en-têtes et une CSP limitée aux ressources actuellement nécessaires (self, Google Fonts, Lucide, Unsplash et Pexels).
- Les réponses EJS échappent les données dynamiques. Les cartes produits sont rendues par le serveur ; le script ne construit plus les cartes avec `innerHTML`.
- Express ne révèle pas son en-tête `X-Powered-By`, compresse les réponses, limite les corps URL-encodés à 16 Ko et refuse les dotfiles dans les fichiers statiques.
- Les variables d’environnement sont validées avec Zod. Les erreurs HTTP internes ne sont pas renvoyées au visiteur.
- Les formulaires restent explicitement en mode démonstration : aucune donnée n’est persistée ou annoncée comme envoyée.

## Limites avant mise en production

Les ressources d’images, polices et icônes sont externes. Aucun compte administrateur, stockage, session ni jeton Supabase n’est configuré. Le formulaire serveur répond `501` et ne traite pas les données. CSRF, limitation de débit, anti-spam, sessions, autorisations, uploads et RLS seront ajoutés dans leurs phases respectives avant d’activer ces opérations.
