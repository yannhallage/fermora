# Progression

## P00 — Terminé

- Dépôt initial : un seul `index.html`, sans stack applicative ni dépendances.
- Référence lue intégralement et conservée intacte dans `index.html` et `references/index.html`.
- Sections, interactions, ressources externes, responsive et limites des données de démonstration consignés dans `ARCHITECTURE.md`.
- Aucun ancien fichier supprimé, aucune connexion ni migration distante.

## P01 — En cours

Fondations Express, TypeScript strict, EJS et Tailwind local ajoutées. Les routes SSR, le filtre serveur, la page 404, la réponse de santé et le formulaire de démonstration sont implémentés. Vérification de type, lint, tests HTTP, build de production et rendu navigateur à terminer avant de déclarer P01 achevée.

## P02/P03/P05 — En cours

- Copie intacte de la maquette admin dans `references/admin.html`; navigation et pages SSR reprennent son design, sans les données fictives ni le stockage `localStorage`.
- Migrations locales préparées pour `profiles`, `admin_sessions` et le schéma métier initial. Aucune migration distante exécutée.
- Script `pnpm admin:first-user` préparé : création interactive du premier utilisateur Auth et de son profil OWNER.
- Connexion, déconnexion, récupération et changement de mot de passe côté serveur ; cookie opaque HttpOnly et jetons chiffrés en base.
- Pages admin protégées par profil actif OWNER/ADMIN. Aucune inscription publique.
- À faire pour activer l’auth : lier le CLI au bon projet, appliquer les migrations, créer le premier OWNER et configurer le template de récupération email.
- Les pages du catalogue, des demandes, messages et CMS affichent des états vides jusqu’à l’implémentation des repositories CRUD. La maquette contenait des données fictives localStorage qui ne sont pas utilisées.
