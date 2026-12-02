import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CatalogView, type SearchParams } from "@/components/store/catalog/catalog-view";
import { getCollection } from "@/server/catalog/public";

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<SearchParams> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const collection = await getCollection((await params).slug);
  if (!collection) return {};
  return {
    title: `Colección ${collection.name}`,
    description: collection.description ?? `Colección ${collection.name} de Iris Bikinis.`,
    alternates: { canonical: `/coleccion/${(await params).slug}` },
    openGraph: collection.imagePath ? { images: [`/media/${collection.imagePath}`] } : undefined,
  };
}

export default async function CollectionPage({ params, searchParams }: Props) {
  const [{ slug }, sp] = await Promise.all([params, searchParams]);
  const collection = await getCollection(slug);
  if (!collection) notFound();
  return <CatalogView title={collection.name} intro={collection.description} pathname={`/coleccion/${slug}`} sp={sp} base={{ collectionSlug: slug }} />;
}
