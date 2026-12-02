import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CatalogView, type SearchParams } from "@/components/store/catalog/catalog-view";
import { getCategory } from "@/server/catalog/public";

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<SearchParams> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const category = await getCategory((await params).slug);
  if (!category) return {};
  return {
    title: category.name,
    description: category.description ?? `${category.name} de Iris Bikinis. Envíos a todo el país.`,
    alternates: { canonical: `/categoria/${(await params).slug}` },
  };
}

export default async function CategoryPage({ params, searchParams }: Props) {
  const [{ slug }, sp] = await Promise.all([params, searchParams]);
  const category = await getCategory(slug);
  if (!category) notFound();
  return <CatalogView title={category.name} intro={category.description} pathname={`/categoria/${slug}`} sp={sp} base={{ categorySlug: slug }} />;
}
