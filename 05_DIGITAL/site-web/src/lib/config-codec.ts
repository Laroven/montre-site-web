/**
 * Encodage versionné d'une configuration en chaîne base64url (partage par URL, panier, futur back-office).
 * Toute valeur inconnue du catalogue est ignorée au décodage : un lien ancien ou modifié
 * ne peut pas produire une configuration invalide.
 */
import {
  BRACELET_STYLES,
  DEFAULT_CONFIG,
  MATERIAL_GROUPS,
  SHAPES,
  type BraceletStyleId,
  type RoleId,
  type WatchConfig,
} from "@/data/catalog";

const VERSION = 1;

interface Encoded {
  v: number;
  s: Record<string, string>;
  b: BraceletStyleId;
  m: Partial<Record<RoleId, string>>;
  a: boolean;
  p: string | null;
}

function toB64Url(s: string): string {
  const bytes = new TextEncoder().encode(s);
  let bin = "";
  bytes.forEach((b) => (bin += String.fromCharCode(b)));
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromB64Url(s: string): string {
  const b64 = s.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((s.length + 3) % 4);
  const bin = atob(b64);
  return new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)));
}

export function encodeConfig(c: WatchConfig): string {
  const e: Encoded = { v: VERSION, s: c.variants, b: c.braceletStyle, m: c.materials, a: c.poliAssorti, p: c.presetId };
  return toB64Url(JSON.stringify(e));
}

export function sanitizeConfig(raw: Partial<WatchConfig>): WatchConfig {
  const variants = { ...DEFAULT_CONFIG.variants };
  for (const g of SHAPES) {
    const v = raw.variants?.[g.slot];
    if (v && g.options.some((o) => o.variant === v)) variants[g.slot] = v;
  }
  const style = BRACELET_STYLES.find((s) => s.id === raw.braceletStyle) ?? BRACELET_STYLES[0];
  variants.Slot_Bracelet = style.variant;
  const materials: Partial<Record<RoleId, string>> = {};
  for (const g of MATERIAL_GROUPS) {
    const m = raw.materials?.[g.role];
    if (m && g.options.includes(m)) materials[g.role] = m;
  }
  return {
    variants,
    braceletStyle: style.id,
    materials,
    poliAssorti: raw.poliAssorti ?? DEFAULT_CONFIG.poliAssorti,
    presetId: raw.presetId ?? null,
  };
}

export function decodeConfig(s: string): WatchConfig | null {
  try {
    const e = JSON.parse(fromB64Url(s)) as Encoded;
    if (e.v !== VERSION) return null;
    return sanitizeConfig({ variants: e.s, braceletStyle: e.b, materials: e.m, poliAssorti: e.a, presetId: e.p });
  } catch {
    return null;
  }
}
