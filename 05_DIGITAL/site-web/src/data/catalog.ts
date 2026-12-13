/**
 * Catalogue du configurateur — source unique des options.
 *
 * Origine des données : script `montre_configurateur.py` embarqué dans montre.blend
 * (GROUPS, STYLES, PRESETS) et export `04_PRODUIT_3D/web/structure.json`.
 * Toutes les options sont PROVISOIRES : elles ne valent pas validation de fabrication.
 * Aucun prix, délai ou garantie n'est inventé : `price` reste `null` (« sur demande »).
 */
import materialsJson from "./generated/materials.json";
import structureJson from "./generated/structure.json";

export type SlotId =
  | "Slot_Lunette"
  | "Slot_Cadran"
  | "Slot_Aiguilles"
  | "Slot_Bracelet"
  | "Slot_Options_Boitier";

export type RoleId =
  | "boitier" | "cornes" | "poli" | "lunette" | "verre" | "accent"
  | "cadran" | "rehaut" | "sous_cadran" | "impression" | "index"
  | "aiguilles" | "lume" | "bracelet" | "bracelet_metal" | "couture" | "doublure"
  | "ponts" | "rouages" | "platine" | "tourbillon" | "vis" | "gravure";

export type SectionId = "boitier" | "cadran" | "aiguilles" | "bracelet" | "mouvement";

export interface MaterialDef {
  family: string;
  color: number[];
  metallic: number;
  roughness: number;
  coat: number;
  anisotropy: number;
  transmission: number;
  ior: number;
  sheen: number;
  thin_film: number;
  emission_strength: number;
  emission_color: number[];
  alpha: number;
}

export const MATERIALS = materialsJson as unknown as Record<string, MaterialDef>;
export const STRUCTURE = structureJson as unknown as {
  root: string;
  slots: Record<string, { variants: string[]; default: string | null; fixed?: boolean }>;
  meshes: Record<string, { parent: string | null; materials: (string | null)[]; roles: Record<string, RoleId>; tris: number; default_visible: boolean }>;
  animated: string[];
};

// ------------------------------------------------------------------ libellés
const WORDS: Record<string, string> = {
  Petrole: "pétrole", Ceramique: "céramique", Brosse: "brossé", Poli: "poli", Bleuies: "bleuies",
  Rhodies: "rhodiés", Dores: "dorés", Noirs: "noirs", Meteorite: "météorite", Fume: "fumé",
  Bleute: "bleuté", Forge: "forgé", Vert: "vert", Bleu: "bleu", Noir: "noir", Blanc: "blanc",
  Gris: "gris", Rouge: "rouge", Jaune: "jaune", Orange: "orange", Rose: "rose", Or: "or",
  Violet: "violet", Kaki: "kaki", Marine: "marine", Bordeaux: "bordeaux", Marron: "marron",
  Cognac: "cognac", Beige: "beige", Olive: "olive", Turquoise: "turquoise", Glacier: "glacier",
  Saumon: "saumon", Chocolat: "chocolat", Ardoise: "ardoise", Nacre: "nacre", Aventurine: "aventurine",
  Mat: "mat", Vintage: "vintage", Ruthenium: "ruthénium",
};
const SPECIAL: Record<string, string> = {
  M_Vis_Bleuies: "Acier bleui",
  M_Mouvement: "Perlage rhodié",
  M_Luminova: "Luminova vert",
  M_Laque_Rouge: "Laque rouge",
  M_Doublure: "Doublure technique",
  M_PVD_Noir_Poli: "PVD noir poli",
  M_Gunmetal: "Gunmetal",
  M_Titane: "Titane",
  M_Bronze: "Bronze",
  M_Carbone_Forge: "Carbone forgé",
  M_Gravure: "Gravure ton métal",
};

export function materialLabel(name: string): string {
  if (SPECIAL[name]) return SPECIAL[name];
  const parts = name.replace(/^M_/, "").split("_");
  const head = parts.shift() ?? "";
  const first =
    { Ceramique: "Céramique", Cadran: "Soleillé", Sous: "Azuré", Accent: "Accent", Impression: "Impression",
      Lume: "Lume", Caoutchouc: "Caoutchouc", Tissu: "Tissu", Alcantara: "Alcantara", Cuir: "Cuir",
      Couture: "Fil", Ponts: "Ponts", Verre: "Saphir", Acier: "Acier", PVD: "PVD", Titane: "Titane", Or: "Or" }[head] ?? head;
  if (head === "Sous") parts.shift(); // "Sous_Cadran_Bleu" → "Azuré bleu"
  const rest = parts.map((p) => WORDS[p] ?? p.toLowerCase()).join(" ");
  if (head === "Verre" && parts[0] === "Saphir") return "Saphir clair";
  return rest ? `${first} ${rest}` : first;
}

