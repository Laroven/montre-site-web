/**
 * Traduction de la bibliothèque Blender M_* (procédurale, non exportable en glTF)
 * en MeshPhysicalMaterial temps réel.
 *
 * - Un seul matériau par nom, mis en cache et partagé : changer une option ne crée
 *   rien de nouveau si la matière a déjà été affichée, et ne recharge jamais le modèle.
 * - Les finitions directionnelles (brossage circulaire, soleillé, azurage) utilisent une
 *   carte d'anisotropie radiale générée en code, appliquée sur la projection UV planaire
 *   centrée sur l'axe de la montre (créée par 04_PRODUIT_3D/scripts/prepare_web_export.py).
 */
import * as THREE from "three";
import { MATERIALS, type MaterialDef } from "@/data/catalog";

const cache = new Map<string, THREE.MeshPhysicalMaterial>();
let radialMap: THREE.DataTexture | null = null;
let circularMap: THREE.DataTexture | null = null;

/**
 * Carte d'anisotropie (RG = direction en espace tangent, B = intensité).
 * `mode` : "radial" (rayons du centre vers le bord) ou "circular" (cercles concentriques).
 */
function anisotropyMap(mode: "radial" | "circular"): THREE.DataTexture {
  const size = 256;
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = x / (size - 1) - 0.5;
      const v = y / (size - 1) - 0.5;
      const len = Math.hypot(u, v) || 1;
      let dx = u / len;
      let dy = v / len;
      if (mode === "circular") [dx, dy] = [-dy, dx];
      const i = (y * size + x) * 4;
      data[i] = Math.round((dx * 0.5 + 0.5) * 255);
      data[i + 1] = Math.round((dy * 0.5 + 0.5) * 255);
      data[i + 2] = 255;
      data[i + 3] = 255;
    }
  }
  const t = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  t.colorSpace = THREE.NoColorSpace;
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.needsUpdate = true;
  return t;
}

function getRadial() {
  return (radialMap ??= anisotropyMap("radial"));
}
function getCircular() {
  return (circularMap ??= anisotropyMap("circular"));
}

export type BrushMode = "axial" | "linear";

function build(name: string, d: MaterialDef, brush: BrushMode): THREE.MeshPhysicalMaterial {
  const color = new THREE.Color().setRGB(d.color[0], d.color[1], d.color[2], THREE.LinearSRGBColorSpace);
  const m = new THREE.MeshPhysicalMaterial({
    name,
    color,
    metalness: d.metallic,
    roughness: Math.max(0.04, d.roughness),
    envMapIntensity: 1,
  });
  if (d.coat > 0) {
    m.clearcoat = d.coat;
    m.clearcoatRoughness = 0.04;
  }
  switch (d.family) {
    case "polished":
      m.roughness = Math.max(0.05, d.roughness);
      break;
    case "brushed":
    case "metal":
    case "bronze":
      m.anisotropy = 0.55;
      if (brush === "linear") {
        m.anisotropyRotation = Math.PI / 2; // brossage dans la longueur des maillons
      } else {
        m.anisotropyMap = getCircular();
      }
      break;
    case "sunray":
      m.anisotropy = 0.75;
      m.anisotropyMap = getRadial();
      break;
    case "snailed": // azurage des compteurs et du rehaut
      m.anisotropy = 0.5;
      m.anisotropyMap = getCircular();
      break;
    case "cotes_geneve":
    case "perlage":
      m.anisotropy = 0.35;
      m.anisotropyMap = getRadial();
      break;
    case "ceramic":
      m.clearcoat = 1;
      m.clearcoatRoughness = 0.03;
      break;
    case "glass":
      m.color.setRGB(d.color[0], d.color[1], d.color[2], THREE.LinearSRGBColorSpace);
      m.metalness = 0;
      m.roughness = 0.02;
      m.ior = 1.77; // saphir
      m.transparent = true;
      m.opacity = name.includes("Fume") ? 0.42 : 0.14;
      m.depthWrite = false;
      m.envMapIntensity = 1.6;
      m.specularIntensity = 1;
      break;
    case "rubber":
      m.roughness = Math.max(0.55, d.roughness);
      m.sheen = 0.25;
      m.sheenRoughness = 0.8;
      m.sheenColor = color.clone().lerp(new THREE.Color(1, 1, 1), 0.25);
      break;
    case "fabric":
    case "carbon_weave":
    case "suede":
    case "thread":
      m.roughness = Math.max(0.7, d.roughness);
      m.sheen = 1;
      m.sheenRoughness = 0.55;
      m.sheenColor = color.clone().lerp(new THREE.Color(1, 1, 1), 0.35);
      break;
    case "leather":
      m.roughness = Math.max(0.45, d.roughness);
      m.sheen = 0.4;
      m.sheenRoughness = 0.5;
      m.sheenColor = color.clone().lerp(new THREE.Color(1, 1, 1), 0.2);
      break;
    case "nacre":
      m.iridescence = 1;
      m.iridescenceIOR = 1.6;
      m.iridescenceThicknessRange = [250, 700];
      break;
    case "aventurine":
      m.clearcoat = 1;
      m.metalness = 0.35;
      break;
    case "forged_carbon":
      m.clearcoat = 1;
      m.roughness = 0.35;
      break;
    case "lume":
      m.emissive = color.clone();
      m.emissiveIntensity = 0.12;
      break;
  }
  if (d.emission_strength > 0 && d.family !== "lume") {
    m.emissive = new THREE.Color().setRGB(d.emission_color[0], d.emission_color[1], d.emission_color[2], THREE.LinearSRGBColorSpace);
    m.emissiveIntensity = Math.min(d.emission_strength, 1) * 0.2;
  }
  return m;
}

/** Matériau partagé pour un nom de la bibliothèque Blender (M_*). */
export function getWatchMaterial(name: string, brush: BrushMode = "axial"): THREE.MeshPhysicalMaterial | null {
  const key = `${name}|${brush}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const def = MATERIALS[name];
  if (!def) return null;
  const m = build(name, def, brush);
  cache.set(key, m);
  return m;
}

export function disposeWatchMaterials() {
  cache.forEach((m) => m.dispose());
  cache.clear();
  radialMap?.dispose();
  circularMap?.dispose();
  radialMap = circularMap = null;
}
