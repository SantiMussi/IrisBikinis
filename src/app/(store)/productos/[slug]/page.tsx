import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Wave } from "@/components/store/art";
import { ProductGrid } from "@/components/store/product-card";
import { ProductView } from "@/components/store/product/product-view";
import { getProductBySlug, listRelated } from "@/server/catalog/public";
import { storeSettings } from "@/server/store-settings";

export const revalidate = 300;

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const data = await getProductBySlug((await params).slug);
  if (!data) return { title: "Producto no encontrado" };
  const { product, images } = data;
  const description = product.seoDescription || product.description?.slice(0, 160) || `${product.name} de Iris Bikinis. Envíos a todo el país.`;
  return {
    title: product.seoTitle || product.name,
    description,
    alternates: { canonical: `/productos/${product.slug}` },
    openGraph: { title: product.name, description, images: images[0] ? [`/media/${images[0].path}`] : undefined },
  };
}

function Details({ title, children, open = false }: { title: string; children: React.ReactNode; open?: boolean }) {
  return (
    <details open={open} className="group border-b border-linea py-4">
      <summary className="label flex cursor-pointer list-none items-center justify-between text-xs">
        {title}
        <span className="text-lg transition group-open:rotate-45" aria-hidden="true">
          +
        </span>
      </summary>
      <div className="pt-4 text-[15px] leading-relaxed font-light whitespace-pre-line">{children}</div>
    </details>
  );
}

export default async function ProductPage({ params }: Props) {
  const { slug } = await params;
  const data = await getProductBySlug(slug);
  if (!data) notFound();
  const { product, images, parts, category } = data;
  const [related, orders, shipping, contact] = await Promise.all([
    listRelated(product),
    storeSettings("orders"),
    storeSettings("shipping"),
    storeSettings("contact"),
  ]);
  const wa = contact.whatsapp.replace(/\D/g, "");

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    description: product.description ?? undefined,
    image: images.map((i) => `/media/${i.path}`),
    brand: { "@type": "Brand", name: "Iris Bikinis" },
    offers: {
      "@type": "Offer",
      priceCurrency: "ARS",
      price: product.price,
      availability: parts.some((p) => p.variants.some((v) => v.available > 0)) ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
      url: `/productos/${product.slug}`,
    },
  };

  return (
    <>
      <div className="mx-auto flex max-w-[1320px] flex-col gap-6 px-4 pt-6 pb-20 sm:px-[clamp(16px,4vw,48px)]">
        <nav aria-label="Ruta" className="text-xs tracking-[0.18em] text-marea-suave uppercase">
          <ol className="flex flex-wrap gap-2">
            <li>
              <Link href="/productos" className="ib-underline">
                Tienda
              </Link>
            </li>
            {category && (
              <li className="before:mr-2 before:content-['/']">
                <Link href={`/categoria/${category.slug}`} className="ib-underline">
                  {category.name}
                </Link>
              </li>
            )}
            <li className="text-marea before:mr-2 before:content-['/']" aria-current="page">
              {product.name}
            </li>
          </ol>
        </nav>

        <ProductView
          product={{
            id: product.id,
            slug: product.slug,
            name: product.name,
            kind: product.kind,
            composed: product.composed,
            price: product.price,
            compareAtPrice: product.compareAtPrice,
          }}
          images={images}
          parts={parts}
          sizeGuide={product.sizeGuide}
          lowStock={orders.lowStockThreshold}
        >
          <div className="mt-2 border-t border-linea">
            {product.description && (
              <Details title="Descripción" open>
                {product.description}
              </Details>
            )}
            {product.details && <Details title="Detalles y cuidados">{product.details}</Details>}
            <Details title="Envíos y pago">
              {[
                shipping.deliveryEnabled ? "Envíos a todo el país. El costo se calcula en el checkout según tu zona." : null,
                shipping.pickupEnabled ? `Retiro sin cargo en ${shipping.pickupAddress}.` : null,
                `Pagás por transferencia bancaria. Te reservamos el stock por ${orders.reservationHours} horas mientras enviás el comprobante.`,
              ]
                .filter(Boolean)
                .join("\n")}
            </Details>
          </div>
          {wa && (
            <a
              href={`https://wa.me/${wa}?text=${encodeURIComponent(`Hola! Tengo una consulta sobre ${product.name}`)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="ib-underline self-start text-sm"
            >
              ¿Dudas con el talle? Escribinos por WhatsApp
            </a>
          )}
        </ProductView>
      </div>

      {related.length > 0 && (
        <section className="bg-arena/60">
          <Wave stroke="#3F94A6" height={24} className="opacity-50" />
          <div className="mx-auto flex max-w-[1320px] flex-col gap-8 px-4 pt-14 pb-20 sm:px-[clamp(16px,4vw,48px)]">
            <h2 className="ib-reveal font-display text-[clamp(28px,3.5vw,44px)]">También te puede gustar</h2>
            <ProductGrid products={related} />
          </div>
        </section>
      )}

      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
    </>
  );
}