/** Couleur d'aperçu sRGB (hex) à partir de la couleur linéaire Blender. */
export function swatchHex(name: string): string {
  const m = MATERIALS[name];
  if (!m) return "#777a7d";
  const toS = (c: number) => {
    const v = c <= 0.0031308 ? 12.92 * c : 1.055 * Math.pow(c, 1 / 2.4) - 0.055;
    return Math.round(Math.min(1, Math.max(0, v)) * 255).toString(16).padStart(2, "0");
  };
  return `#${m.color.slice(0, 3).map(toS).join("")}`;
}

// ------------------------------------------------------------------ formes
export interface ShapeGroup {
  slot: SlotId;
  label: string;
  section: SectionId;
  options: { variant: string; label: string }[];
}

export const SHAPES: ShapeGroup[] = [
  { slot: "Slot_Lunette", label: "Lunette", section: "boitier", options: [
    { variant: "Lunette_Facettee", label: "Facettée, 10 pans" },
    { variant: "Lunette_Graduee", label: "Graduée" },
    { variant: "Lunette_Lisse", label: "Lisse" },
  ] },
  { slot: "Slot_Cadran", label: "Cadran", section: "cadran", options: [
    { variant: "Cadran_Squelette", label: "Squelette tourbillon" },
    { variant: "Cadran_Chrono", label: "Chronographe" },
    { variant: "Cadran_Alveoles", label: "Alvéoles" },
  ] },
  { slot: "Slot_Aiguilles", label: "Aiguilles", section: "aiguilles", options: [
    { variant: "Aiguilles_Squelette", label: "Squelette" },
    { variant: "Aiguilles_Sport", label: "Sport" },
  ] },
];

// ------------------------------------------------------------------ bracelets
export type BraceletStyleId = "CAOUTCHOUC" | "CUIR" | "TISSU" | "METAL";
export interface BraceletStyle {
  id: BraceletStyleId;
  label: string;
  variant: string;
  role: RoleId;
  prefixes: string[] | null;
  defaultMaterial: string;
}
export const BRACELET_STYLES: BraceletStyle[] = [
  { id: "METAL", label: "Métal à chevrons", variant: "Bracelet_Metal_Chevrons", role: "bracelet_metal", prefixes: null, defaultMaterial: "M_PVD_Bleu" },
  { id: "CAOUTCHOUC", label: "Caoutchouc", variant: "Bracelet_Caoutchouc", role: "bracelet", prefixes: ["M_Caoutchouc_"], defaultMaterial: "M_Caoutchouc_Noir" },
  { id: "CUIR", label: "Cuir & alcantara", variant: "Bracelet_Textile", role: "bracelet", prefixes: ["M_Cuir_", "M_Alcantara_"], defaultMaterial: "M_Cuir_Marron" },
  { id: "TISSU", label: "Tissu technique", variant: "Bracelet_Textile", role: "bracelet", prefixes: ["M_Tissu_"], defaultMaterial: "M_Tissu_Kaki" },
];

// ------------------------------------------------------------------ matières par rôle
export interface MaterialGroup {
  role: RoleId;
  label: string;
  section: SectionId;
  options: string[];
  /** visible seulement si la condition est vraie */
  when?: (c: { variants: Record<string, string>; braceletStyle: BraceletStyleId }) => boolean;
}

const CAO = ["Noir", "Petrole", "Marine", "Vert", "Kaki", "Gris", "Blanc", "Rouge", "Bordeaux", "Orange", "Jaune"].map((c) => `M_Caoutchouc_${c}`);
const hasChrono = (c: { variants: Record<string, string> }) => c.variants.Slot_Cadran === "Cadran_Chrono";

