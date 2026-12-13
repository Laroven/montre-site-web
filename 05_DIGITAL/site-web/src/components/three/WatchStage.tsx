"use client";

import { Suspense, useCallback, useEffect, useRef } from "react";
import { useReducedMotion } from "@/lib/useReducedMotion";
import * as THREE from "three";
import { Canvas, useThree } from "@react-three/fiber";
import { CameraControls, Environment, Lightformer, AdaptiveDpr } from "@react-three/drei";
import { WatchModel } from "./WatchModel";
import { palette } from "@/config/brand";
import type { WatchConfig } from "@/data/catalog";
import type { CameraView } from "@/store/configurator";

/**
 * Studio horloger temps réel, construit sans HDRI externe :
 * des Lightformers reproduisent le studio du fichier Blender (softbox clé, strips latéraux,
 * contre-jour, carte de reflet plafond) pour dessiner des reflets nets sur les métaux polis.
 */
function Studio() {
  return (
    <Environment resolution={512} frames={1}>
      <color attach="background" args={["#050505"]} />
      {/* Softbox clé au-dessus, légèrement en avant */}
      <Lightformer form="rect" intensity={2.4} color="#fffaf2" position={[0, 0.6, 0.35]} rotation={[-Math.PI / 2.6, 0, 0]} scale={[0.9, 0.5, 1]} />
      {/* Strips verticaux : liserés lumineux sur les arêtes */}
      <Lightformer form="rect" intensity={3} color="#ffffff" position={[-0.55, 0.05, 0.15]} rotation={[0, Math.PI / 2.4, 0]} scale={[0.08, 1.2, 1]} />
      <Lightformer form="rect" intensity={2.2} color="#eef3ff" position={[0.55, 0.05, 0.1]} rotation={[0, -Math.PI / 2.4, 0]} scale={[0.08, 1.2, 1]} />
      {/* Contre-jour */}
      <Lightformer form="rect" intensity={1.2} color="#ffffff" position={[0, 0.2, -0.7]} rotation={[0, Math.PI, 0]} scale={[1.4, 0.25, 1]} />
      {/* Débouchage doux face caméra */}
      <Lightformer form="ring" intensity={0.35} color="#ffffff" position={[0, 0, 0.9]} scale={0.6} />
    </Environment>
  );
}

const VIEWS: Record<CameraView, { pos: [number, number, number]; target: [number, number, number] }> = {
  "trois-quarts": { pos: [0.13, 0.085, 0.2], target: [0, -0.006, -0.012] },
  face: { pos: [0, 0, 0.26], target: [0, -0.004, -0.012] },
  profil: { pos: [0.25, 0.02, -0.012], target: [0, -0.004, -0.012] },
  dos: { pos: [-0.03, 0.03, -0.25], target: [0, -0.004, -0.012] },
  macro: { pos: [0.02, 0.018, 0.085], target: [0, 0.002, 0] },
};

function Rig({ view, nonce, reducedMotion }: { view: CameraView; nonce: number; reducedMotion: boolean }) {
  const ref = useRef<CameraControls>(null);
  useEffect(() => {
    const v = VIEWS[view];
    ref.current?.setLookAt(...v.pos, ...v.target, !reducedMotion);
  }, [view, nonce, reducedMotion]);
  return (
    <CameraControls
      ref={ref}
      makeDefault
      minDistance={0.06}
      maxDistance={0.4}
      smoothTime={0.45}
      draggingSmoothTime={0.12}
      truckSpeed={0}
      dollyToCursor
    />
  );
}

function ExposeCanvas({ onCanvas }: { onCanvas?: (c: HTMLCanvasElement, render: () => void) => void }) {
  const { gl, scene, camera } = useThree();
  useEffect(() => {
    onCanvas?.(gl.domElement, () => gl.render(scene, camera));
    if (process.env.NODE_ENV !== "production") {
      // accès de diagnostic pour les tests Playwright (jamais exposé en production)
      (window as unknown as { __stage?: unknown }).__stage = { gl, scene, camera, THREE };
    }
  }, [gl, scene, camera, onCanvas]);
  return null;
}

export interface WatchStageProps {
  config: WatchConfig;
  view: CameraView;
  viewNonce: number;
  onCanvas?: (c: HTMLCanvasElement, render: () => void) => void;
  onLoaded?: () => void;
}

export default function WatchStage({ config, view, viewNonce, onCanvas, onLoaded }: WatchStageProps) {
  const reducedMotion = useReducedMotion();

  // Rendu continu seulement quand quelque chose bouge en permanence (tourbillon visible).
  const animated = config.variants.Slot_Cadran === "Cadran_Squelette" && !reducedMotion;
  const handleReady = useCallback(() => onLoaded?.(), [onLoaded]);

  return (
    <Canvas
      frameloop={animated ? "always" : "demand"}
      dpr={[1, 2]}
      camera={{ fov: 22, near: 0.005, far: 5, position: VIEWS["trois-quarts"].pos }}
      gl={{ antialias: true, preserveDrawingBuffer: true, powerPreference: "high-performance" }}
      onCreated={({ gl }) => {
        gl.toneMapping = THREE.AgXToneMapping; // même opérateur que le rendu Blender (AgX)
        gl.toneMappingExposure = 1.05;
        gl.outputColorSpace = THREE.SRGBColorSpace;
      }}
      aria-label="Vue 3D interactive de la montre"
    >
      <color attach="background" args={[palette.noir]} />
      <Suspense fallback={null}>
        <Studio />
        <WatchModel config={config} hideBracelet={view === "dos"} onReady={handleReady} />
      </Suspense>
      <Rig view={view} nonce={viewNonce} reducedMotion={reducedMotion} />
      <AdaptiveDpr pixelated={false} />
      <ExposeCanvas onCanvas={onCanvas} />
    </Canvas>
  );
}
