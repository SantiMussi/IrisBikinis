import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const url = (process.env.APP_URL ?? "http://localhost:3000").replace(/\/$/, "");
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/admin", "/checkout", "/pedido/", "/api/", "/media/proofs/"] }],
    sitemap: `${url}/sitemap.xml`,
  };
}
