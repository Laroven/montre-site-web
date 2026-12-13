"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { useProgress } from "@react-three/drei";
import {
  BRACELET_STYLES,
  MATERIAL_GROUPS,
  PRESETS,
  PRICE,
  SECTIONS,
  SHAPES,
  materialLabel,
  swatchHex,
} from "@/data/catalog";
import { brand } from "@/config/brand";
import { decodeConfig, encodeConfig } from "@/lib/config-codec";
import { useConfigurator, type CameraView } from "@/store/configurator";
import styles from "./Configurator.module.css";

const WatchStage = dynamic(() => import("@/components/three/WatchStage"), { ssr: false });

const VIEW_LABELS: { id: CameraView; label: string }[] = [
  { id: "trois-quarts", label: "3/4" },
  { id: "face", label: "Face" },
  { id: "profil", label: "Profil" },
  { id: "dos", label: "Dos · sans bracelet" },
  { id: "macro", label: "Macro" },
];

function useWebGLSupport(): boolean | null {
  return useSyncExternalStore(
    () => () => {},
    () => {
      try {
        const c = document.createElement("canvas");
        return !!c.getContext("webgl2");
      } catch {
        return false;
      }
    },
    () => null,
  );
}

function Loader({ ready }: { ready: boolean }) {
  const { progress } = useProgress();
  if (ready) return null;
  return (
    <div className={styles.loader} role="status" aria-live="polite">
      <span className={styles.loaderLabel}>Chargement du modèle</span>
      <span className={styles.loaderBar}>
        <span style={{ transform: `scaleX(${progress / 100})` }} />
      </span>
    </div>
  );
}

