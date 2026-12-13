/**
 * Variables de marque — PROVISOIRES.
 * Le nom, le logo et la signature ne sont pas encore définis : tout est centralisé ici
 * pour être remplacé en une seule fois. Ne pas écrire le nom de marque en dur ailleurs.
 */
export const brand = {
  /** Nom affiché tant que la marque n'est pas choisie. */
  name: "Atelier — nom à définir",
  /** Monogramme court utilisé dans la navigation à la place du futur logo. */
  monogram: "◯",
  /** Chemin du futur logo (SVG recommandé). `null` = emplacement réservé affiché. */
  logoSrc: null as string | null,
  /** Nom provisoire du modèle de montre. */
  modelName: "Modèle 01",
  /** Langue par défaut du site. */
  locale: "fr-FR",
  /** Mentions légales provisoires. */
  legal: {
    prototypeNotice:
      "Prototype — options de personnalisation provisoires, non validées pour la fabrication.",
  },
} as const;

/**
 * Palette provisoire (miroir des variables CSS de src/styles/tokens.css).
 * À modifier dans tokens.css en priorité ; ces valeurs servent au code 3D (fond WebGL).
 */
export const palette = {
  noir: "#090909",
  graphite: "#1C1C1C",
  acier: "#777A7D",
  argent: "#D4D4D4",
  ivoire: "#F5F4F0",
} as const;
