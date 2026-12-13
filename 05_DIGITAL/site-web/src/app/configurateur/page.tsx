import type { Metadata } from "next";
import Configurator from "@/components/configurator/Configurator";

export const metadata: Metadata = { title: "Configurateur" };

export default function ConfigurateurPage() {
  return <Configurator />;
}
