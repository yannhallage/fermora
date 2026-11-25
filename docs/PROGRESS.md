# Progression

## P00 — Terminé

- Dépôt initial : un seul `index.html`, sans stack applicative ni dépendances.
- Référence lue intégralement et conservée intacte dans `index.html` et `references/index.html`.
- Sections, interactions, ressources externes, responsive et limites des données de démonstration consignés dans `ARCHITECTURE.md`.
- Aucun ancien fichier supprimé, aucune connexion ni migration distante.

## P01 — Terminé

Fondations Express, TypeScript strict, EJS et Tailwind local ajoutées. Les routes SSR, filtres, page 404, réponse de santé et formulaire de démonstration sont implémentés. Typecheck, lint, tests et build passent.

## P02/P03/P05 — En cours

- Copie intacte de la maquette admin dans `references/admin.html`; navigation et pages SSR reprennent son design, sans les données fictives ni le stockage `localStorage`.
- Migrations d’auth et tables métier initiales appliquées au projet Supabase lié; migration Storage 003 ajoutée localement et encore à pousser.
- Script `pnpm admin:first-user` préparé : création interactive du premier utilisateur Auth et de son profil OWNER.
- Connexion, déconnexion, récupération et changement de mot de passe côté serveur ; cookie opaque HttpOnly et jetons chiffrés en base.
- Pages admin protégées par profil actif OWNER/ADMIN. Aucune inscription publique.
- À faire pour activer l’auth : créer le premier OWNER et configurer les redirections et le template de récupération email.
- Catalogue public et page admin Produits reliés aux tables Supabase. L’admin permet seulement d’ajouter et supprimer des produits; les autres pages admin restent des états vides. La maquette contenant des données `localStorage` n’est pas utilisée.
