#!/usr/bin/env node
// Vérifie qu'une optimisation glTF n'a pas cassé la structure exploitée par le configurateur.
// Aucune dépendance : lit seulement le bloc JSON des fichiers .glb (les buffers compressés
// meshopt ne sont pas décodés, les noms et extras restent lisibles).
//
// Usage (depuis 05_DIGITAL/site-web/) :
//   node ../../.claude/skills/3d-web-optimization/check-glb-structure.mjs \
//        ../../04_PRODUIT_3D/web/montre_raw.glb public/models/montre.glb
// Code de sortie 1 si un nœud, une variante (extras slot/variant) ou un matériau a disparu.
import { readFileSync, statSync } from "node:fs";

function readGlbJson(path) {
  const buf = readFileSync(path);
  if (buf.readUInt32LE(0) !== 0x46546c67) throw new Error(`${path} : pas un fichier GLB`);
  const len = buf.readUInt32LE(12);
  if (buf.readUInt32LE(16) !== 0x4e4f534a) throw new Error(`${path} : premier bloc non JSON`);
  return JSON.parse(buf.subarray(20, 20 + len).toString("utf8"));
}

function summary(path) {
  const g = readGlbJson(path);
  const nodes = g.nodes ?? [];
  const materials = g.materials ?? [];
  return {
    path,
    octets: statSync(path).size,
    nodes: new Set(nodes.map((n) => n.name)),
    variants: new Set(nodes.filter((n) => n.extras?.slot && n.extras?.variant).map((n) => `${n.extras.slot}/${n.extras.variant}`)),
    materials: new Set(materials.map((m) => m.name)),
    roles: new Set(materials.map((m) => m.extras?.role).filter(Boolean)),
    primitives: (g.meshes ?? []).reduce((n, m) => n + m.primitives.length, 0),
    textures: (g.textures ?? []).length,
    extensions: g.extensionsUsed ?? [],
  };
}

const [a, b] = process.argv.slice(2);
if (!a) {
  console.error("Usage : node check-glb-structure.mjs reference.glb [optimise.glb]");
  process.exit(2);
}
const ref = summary(a);
const show = (s) =>
  console.log(`${s.path}\n  ${s.octets} octets · ${s.nodes.size} nœuds · ${s.variants.size} variantes · ` +
    `${s.materials.size} matériaux · ${s.roles.size} rôles · ${s.primitives} primitives · ${s.textures} textures\n` +
    `  extensions : ${s.extensions.join(", ") || "aucune"}`);
show(ref);
if (!b) process.exit(0);
const opt = summary(b);
show(opt);
let lost = 0;
for (const key of ["nodes", "variants", "materials", "roles"]) {
  const missing = [...ref[key]].filter((x) => !opt[key].has(x));
  if (missing.length) {
    lost += missing.length;
    console.error(`PERDU (${key}) : ${missing.join(", ")}`);
  }
}
console.log(lost ? `ÉCHEC : ${lost} élément(s) perdu(s)` : "OK : structure conservée");
process.exit(lost ? 1 : 0);
