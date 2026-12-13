"use client";

import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useGLTF } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import { derivedVariants, type RoleId, type WatchConfig } from "@/data/catalog";
import { getWatchMaterial } from "@/lib/three/watchMaterials";

export const MODEL_URL = "/models/montre.glb";

interface Primitive {
  mesh: THREE.Mesh;
  role: RoleId | null;
  /** matière d'origine du fichier Blender pour cette primitive */
  base: string;
  /** pour un slot poli : rôle compagnon suivi en mode « polis assortis » */
  follow: RoleId | null;
  /** pièce de bracelet : brossage linéaire au lieu du brossage circulaire centré */
  linear: boolean;
}

interface WatchIndex {
  variants: Map<string, THREE.Object3D>; // nom de variante → empty
  slotOf: Map<string, string>; // nom de variante → slot
  primitives: Primitive[];
  hands: { obj: THREE.Object3D; base: THREE.Quaternion; kind: "h" | "m" | "s" }[];
  tourbillon: THREE.Object3D | null;
  caseCenter: THREE.Vector3;
}

function indexScene(scene: THREE.Object3D): WatchIndex {
  const idx: WatchIndex = {
    variants: new Map(),
    slotOf: new Map(),
    primitives: [],
    hands: [],
    tourbillon: null,
    caseCenter: new THREE.Vector3(),
  };
  scene.updateMatrixWorld(true);
  scene.traverse((o) => {
    const ud = o.userData as { slot?: string; variant?: string };
    if (ud.slot && ud.variant) {
      idx.variants.set(o.name, o);
      idx.slotOf.set(o.name, ud.slot);
    }
    const hand = /^Aiguille_(Sport|Squelette)_(Heures|Minutes|Secondes)$/.exec(o.name);
    if (hand) idx.hands.push({ obj: o, base: o.quaternion.clone(), kind: hand[2] === "Heures" ? "h" : hand[2] === "Minutes" ? "m" : "s" });
    if (o.name === "Squelette_Tourbillon") idx.tourbillon = o;
    if ((o as THREE.Mesh).isMesh) {
      const mesh = o as THREE.Mesh;
      const mat = mesh.material as THREE.Material;
      const role = (mat.userData?.role as RoleId | undefined) ?? null;
      const base = (mat.userData?.base_material as string | undefined) ?? mat.name;
      const follow = (mat.userData?.follow as RoleId | undefined) ?? null;
      mesh.castShadow = false;
      mesh.receiveShadow = false;
      let a: THREE.Object3D | null = mesh;
      let linear = false;
      while (a) {
        if (a.name === "Slot_Bracelet") linear = true;
        a = a.parent;
      }
      idx.primitives.push({ mesh, role, base, follow, linear });
    }
  });
  const carrure = scene.getObjectByName("Boitier_Carrure");
  if (carrure) new THREE.Box3().setFromObject(carrure).getCenter(idx.caseCenter);
  return idx;
}

/** Applique variantes + matières sans recharger ni cloner la géométrie. */
function applyConfig(idx: WatchIndex, config: WatchConfig, hideBracelet: boolean) {
  const variants = derivedVariants(config);
  if (hideBracelet) variants.Slot_Bracelet = "__aucun__";
  idx.variants.forEach((obj, name) => {
    const slot = idx.slotOf.get(name)!;
    if (slot in variants) obj.visible = variants[slot] === name;
  });
  for (const p of idx.primitives) {
    let chosen = (p.role && config.materials[p.role]) || p.base;
    if (p.role === "poli" && config.poliAssorti && p.follow) {
      chosen = config.materials[p.follow] ?? p.base; // la surface polie suit sa pièce
    }
    const brush = p.linear ? "linear" : "axial";
    const m = getWatchMaterial(chosen, brush) ?? getWatchMaterial(p.base, brush);
    if (m && p.mesh.material !== m) p.mesh.material = m;
  }
}

export function WatchModel({
  config,
  hideBracelet = false,
  onReady,
}: {
  config: WatchConfig;
  /** vue de dos : bracelet masqué pour lire le fond saphir et le mouvement */
  hideBracelet?: boolean;
  onReady?: (center: THREE.Vector3) => void;
}) {
  const { scene } = useGLTF(MODEL_URL); // décodeur meshopt activé par défaut dans drei
  const idx = useMemo(() => indexScene(scene), [scene]);
  const invalidate = useThree((s) => s.invalidate);
  const gl = useThree((s) => s.gl);
  const camera = useThree((s) => s.camera);
  const group = useRef<THREE.Group>(null);

  useLayoutEffect(() => {
    applyConfig(idx, config, hideBracelet);
    invalidate();
  }, [idx, config, hideBracelet, invalidate]);

  // Compilation asynchrone des shaders avant révélation : évite le premier rendu noir
  // et le gel du fil principal (KHR_parallel_shader_compile si disponible).
  useEffect(() => {
    let alive = true;
    gl.compileAsync(scene, camera)
      .catch(() => undefined)
      .then(() => {
        if (!alive) return;
        invalidate();
        requestAnimationFrame(() => alive && onReady?.(idx.caseCenter.clone()));
      });
    return () => {
      alive = false;
    };
  }, [gl, camera, scene, idx, onReady, invalidate]);

  // Heure réelle : aiguilles mises à jour une fois par seconde (rendu à la demande).
  useEffect(() => {
    const axis = new THREE.Vector3(0, 1, 0); // axe Z local Blender → Y local glTF
    const q = new THREE.Quaternion();
    const tick = () => {
      const d = new Date();
      const s = d.getSeconds();
      const m = d.getMinutes() + s / 60;
      const h = (d.getHours() % 12) + m / 60;
      for (const hd of idx.hands) {
        const turns = hd.kind === "h" ? h / 12 : hd.kind === "m" ? m / 60 : s / 60;
        q.setFromAxisAngle(axis, -turns * Math.PI * 2);
        hd.obj.quaternion.copy(hd.base).multiply(q);
      }
      invalidate();
    };
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [idx, invalidate]);

  // Tourbillon : 1 tour par minute (cadence du fichier Blender), seulement s'il est visible.
  useFrame((_, dt) => {
    if (idx.tourbillon && idx.tourbillon.parent?.visible) {
      idx.tourbillon.rotateY((-dt * Math.PI * 2) / 60);
    }
  });

  return (
    <group ref={group} rotation={[Math.PI / 2, 0, 0]}>
      <primitive object={scene} position={idx.caseCenter.clone().negate()} />
    </group>
  );
}

useGLTF.preload(MODEL_URL);