export default function Configurator() {
  const { config, section, view, viewNonce, setVariant, setMaterial, setBraceletStyle, setPreset, setPoliAssorti, setSection, setView, load, reset } =
    useConfigurator();
  const webgl = useWebGLSupport();
  const [notice, setNotice] = useState<string | null>(null);
  const [summaryOpen, setSummaryOpen] = useState(false);
  const [ready, setReady] = useState(false);
  const onLoaded = useCallback(() => setReady(true), []);
  const canvasRef = useRef<{ el: HTMLCanvasElement; render: () => void } | null>(null);

  // Configuration partagée par lien (?c=…) prioritaire sur la sauvegarde locale.
  useEffect(() => {
    const c = new URLSearchParams(window.location.search).get("c");
    if (!c) return;
    const decoded = decodeConfig(c);
    if (decoded) load(decoded);
  }, [load]);

  useEffect(() => {
    if (!notice) return;
    const t = window.setTimeout(() => setNotice(null), 2400);
    return () => window.clearTimeout(t);
  }, [notice]);

  const ctx = useMemo(() => ({ variants: config.variants, braceletStyle: config.braceletStyle }), [config]);
  const shapes = SHAPES.filter((s) => s.section === section);
  const groups = MATERIAL_GROUPS.filter((g) => g.section === section && (!g.when || g.when(ctx)));

  const share = useCallback(async () => {
    const url = `${window.location.origin}${window.location.pathname}?c=${encodeConfig(config)}`;
    try {
      await navigator.clipboard.writeText(url);
      setNotice("Lien de configuration copié");
    } catch {
      window.history.replaceState(null, "", url);
      setNotice("Lien placé dans la barre d'adresse");
    }
  }, [config]);

  const capture = useCallback(() => {
    const c = canvasRef.current;
    if (!c) return;
    c.render();
    c.el.toBlob((blob) => {
      if (!blob) return;
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = "ma-montre.png";
      a.click();
      URL.revokeObjectURL(a.href);
    }, "image/png");
  }, []);

  const onCanvas = useCallback((el: HTMLCanvasElement, render: () => void) => {
    canvasRef.current = { el, render };
  }, []);

  const summary = [
    ...SHAPES.map((s) => ({ k: s.label, v: s.options.find((o) => o.variant === config.variants[s.slot])?.label ?? "—" })),
    { k: "Bracelet", v: BRACELET_STYLES.find((b) => b.id === config.braceletStyle)?.label ?? "—" },
    ...MATERIAL_GROUPS.filter((g) => !g.when || g.when(ctx)).map((g) => ({
      k: g.label,
      v: config.materials[g.role] ? materialLabel(config.materials[g.role]!) : "Finition d'origine",
    })),
  ];

  return (
    <div className={styles.shell}>
      <header className={styles.nav}>
        <Link href="/" className={styles.logoSlot} aria-label={`${brand.name} — accueil`}>
          {brand.logoSrc ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={brand.logoSrc} alt={brand.name} />
          ) : (
            <span className={styles.logoPlaceholder}>Logo</span>
          )}
        </Link>
        <span className={styles.navTitle}>{brand.modelName} — Configuration</span>
        <span className={styles.navMeta}>Prototype</span>
      </header>

      <section className={styles.stage} aria-label="Aperçu 3D">
        {webgl === false ? (
          <div className={styles.fallback}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/images/montre-rendu-blender.jpg" alt="Rendu de la montre (WebGL indisponible sur cet appareil)" />
            <p>La vue 3D nécessite WebGL 2. Rendu fixe affiché.</p>
          </div>
        ) : webgl ? (
          <>
            <div className={styles.canvasWrap} data-ready={ready}>
              <WatchStage config={config} view={view} viewNonce={viewNonce} onCanvas={onCanvas} onLoaded={onLoaded} />
            </div>
            <Loader ready={ready} />
          </>
        ) : null}

        <div className={styles.views} role="group" aria-label="Angles de vue">
          {VIEW_LABELS.map((v) => (
            <button key={v.id} type="button" aria-pressed={view === v.id} onClick={() => setView(v.id)} className={styles.viewBtn}>
              {v.label}
            </button>
          ))}
        </div>
        <p className={styles.hint}>Glisser pour pivoter · molette ou pincement pour zoomer</p>
      </section>

      <aside className={styles.panel} aria-label="Options de personnalisation">
        <div className={styles.panelHead}>
          <p className={styles.kicker}>Personnalisation</p>
          <h1 className={styles.title}>{brand.modelName}</h1>
          <label className={styles.presetRow}>
            <span>Édition</span>
            <select
              value={config.presetId ?? ""}
              onChange={(e) => e.target.value && setPreset(e.target.value)}
              className={styles.select}
            >
              <option value="">Personnalisée</option>
              {Object.entries(PRESETS).map(([id, p]) => (
                <option key={id} value={id}>
                  {p.label}
                </option>
              ))}
            </select>
          </label>
        </div>

        <nav className={styles.tabs} role="tablist" aria-label="Sections">
          {SECTIONS.map((s) => (
            <button
              key={s.id}
              role="tab"
              type="button"
              aria-selected={section === s.id}
              className={styles.tab}
              onClick={() => setSection(s.id)}
            >
              {s.label}
            </button>
          ))}
        </nav>

        <div className={styles.options} role="tabpanel">
          {shapes.map((g) => (
            <fieldset key={g.slot} className={styles.group}>
              <legend className={styles.groupLabel}>{g.label}</legend>
              <div className={styles.shapeList}>
                {g.options.map((o) => (
                  <button
                    key={o.variant}
                    type="button"
                    aria-pressed={config.variants[g.slot] === o.variant}
                    className={styles.shapeBtn}
                    onClick={() => setVariant(g.slot, o.variant)}
                  >
                    {o.label}
                  </button>
                ))}
              </div>
            </fieldset>
          ))}

          {section === "bracelet" && (
            <fieldset className={styles.group}>
              <legend className={styles.groupLabel}>Type de bracelet</legend>
              <div className={styles.shapeList}>
                {BRACELET_STYLES.map((b) => (
                  <button
                    key={b.id}
                    type="button"
                    aria-pressed={config.braceletStyle === b.id}
                    className={styles.shapeBtn}
                    onClick={() => setBraceletStyle(b.id)}
                  >
                    {b.label}
                  </button>
                ))}
              </div>
            </fieldset>
          )}

          {section === "boitier" && (
            <label className={styles.toggle}>
              <input type="checkbox" checked={config.poliAssorti} onChange={(e) => setPoliAssorti(e.target.checked)} />
              <span>Polis assortis à chaque pièce</span>
            </label>
          )}

          {groups
            .filter((g) => !(g.role === "poli" && config.poliAssorti))
            .map((g) => {
            const style = BRACELET_STYLES.find((b) => b.id === config.braceletStyle)!;
            const options =
              g.role === "bracelet" && style.prefixes
                ? g.options.filter((o) => style.prefixes!.some((p) => o.startsWith(p)))
                : g.options;
            const current = config.materials[g.role];
            return (
              <fieldset key={g.role} className={styles.group}>
                <legend className={styles.groupLabel}>
                  {g.label}
                  <span className={styles.groupValue}>{current ? materialLabel(current) : "Finition d'origine"}</span>
                </legend>
                <div className={styles.swatches}>
                  {options.map((o) => (
                    <button
                      key={o}
                      type="button"
                      className={styles.swatch}
                      aria-pressed={current === o}
                      aria-label={materialLabel(o)}
                      title={materialLabel(o)}
                      onClick={() => setMaterial(g.role, o)}
                      style={{ "--swatch": swatchHex(o) } as React.CSSProperties}
                    />
                  ))}
                </div>
              </fieldset>
            );
          })}
        </div>

        <div className={styles.panelFoot}>
          <button type="button" className={styles.summaryToggle} aria-expanded={summaryOpen} onClick={() => setSummaryOpen((v) => !v)}>
            Récapitulatif
          </button>
          {summaryOpen && (
            <dl className={styles.summary}>
              {summary.map((r) => (
                <div key={r.k}>
                  <dt>{r.k}</dt>
                  <dd>{r.v}</dd>
                </div>
              ))}
            </dl>
          )}
          <p className={styles.price}>{PRICE === null ? "Prix sur demande" : PRICE}</p>
          <div className={styles.actions}>
            <button type="button" onClick={reset} className={styles.linkBtn}>Réinitialiser</button>
            <button type="button" onClick={share} className={styles.linkBtn}>Partager</button>
            <button type="button" onClick={capture} className={styles.linkBtn}>Capture</button>
          </div>
          <p className={styles.legal}>{brand.legal.prototypeNotice}</p>
          <p className={styles.notice} role="status" aria-live="polite">{notice}</p>
        </div>
      </aside>
    </div>
  );
}
