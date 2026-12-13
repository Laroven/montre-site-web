---
name: cinematic-scrollytelling
description: Scrollytelling cinématographique GSAP 3.15 + ScrollTrigger + useGSAP piloté par le scroll et réversible, synchronisé avec une scène React Three Fiber en frameloop="demand" — apparition, orbite caméra, macro cadran, boîtier, vue éclatée, réassemblage, appel au configurateur ; reduced-motion par gsap.matchMedia, version mobile simplifiée, nettoyage. À utiliser pour concevoir ou coder une séquence au scroll, un hero révélé, une vue éclatée, une caméra animée, ou corriger un ScrollTrigger (saut, désynchronisation, doublon, CLS).
---

# Scrollytelling cinématographique

API GSAP : skills globaux `gsap-scrolltrigger`, `gsap-react`, `gsap-timeline`, `gsap-performance` (ne pas les recopier). Grammaire de mouvement : `motion-web-implementation`. Ici : l'architecture propre au projet.

État au 2026-12-13 : GSAP, ScrollTrigger et `@gsap/react` sont installés mais aucune timeline n'existe encore ; le canvas vit dans le configurateur (`WatchStage.tsx`). Le rig et `src/components/story/**` sont à créer ; réutiliser `useReducedMotion` (`src/lib/useReducedMotion.ts`) pour les décisions côté React.

## Architecture : un rig, deux propriétaires
```
DOM (sections de texte, sticky)  --ScrollTrigger-->  timeline GSAP  --tweene-->  storyRig (objet mutable)
                                                                         |
                                                  useFrame (R3F) lit storyRig --> caméra, pièces, révélation
```
- `src/lib/motion/story-rig.ts` (creative-motion-developer) : valeurs 0-1, aucune logique 3D.
- `src/components/three/**` (webgl-threejs-engineer) : traduit le rig en poses.
- Jamais de `setState` React par frame ; jamais de pin du `<canvas>` (risque de reparentage) : canvas en `position: sticky` (ou `fixed`) derrière les sections.

```ts
// src/lib/motion/story-rig.ts
export const storyRig = { reveal: 0, orbit: 0, macro: 0, caseFocus: 0, explode: 0, cta: 0 };
export type StoryRig = typeof storyRig;
export const CHAPTERS = ["apparition", "orbite", "macro-cadran", "boitier", "eclate", "reassemblage", "configurateur"] as const;
```

## Procédure
1. **Storyboard chiffré** avant le code : pour chaque chapitre, plan (liste de plans du directeur de création), valeurs cibles du rig, texte (court), durée relative.
2. **Structure DOM** : une `<section>` par chapitre avec titre réel (`h2`), lisible sans 3D ; conteneur racine `ref`.
3. **Timeline scrubée** dans `useGSAP` + `gsap.matchMedia()` :
```tsx
"use client";
import { useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { storyRig } from "@/lib/motion/story-rig";
gsap.registerPlugin(ScrollTrigger, useGSAP);

export function Story({ invalidate, children }: { invalidate: () => void; children: React.ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  useGSAP(() => {
    const mm = gsap.matchMedia();
    mm.add({
      full: "(prefers-reduced-motion: no-preference) and (min-width: 768px)",
      compact: "(prefers-reduced-motion: no-preference) and (max-width: 767px)",
      reduce: "(prefers-reduced-motion: reduce)",
    }, (ctx) => {
      const { reduce, compact } = ctx.conditions as Record<string, boolean>;
      if (reduce) {                                    // poses fixes, aucun mouvement lié au scroll
        gsap.utils.toArray<HTMLElement>("[data-chapter]").forEach((el, i) => {
          ScrollTrigger.create({ trigger: el, start: "top center", end: "bottom center",
            onToggle: (st) => { if (st.isActive) { Object.assign(storyRig, POSES[i]); invalidate(); } } });
        });
        return;
      }
      const tl = gsap.timeline({
        defaults: { ease: "none" },
        onUpdate: invalidate,                          // sur la TIMELINE : suit le lissage du scrub
        scrollTrigger: { trigger: root.current, start: "top top", end: "bottom bottom",
          scrub: compact ? true : 0.8, invalidateOnRefresh: true },
      });
      tl.to(storyRig, { reveal: 1, duration: 1 })
        .to(storyRig, { orbit: 1, duration: 2 })
        .to(storyRig, { macro: 1, duration: 1.5 })
        .to(storyRig, { macro: 0, caseFocus: 1, duration: 1.5 });
      if (!compact) tl.to(storyRig, { explode: 1, duration: 2 }).to(storyRig, { explode: 0, duration: 1.5 });
      tl.to(storyRig, { caseFocus: 0, cta: 1, duration: 1 });
    });
    return () => mm.revert();
  }, { scope: root });
  return <div ref={root}>{children}</div>;
}
```
   `POSES` : tableau de poses (une par chapitre) défini dans `story-rig.ts`. `invalidate` vient de la scène (`useThree((s) => s.invalidate)` exposé via un store ou un contexte).
