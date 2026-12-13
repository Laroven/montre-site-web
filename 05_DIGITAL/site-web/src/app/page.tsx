import Link from "next/link";
import { brand } from "@/config/brand";

/** Accueil provisoire — la page immersive (phase 7) sera construite après validation de la DA. */
export default function Home() {
  return (
    <main style={{ minHeight: "100dvh", display: "grid", placeContent: "center", gap: "2rem", padding: "2rem", textAlign: "center" }}>
      <p style={{ fontFamily: "var(--font-mono)", fontSize: "var(--fs-micro)", letterSpacing: "var(--tracking-label)", textTransform: "uppercase", color: "var(--fg-subtle)" }}>
        {brand.name} · prototype
      </p>
      <h1 style={{ fontFamily: "var(--font-display)", fontWeight: 300, fontSize: "var(--fs-display)", lineHeight: 1 }}>{brand.modelName}</h1>
      <Link href="/configurateur" style={{ justifySelf: "center", borderBottom: "1px solid var(--fg)", paddingBottom: 4 }}>
        Créer ma montre
      </Link>
    </main>
  );
}
