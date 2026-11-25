export type AdminSection =
  | "dashboard"
  | "produits"
  | "categories"
  | "medias"
  | "demandes"
  | "messages"
  | "contenu"
  | "galerie"
  | "faq"
  | "parametres"
  | "compte";

export type AdminPageDefinition = {
  section: AdminSection;
  title: string;
  description: string;
  icon: string;
  emptyTitle: string;
  emptyDescription: string;
};

const navigation = [
  {
    group: "Vue générale",
    items: [{ section: "dashboard", label: "Tableau de bord", icon: "layout-dashboard" }],
  },
  {
    group: "Catalogue",
    items: [
      { section: "produits", label: "Produits", icon: "package" },
      { section: "categories", label: "Catégories", icon: "layers" },
      { section: "medias", label: "Médiathèque", icon: "images" },
    ],
  },
  {
    group: "Relations clients",
    items: [
      { section: "demandes", label: "Demandes de devis", icon: "clipboard-list" },
      { section: "messages", label: "Messages", icon: "mail" },
    ],
  },
  {
    group: "Site web",
    items: [
      { section: "contenu", label: "Contenu du site", icon: "panels-top-left" },
      { section: "galerie", label: "Galerie", icon: "image" },
      { section: "faq", label: "FAQ", icon: "circle-help" },
    ],
  },
  {
    group: "Configuration",
    items: [
      { section: "parametres", label: "Paramètres", icon: "settings" },
      { section: "compte", label: "Mon compte", icon: "user-round" },
    ],
  },
] as const;

const pages: Record<AdminSection, AdminPageDefinition> = {
  dashboard: {
    section: "dashboard",
    title: "Tableau de bord",
    description: "Gérez vos produits et leur disponibilité depuis votre espace de gestion.",
    icon: "layout-dashboard",
    emptyTitle: "Votre catalogue est prêt à être connecté.",
    emptyDescription: "Les données métier apparaîtront ici après la configuration de Supabase et du catalogue.",
  },
  produits: {
    section: "produits",
    title: "Produits",
    description: "Gérez le catalogue présenté sur le site public.",
    icon: "package",
    emptyTitle: "Aucun produit chargé.",
    emptyDescription: "Le catalogue et ses opérations seront activés après la connexion des repositories Supabase.",
  },
  categories: {
    section: "categories",
    title: "Catégories",
    description: "Organisez les produits par famille.",
    icon: "layers",
    emptyTitle: "Aucune catégorie chargée.",
    emptyDescription: "Les catégories seront proposées ici une fois la base configurée.",
  },
  medias: {
    section: "medias",
    title: "Médiathèque",
    description: "Centralisez les images de votre exploitation.",
    icon: "images",
    emptyTitle: "Aucun média chargé.",
    emptyDescription: "L’import et le stockage d’images seront activés avec Supabase Storage.",
  },
  demandes: {
    section: "demandes",
    title: "Demandes de devis",
    description: "Suivez les demandes commerciales et les besoins en gros.",
    icon: "clipboard-list",
    emptyTitle: "Aucune demande chargée.",
    emptyDescription: "Les demandes seront affichées après l’intégration des formulaires et du stockage serveur.",
  },
  messages: {
    section: "messages",
    title: "Messages",
    description: "Consultez les messages envoyés depuis le site public.",
    icon: "mail",
    emptyTitle: "Aucun message chargé.",
    emptyDescription: "La boîte de réception sera connectée lors de l’intégration du formulaire de contact.",
  },
  contenu: {
    section: "contenu",
    title: "Contenu du site",
    description: "Préparez les textes de la landing page pour leur gestion côté serveur.",
    icon: "panels-top-left",
    emptyTitle: "Le contenu n’est pas encore connecté.",
    emptyDescription: "Les sections du site seront modifiables après la mise en place du CMS.",
  },
  galerie: {
    section: "galerie",
    title: "Galerie",
    description: "Sélectionnez les photos à présenter sur le site.",
    icon: "image",
    emptyTitle: "Aucune image dans la galerie.",
    emptyDescription: "La galerie sera reliée à la médiathèque après l’activation du stockage des médias.",
  },
  faq: {
    section: "faq",
    title: "Questions fréquentes",
    description: "Gérez les réponses affichées sur le site public.",
    icon: "circle-help",
    emptyTitle: "Aucune question chargée.",
    emptyDescription: "Les questions fréquentes seront gérées depuis la base après la phase CMS.",
  },
  parametres: {
    section: "parametres",
    title: "Paramètres",
    description: "Configurez les informations publiques de votre exploitation.",
    icon: "settings",
    emptyTitle: "Les paramètres ne sont pas encore connectés.",
    emptyDescription: "Coordonnées et réseaux sociaux seront éditables après la mise en place des réglages serveur.",
  },
  compte: {
    section: "compte",
    title: "Mon compte",
    description: "Informations du profil administrateur.",
    icon: "user-round",
    emptyTitle: "",
    emptyDescription: "",
  },
};

export const adminService = {
  getNavigation() {
    return navigation;
  },

  getPage(section: AdminSection): AdminPageDefinition {
    return pages[section];
  },
};
