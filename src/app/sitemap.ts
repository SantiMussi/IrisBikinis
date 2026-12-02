import type { MetadataRoute } from "next";
import { listActiveSlugs, listStoreCategories, listStoreCollections } from "@/server/catalog/public";

export const revalidate = 3600;

const base = () => (process.env.APP_URL ?? "http://localhost:3000").replace(/\/$/, "");

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const url = base();
  const [products, categories, collections] = await Promise.all([listActiveSlugs(), listStoreCategories(), listStoreCollections()]);
  return [
    { url: `${url}/`, changeFrequency: "daily", priority: 1 },
    { url: `${url}/productos`, changeFrequency: "daily", priority: 0.9 },
    ...categories.map((c) => ({ url: `${url}/categoria/${c.slug}`, changeFrequency: "weekly" as const, priority: 0.7 })),
    ...collections.map((c) => ({ url: `${url}/coleccion/${c.slug}`, changeFrequency: "weekly" as const, priority: 0.7 })),
    ...products.map((p) => ({ url: `${url}/productos/${p.slug}`, lastModified: p.updatedAt, changeFrequency: "weekly" as const, priority: 0.8 })),
    { url: `${url}/nosotros`, changeFrequency: "monthly", priority: 0.4 },
    { url: `${url}/contacto`, changeFrequency: "monthly", priority: 0.4 },
  ];
}
