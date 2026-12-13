"use client";

import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import {
  BRACELET_STYLES,
  DEFAULT_CONFIG,
  applyPreset,
  type BraceletStyleId,
  type RoleId,
  type SectionId,
  type WatchConfig,
} from "@/data/catalog";
import { sanitizeConfig } from "@/lib/config-codec";

export type CameraView = "trois-quarts" | "face" | "profil" | "dos" | "macro";

interface ConfiguratorState {
  config: WatchConfig;
  section: SectionId;
  view: CameraView;
  /** incrémenté pour redemander le même cadrage */
  viewNonce: number;
  setVariant: (slot: string, variant: string) => void;
  setMaterial: (role: RoleId, material: string) => void;
  setBraceletStyle: (id: BraceletStyleId) => void;
  setPreset: (id: string) => void;
  setPoliAssorti: (on: boolean) => void;
  setSection: (s: SectionId) => void;
  setView: (v: CameraView) => void;
  load: (c: WatchConfig) => void;
  reset: () => void;
}

export const useConfigurator = create<ConfiguratorState>()(
  persist(
    (set) => ({
      config: DEFAULT_CONFIG,
      section: "boitier",
      view: "trois-quarts",
      viewNonce: 0,
      setVariant: (slot, variant) =>
        set((s) => ({ config: { ...s.config, variants: { ...s.config.variants, [slot]: variant }, presetId: null } })),
      setMaterial: (role, material) =>
        set((s) => ({ config: { ...s.config, materials: { ...s.config.materials, [role]: material }, presetId: null } })),
      setBraceletStyle: (id) =>
        set((s) => {
          const st = BRACELET_STYLES.find((b) => b.id === id)!;
          const keep = s.config.materials[st.role];
          const compatible = keep && (!st.prefixes || st.prefixes.some((p) => keep.startsWith(p)));
          return {
            config: {
              ...s.config,
              braceletStyle: id,
              variants: { ...s.config.variants, Slot_Bracelet: st.variant },
              materials: { ...s.config.materials, [st.role]: compatible ? keep : st.defaultMaterial },
              presetId: null,
            },
          };
        }),
      setPreset: (id) => set((s) => ({ config: applyPreset(s.config, id) })),
      setPoliAssorti: (on) => set((s) => ({ config: { ...s.config, poliAssorti: on, presetId: null } })),
      setSection: (section) => set({ section }),
      setView: (view) => set((s) => ({ view, viewNonce: s.viewNonce + 1 })),
      load: (c) => set({ config: sanitizeConfig(c) }),
      reset: () => set({ config: DEFAULT_CONFIG }),
    }),
    {
      name: "montre-configuration-v1",
      storage: createJSONStorage(() => window.localStorage),
      partialize: (s) => ({ config: s.config }),
      merge: (persisted, current) => {
        const p = persisted as Partial<ConfiguratorState> | undefined;
        return { ...current, config: p?.config ? sanitizeConfig(p.config) : current.config };
      },
    },
  ),
);
