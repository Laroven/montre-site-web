---
name: watch-configurator
description: Configurateur de montre 3D temps réel du projet — modèle de données en place (WatchConfig, catalog.ts, structure.json/materials.json générés), règle Cadran_Chrono ⇒ Option_Poussoirs_Chrono (derivedVariants), styles de bracelet, polis assortis, préréglages, store Zustand useConfigurator persistant, partage par URL base64url versionnée (config-codec.ts), capture, et procédures pour ajouter gravure 26 caractères, récapitulatif et panier de démonstration. À utiliser pour toute fonctionnalité de configuration, de sauvegarde/partage, de règle d'options, de migration de format, ou pour relier l'UI du configurateur à la scène 3D.
---

# Configurateur de montre

Principe : **les données décident, la 3D obéit**. Le catalogue décrit les options, le store tient la configuration, `WatchModel` l'applique (visibilité + matières par rôle) sans recharger. Rendu : `threejs-product-viewer`. Parcours commercial : `luxury-ecommerce`. Chemins relatifs à `05_DIGITAL/site-web/`.

## Modèle en place (lu le 2026-12-13)
```ts
// src/data/catalog.ts
export interface WatchConfig {
  variants: Record<string, string>;             // slot -> variante (noms de nœuds GLB)
  braceletStyle: BraceletStyleId;               // "CAOUTCHOUC" | "CUIR" | "TISSU" | "METAL"
  materials: Partial<Record<RoleId, string>>;   // rôle -> M_* ; absent = matière d'origine Blender
  poliAssorti: boolean;                         // les surfaces polies suivent la matière de leur pièce
  presetId: string | null;                      // préréglage repris de montre_configurateur.py
}
```
- Options : `SHAPES` (variantes de forme par slot), `MATERIAL_GROUPS` (M_* autorisés par rôle), `BRACELET_STYLES`, `PRESETS`, `SECTIONS`.
- Règle : `derivedVariants(c)` impose `Slot_Options_Boitier = Option_Poussoirs_Chrono` si `Slot_Cadran = Cadran_Chrono`, sinon `Option_Sans_Poussoirs`, et dérive `Slot_Bracelet` du style. **Toute** application de configuration passe par elle.
- Prix : `PRICE: number | null = null` → « Prix sur demande ».
- Codec (`src/lib/config-codec.ts`) : `encodeConfig` (JSON compact `{v,s,b,m,a,p}` → base64url via `TextEncoder`), `decodeConfig` → `WatchConfig | null` (version inconnue ou chaîne corrompue = `null`), `sanitizeConfig` (ignore toute valeur absente du catalogue).
- Store (`src/store/configurator.ts`) : `useConfigurator` — actions `setVariant`, `setMaterial`, `setBraceletStyle`, `setPreset`, `setPoliAssorti`, `setSection`, `setView`, `load`, `reset` ; `persist` localStorage clé `montre-configuration-v1`, `merge` repassant par `sanitizeConfig`.
- UI (`src/components/configurator/Configurator.tsx`) : lit `?c=` au montage, partage via `history.replaceState` + lien, capture `toBlob`, annonces `aria-live`, `data-ready` pour les tests.

## Procédures
### Ajouter une variante ou une matière
1. Vérifier sa présence dans `src/data/generated/structure.json` (variante) ou `materials.json` (M_*). Sinon : régénérer l'export (`blender-to-web`).
2. L'ajouter dans `SHAPES` ou `MATERIAL_GROUPS` ; libellé humain via `materialLabel` ou libellé explicite validé.
3. Ajouter un cas au test d'aller-retour du codec ; `npm run typecheck`, `npx playwright test --project=desktop`.

### Ajouter une règle de compatibilité
La coder dans `derivedVariants` (ou une fonction pure voisine), jamais seulement dans l'UI : un lien `?c=` ou la sauvegarde locale la contourneraient. Côté UI, l'option incompatible reste visible, désactivée, avec sa raison (« Requis par le cadran chronographe »).