const RAW_GROUPS: MaterialGroup[] = [
  { role: "boitier", label: "Boîtier", section: "boitier", options: ["M_Titane", "M_Titane_Bleu", "M_Acier_Brosse", "M_Acier_Poli", "M_Gunmetal", "M_PVD_Noir", "M_Ceramique_Noir_Mat", "M_Ceramique_Blanc", "M_Carbone_Forge", "M_Bronze", "M_Or_Rose", "M_Or_Jaune"] },
  { role: "cornes", label: "Cornes & protège-couronne", section: "boitier", options: ["M_Titane", "M_Titane_Bleu", "M_Acier_Brosse", "M_Acier_Poli", "M_Gunmetal", "M_PVD_Noir", "M_PVD_Bleu", "M_PVD_Vert", "M_PVD_Rouge", "M_PVD_Bronze", "M_Ceramique_Noir_Mat", "M_Ceramique_Blanc", "M_Ceramique_Bleu", "M_Carbone_Forge", "M_Bronze", "M_Or_Rose", "M_Or_Jaune"] },
  { role: "poli", label: "Finitions polies", section: "boitier", options: ["M_Acier_Poli", "M_Or_Rose", "M_Or_Jaune", "M_PVD_Noir_Poli", "M_Bronze"] },
  { role: "lunette", label: "Lunette", section: "boitier", options: ["M_Ceramique_Noir", "M_Ceramique_Noir_Mat", "M_Ceramique_Bleu", "M_Ceramique_Vert", "M_Ceramique_Rouge", "M_Ceramique_Gris", "M_Ceramique_Blanc", "M_Carbone_Forge", "M_Titane", "M_Bronze", "M_Or_Rose"] },
  { role: "verre", label: "Verre saphir", section: "boitier", options: ["M_Verre_Saphir", "M_Verre_Fume", "M_Verre_Bleute"] },
  { role: "accent", label: "Accent", section: "boitier", options: ["M_Accent_Orange", "M_Laque_Rouge", "M_Accent_Jaune", "M_Accent_Vert", "M_Accent_Bleu", "M_Accent_Rose", "M_Accent_Violet", "M_Accent_Blanc", "M_Accent_Or"] },
  { role: "cadran", label: "Fond de cadran", section: "cadran", options: ["Petrole", "Ardoise", "Noir", "Bleu", "Vert", "Olive", "Turquoise", "Glacier", "Blanc", "Saumon", "Orange", "Bordeaux", "Chocolat", "Aventurine", "Nacre", "Meteorite"].map((c) => `M_Cadran_${c}`) },
  { role: "rehaut", label: "Rehaut", section: "cadran", options: ["M_Sous_Cadran_Noir", "M_Sous_Cadran_Blanc", "M_Sous_Cadran_Gris", "M_Sous_Cadran_Bleu"] },
  { role: "sous_cadran", label: "Compteurs", section: "cadran", options: ["M_Sous_Cadran_Noir", "M_Sous_Cadran_Blanc", "M_Sous_Cadran_Gris", "M_Sous_Cadran_Bleu", "M_Cadran_Nacre", "M_Cadran_Meteorite"], when: hasChrono },
  { role: "impression", label: "Impressions", section: "cadran", options: ["M_Impression_Blanc", "M_Impression_Noir", "M_Impression_Orange", "M_Impression_Rouge", "M_Impression_Or"] },
  { role: "index", label: "Index appliqués", section: "cadran", options: ["M_Acier_Poli", "M_Or_Rose", "M_Or_Jaune", "M_PVD_Noir_Poli", "M_Vis_Bleuies"] },
  { role: "aiguilles", label: "Aiguilles", section: "aiguilles", options: ["M_Acier_Poli", "M_Or_Rose", "M_Or_Jaune", "M_PVD_Noir_Poli", "M_Vis_Bleuies"] },
  { role: "lume", label: "Matière luminescente", section: "aiguilles", options: ["M_Luminova", "M_Lume_Bleu", "M_Lume_Blanc", "M_Lume_Vintage", "M_Lume_Orange"] },
  { role: "bracelet", label: "Matière du bracelet", section: "bracelet", options: [...CAO, "M_Tissu_Carbone", "M_Tissu_Kaki", "M_Tissu_Marine", "M_Tissu_Gris", "M_Tissu_Rouge", "M_Alcantara_Gris", "M_Alcantara_Bleu", "M_Cuir_Noir", "M_Cuir_Marron", "M_Cuir_Cognac"], when: (c) => c.braceletStyle !== "METAL" },
  { role: "bracelet_metal", label: "Finition des maillons", section: "bracelet", options: ["M_Titane", "M_Acier_Brosse", "M_Acier_Poli", "M_Gunmetal", "M_PVD_Noir", "M_Titane_Bleu", "M_PVD_Bleu", "M_PVD_Vert", "M_PVD_Rouge", "M_PVD_Bronze", "M_Bronze", "M_Or_Rose", "M_Or_Jaune", "M_Carbone_Forge", "M_Ceramique_Noir_Mat", "M_Ceramique_Blanc"], when: (c) => c.braceletStyle === "METAL" },
  { role: "couture", label: "Coutures", section: "bracelet", options: ["Orange", "Blanc", "Beige", "Noir", "Rouge", "Jaune", "Bleu"].map((c) => `M_Couture_${c}`), when: (c) => c.braceletStyle === "CUIR" || c.braceletStyle === "TISSU" },
  { role: "doublure", label: "Doublure", section: "bracelet", options: ["M_Doublure", "M_Caoutchouc_Noir", "M_Cuir_Noir", "M_Cuir_Cognac", "M_Alcantara_Gris"], when: (c) => c.braceletStyle !== "METAL" },
  { role: "ponts", label: "Ponts & masse", section: "mouvement", options: ["M_Ponts_Ruthenium", "M_Ponts_Rhodies", "M_Ponts_Dores", "M_Ponts_Noirs"] },
  { role: "rouages", label: "Rouages", section: "mouvement", options: ["M_Or_Rose", "M_Or_Jaune", "M_Acier_Poli", "M_PVD_Noir_Poli", "M_Vis_Bleuies"] },
  { role: "platine", label: "Platine", section: "mouvement", options: ["M_Mouvement", "M_Ponts_Rhodies", "M_Ponts_Dores", "M_Ponts_Noirs"] },
  { role: "tourbillon", label: "Cage du tourbillon", section: "mouvement", options: ["M_Acier_Poli", "M_Titane", "M_Or_Rose", "M_Or_Jaune", "M_PVD_Noir_Poli", "M_Titane_Bleu", "M_Ponts_Ruthenium"], when: (c) => c.variants.Slot_Cadran === "Cadran_Squelette" },
  { role: "vis", label: "Vis", section: "mouvement", options: ["M_Vis_Bleuies", "M_Acier_Poli", "M_Or_Rose", "M_Or_Jaune", "M_PVD_Noir_Poli"] },
];