4. **Lecture côté 3D** (webgl) : dans `useFrame`, interpoler caméra/pièces depuis le rig. Vue éclatée : position de repos mémorisée + direction et distance par pièce (`src/lib/three/explode-map.ts`), `p.position.copy(rest).addScaledVector(dir, storyRig.explode * dist)` — les pièces sont déjà séparées dans le modèle.
5. **Rafraîchissements** : `ScrollTrigger.refresh()` après chargement du modèle et `document.fonts.ready` ; hauteur des sections fixée en CSS (`svh`) pour éviter les recalculs et le CLS.
6. **Hero** : révélation courte au chargement (pas au scroll) ; LCP = titre ou poster, jamais le canvas ; la révélation ne masque pas le LCP au-delà de son apparition (opacité initiale du texte ≠ 0 si c'est l'élément LCP).
7. **Appel au configurateur** : lien réel (`<a href="/configurateur">`) visible même sans animation.
8. **Tests** : aller-retour, reduced-motion, mobile, redimensionnement, navigation aller-retour (skill `responsive-testing`).

## Version mobile simplifiée
- Moins de chapitres animés (pas d'éclaté animé : image ou pose fixe), `scrub: true` (sans inertie), DPR plafonné à 1,5 côté canvas, pas de mécanisme en continu.
- `touch-action: pan-y` sur le canvas ; aucun contrôle orbital dans le récit.
- Hauteurs en `svh` pour éviter les sauts de la barre d'adresse.

## Pièges
- `onUpdate` sur le ScrollTrigger au lieu de la timeline : la scène ne suit pas le lissage du scrub.
- Créer `gsap.matchMedia()` sans `mm.revert()` : triggers dupliqués après navigation (vérifier `ScrollTrigger.getAll().length`).
- Pin + éléments `position: sticky` imbriqués : sauts ; choisir l'un ou l'autre par section.
- Animer `top/left/width` : layout à chaque frame → seulement `transform`/`opacity`.
- Scroll « détourné » (snap agressif, vitesse modifiée) : nuit au contrôle ; snap éventuel doux et désactivé en reduced-motion.
- Contenu dépendant de l'animation : en reduced-motion ou sans WebGL, tout le texte et les liens doivent rester présents.

## Checklist
- [ ] Défilement bas puis haut : mêmes images aux mêmes positions (captures comparées)
- [ ] Reduced-motion émulé : aucune transformation liée au scroll, contenu complet
- [ ] Mobile 375 px : séquence simplifiée, aucun débordement horizontal
- [ ] CLS mesuré (PerformanceObserver `layout-shift`) proche de 0 sur tout le parcours
- [ ] Trace DevTools (headed) : pas de long task imputable aux callbacks d'animation
- [ ] `ScrollTrigger.getAll().length` stable après 3 navigations aller-retour

## Références
- https://gsap.com/docs/v3/Plugins/ScrollTrigger/ — https://gsap.com/docs/v3/GSAP/gsap.matchMedia() — https://gsap.com/resources/React/
- https://r3f.docs.pmnd.rs/advanced/scaling-performance — https://web.dev/articles/cls
- https://developer.mozilla.org/docs/Web/CSS/@media/prefers-reduced-motion