### Ajouter la gravure personnalisée (26 caractères)
1. Type : `engraving: string` dans `WatchConfig`, défaut `""`.
2. Validation pure, réutilisée par l'UI, le codec et le store :
```ts
export const ENGRAVING_MAX = 26;
const ALLOWED = /^[\p{L}\p{N} .,'&-]*$/u;            // jeu de caractères : hypothèse à valider (police, usinage)
export function sanitizeEngraving(t: unknown): string {
  if (typeof t !== "string") return "";
  const clean = t.normalize("NFC").replace(/\s+/g, " ");
  return ALLOWED.test(clean) ? [...clean].slice(0, ENGRAVING_MAX).join("") : "";
}
```
3. Codec : passer `VERSION` à 2, champ `g`, et **migrer** la v1 au décodage (`if (e.v === 1)` → gravure vide) au lieu de renvoyer `null` : les liens déjà partagés restent valides. Côté store, ajouter `version` + `migrate` à `persist` (ou changer la clé).
4. 3D : texte généré côté web, ancré sur `Fond_Gravure_Perso` (rôle `gravure`), lisible en vue « dos » (skill `threejs-product-viewer`).
5. Partage : signaler que le lien contient le texte gravé (donnée potentiellement personnelle).

### Récapitulatif et panier de démonstration
- Récapitulatif : slot → variante, rôle → matière (libellés humains), style de bracelet, gravure, lien de partage, « Prix sur demande ». Source unique : la configuration décodée.
- Panier démo : lignes `{ id, code: encodeConfig(config), addedAt }` en localStorage ; à la lecture, `decodeConfig` et repli si `null` ; bandeau « Démonstration — aucune commande ni paiement » (skill `luxury-ecommerce`).

## Contrats à ne pas casser
- Identifiants de variantes = noms de nœuds GLB ; identifiants de matières = noms `M_*` de Blender.
- `decodeConfig` ne lève jamais ; `sanitizeConfig` est appelé par le store (`load`, `merge`) et par le codec.
- Toute évolution de `WatchConfig` = changement de contrat (store, codec, WatchModel, tests) à annoncer au coordinateur.

## Pièges
- Lire `localStorage` ou `window.location` pendant le rendu serveur : mismatch d'hydratation → lecture en effet client uniquement ; surveiller la console.
- `btoa` direct sur une chaîne accentuée (gravure) : erreur → passer par `TextEncoder` (déjà fait dans le codec).
- Pousser l'URL à chaque clic (`pushState`) : historique pollué → `replaceState`.
- Changer de style de bracelet sans vérifier la matière : `setBraceletStyle` garde la matière seulement si elle est compatible (`prefixes`), sinon `defaultMaterial` — reproduire ce garde-fou pour tout nouveau couple forme/matière.
- Oublier `presetId: null` après une modification manuelle : le récapitulatif annoncerait un préréglage inexact (déjà géré par les actions du store).

## Checklist
- [ ] `decodeConfig(encodeConfig(c))` équivalent à `c` pour chaque préréglage et chaque option (test)
- [ ] Chaîne corrompue, version future, option inconnue → configuration valide, aucune erreur console
- [ ] Cadran_Chrono ⇒ poussoirs, vérifié via UI, URL et localStorage
- [ ] Gravure (si implémentée) : 26 caractères max, caractères refusés expliqués, liens v1 toujours lisibles
- [ ] Parcours clavier complet ; changements annoncés en `aria-live`
- [ ] Aucun prix, délai ou stock inventé

## Références
- https://zustand.docs.pmnd.rs/integrations/persisting-store-data — https://nextjs.org/docs/app/api-reference/functions/use-search-params
- https://developer.mozilla.org/docs/Web/API/HTMLCanvasElement/toBlob — https://www.w3.org/WAI/ARIA/apg/patterns/radio/
- RFC 4648 §5 (base64url) : https://www.rfc-editor.org/rfc/rfc4648#section-5