/** Options filtrées sur les matériaux réellement présents dans l'export Blender. */
export const MATERIAL_GROUPS: MaterialGroup[] = RAW_GROUPS.map((g) => ({
  ...g,
  options: g.options.filter((o) => o in MATERIALS),
}));

export const SECTIONS: { id: SectionId; label: string }[] = [
  { id: "boitier", label: "Boîtier" },
  { id: "cadran", label: "Cadran" },
  { id: "aiguilles", label: "Aiguilles" },
  { id: "bracelet", label: "Bracelet" },
  { id: "mouvement", label: "Mouvement" },
];

// ------------------------------------------------------------------ règles
/**
 * Variantes effectivement affichées :
 * - le bracelet découle du style choisi ;
 * - règle du fichier Blender : cadran chronographe ⇒ poussoirs de chronographe.
 */
export function derivedVariants(c: { variants: Record<string, string>; braceletStyle: BraceletStyleId }): Record<string, string> {
  const style = BRACELET_STYLES.find((b) => b.id === c.braceletStyle) ?? BRACELET_STYLES[0];
  return {
    ...c.variants,
    Slot_Bracelet: style.variant,
    Slot_Options_Boitier: c.variants.Slot_Cadran === "Cadran_Chrono" ? "Option_Poussoirs_Chrono" : "Option_Sans_Poussoirs",
  };
}

// ------------------------------------------------------------------ configuration
export interface WatchConfig {
  variants: Record<string, string>;
  braceletStyle: BraceletStyleId;
  /** Matière choisie par rôle. Rôle absent = matière d'origine du fichier Blender. */
  materials: Partial<Record<RoleId, string>>;
  /** « Polis assortis » (règle du fichier Blender) : les surfaces polies suivent la matière de leur pièce. */
  poliAssorti: boolean;
  presetId: string | null;
}

