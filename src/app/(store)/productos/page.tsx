import type { Metadata } from "next";
import { CatalogView, parseFilters, type SearchParams } from "@/components/store/catalog/catalog-view";
import { KIND_LABELS } from "@/server/db/enums";

export async function generateMetadata({ searchParams }: { searchParams: Promise<SearchParams> }): Promise<Metadata> {
  const { kind } = parseFilters(await searchParams);
  return {
    title: kind === "SET" ? "Armá tu conjunto" : "Bikinis y enterizas",
    description: "Tops, bombachas, enterizas y conjuntos. Elegís tu talle arriba y abajo. Envíos a todo el país.",
    alternates: { canonical: "/productos" },
  };
}

export default async function ProductsPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const sp = await searchParams;
  const { kind } = parseFilters(sp);
  const title = kind === "SET" ? "Armá tu conjunto" : kind ? `${KIND_LABELS[kind]}s` : "Toda la colección";
  const intro = kind === "SET" ? "Elegí el talle de cada parte por separado." : null;
  return <CatalogView title={title} intro={intro} pathname="/productos" sp={sp} />;
}