export const DEFAULT_CONFIG: WatchConfig = {
  variants: {
    ...Object.fromEntries(SHAPES.map((s) => [s.slot, STRUCTURE.slots[s.slot]?.default ?? s.options[0].variant])),
    Slot_Bracelet: STRUCTURE.slots.Slot_Bracelet?.default ?? "Bracelet_Metal_Chevrons",
  },
  braceletStyle: "METAL",
  materials: {},
  poliAssorti: true,
  presetId: null,
};

// ------------------------------------------------------------------ préréglages (montre_configurateur.py)
type PresetMats = Partial<Record<RoleId, string>> & { style: BraceletStyleId };
const P = (label: string, m: PresetMats) => ({ label, ...m });
export const PRESETS: Record<string, ReturnType<typeof P>> = {
  PETROLE: P("Pétrole", { style: "CAOUTCHOUC", bracelet_metal: "M_Titane", boitier: "M_Titane", cornes: "M_Titane", poli: "M_Acier_Poli", lunette: "M_Ceramique_Noir", verre: "M_Verre_Saphir", accent: "M_Accent_Orange", cadran: "M_Cadran_Petrole", rehaut: "M_Sous_Cadran_Noir", sous_cadran: "M_Sous_Cadran_Noir", impression: "M_Impression_Blanc", index: "M_Acier_Poli", aiguilles: "M_Acier_Poli", lume: "M_Luminova", bracelet: "M_Caoutchouc_Petrole", couture: "M_Couture_Orange", doublure: "M_Doublure", ponts: "M_Ponts_Ruthenium", rouages: "M_Or_Rose", platine: "M_Mouvement", gravure: "M_Gravure" }),
  NUIT: P("Nuit totale", { style: "CAOUTCHOUC", bracelet_metal: "M_PVD_Noir", boitier: "M_PVD_Noir", cornes: "M_PVD_Noir", poli: "M_PVD_Noir_Poli", lunette: "M_Ceramique_Noir_Mat", verre: "M_Verre_Fume", accent: "M_Laque_Rouge", cadran: "M_Cadran_Noir", rehaut: "M_Sous_Cadran_Noir", sous_cadran: "M_Sous_Cadran_Noir", impression: "M_Impression_Blanc", index: "M_PVD_Noir_Poli", aiguilles: "M_PVD_Noir_Poli", lume: "M_Lume_Blanc", bracelet: "M_Caoutchouc_Noir", couture: "M_Couture_Rouge", doublure: "M_Caoutchouc_Noir", ponts: "M_Ponts_Noirs", rouages: "M_PVD_Noir_Poli", platine: "M_Ponts_Noirs", gravure: "M_Gravure" }),
  GLACIER: P("Glacier", { style: "METAL", bracelet_metal: "M_Acier_Brosse", boitier: "M_Acier_Brosse", cornes: "M_Acier_Brosse", poli: "M_Acier_Poli", lunette: "M_Ceramique_Blanc", verre: "M_Verre_Bleute", accent: "M_Accent_Bleu", cadran: "M_Cadran_Glacier", rehaut: "M_Sous_Cadran_Blanc", sous_cadran: "M_Sous_Cadran_Blanc", impression: "M_Impression_Noir", index: "M_Acier_Poli", aiguilles: "M_Acier_Poli", lume: "M_Lume_Bleu", bracelet: "M_Caoutchouc_Blanc", couture: "M_Couture_Bleu", doublure: "M_Doublure", ponts: "M_Ponts_Rhodies", rouages: "M_Acier_Poli", platine: "M_Ponts_Rhodies", gravure: "M_Impression_Noir" }),
  BRONZE: P("Bronze explorateur", { style: "TISSU", bracelet_metal: "M_Bronze", boitier: "M_Bronze", cornes: "M_Bronze", poli: "M_Bronze", lunette: "M_Bronze", verre: "M_Verre_Saphir", accent: "M_Accent_Or", cadran: "M_Cadran_Olive", rehaut: "M_Sous_Cadran_Noir", sous_cadran: "M_Sous_Cadran_Noir", impression: "M_Impression_Or", index: "M_Or_Jaune", aiguilles: "M_Or_Jaune", lume: "M_Lume_Vintage", bracelet: "M_Tissu_Kaki", couture: "M_Couture_Beige", doublure: "M_Cuir_Cognac", ponts: "M_Ponts_Dores", rouages: "M_Or_Jaune", platine: "M_Ponts_Dores", gravure: "M_Gravure" }),
  RACING: P("Racing carbone", { style: "TISSU", bracelet_metal: "M_Carbone_Forge", boitier: "M_Carbone_Forge", cornes: "M_Carbone_Forge", poli: "M_Acier_Poli", lunette: "M_Ceramique_Noir", verre: "M_Verre_Saphir", accent: "M_Accent_Orange", cadran: "M_Cadran_Ardoise", rehaut: "M_Sous_Cadran_Noir", sous_cadran: "M_Sous_Cadran_Noir", impression: "M_Impression_Orange", index: "M_Acier_Poli", aiguilles: "M_Acier_Poli", lume: "M_Lume_Orange", bracelet: "M_Tissu_Carbone", couture: "M_Couture_Orange", doublure: "M_Caoutchouc_Noir", ponts: "M_Ponts_Noirs", rouages: "M_Acier_Poli", platine: "M_Ponts_Noirs", gravure: "M_Accent_Orange" }),
  PRESTIGE: P("Prestige or rose", { style: "METAL", bracelet_metal: "M_Or_Rose", boitier: "M_Or_Rose", cornes: "M_Or_Rose", poli: "M_Or_Rose", lunette: "M_Ceramique_Noir", verre: "M_Verre_Saphir", accent: "M_Accent_Or", cadran: "M_Cadran_Chocolat", rehaut: "M_Sous_Cadran_Noir", sous_cadran: "M_Sous_Cadran_Noir", impression: "M_Impression_Or", index: "M_Or_Rose", aiguilles: "M_Or_Rose", lume: "M_Lume_Vintage", bracelet: "M_Cuir_Marron", couture: "M_Couture_Beige", doublure: "M_Cuir_Cognac", ponts: "M_Ponts_Dores", rouages: "M_Or_Rose", platine: "M_Ponts_Dores", gravure: "M_Impression_Or" }),
  AVENTURINE: P("Aventurine", { style: "CAOUTCHOUC", bracelet_metal: "M_Titane_Bleu", boitier: "M_Titane_Bleu", cornes: "M_Titane_Bleu", poli: "M_Acier_Poli", lunette: "M_Ceramique_Bleu", verre: "M_Verre_Bleute", accent: "M_Accent_Blanc", cadran: "M_Cadran_Aventurine", rehaut: "M_Sous_Cadran_Bleu", sous_cadran: "M_Sous_Cadran_Bleu", impression: "M_Impression_Blanc", index: "M_Acier_Poli", aiguilles: "M_Acier_Poli", lume: "M_Lume_Bleu", bracelet: "M_Caoutchouc_Marine", couture: "M_Couture_Blanc", doublure: "M_Doublure", ponts: "M_Ponts_Rhodies", rouages: "M_Vis_Bleuies", platine: "M_Ponts_Rhodies", gravure: "M_Impression_Blanc" }),
  METEORITE: P("Météorite", { style: "CUIR", bracelet_metal: "M_Gunmetal", boitier: "M_Gunmetal", cornes: "M_Gunmetal", poli: "M_Acier_Poli", lunette: "M_Ceramique_Gris", verre: "M_Verre_Fume", accent: "M_Accent_Jaune", cadran: "M_Cadran_Meteorite", rehaut: "M_Sous_Cadran_Gris", sous_cadran: "M_Sous_Cadran_Gris", impression: "M_Impression_Blanc", index: "M_Acier_Poli", aiguilles: "M_Acier_Poli", lume: "M_Lume_Blanc", bracelet: "M_Alcantara_Gris", couture: "M_Couture_Jaune", doublure: "M_Caoutchouc_Noir", ponts: "M_Ponts_Ruthenium", rouages: "M_Acier_Poli", platine: "M_Mouvement", gravure: "M_Gravure" }),
};

export function applyPreset(base: WatchConfig, id: string): WatchConfig {
  const p = PRESETS[id];
  if (!p) return base;
  const { style, ...rest } = p;
  const mats: Partial<Record<RoleId, string>> = { ...rest };
  delete (mats as Record<string, unknown>).label;
  const st = BRACELET_STYLES.find((s) => s.id === style)!;
  return {
    variants: { ...base.variants, Slot_Bracelet: st.variant },
    braceletStyle: style,
    materials: mats,
    poliAssorti: base.poliAssorti,
    presetId: id,
  };
}

/** Prix : non communiqué tant que l'équipe ne l'a pas fourni. */
export const PRICE: number | null = null;
