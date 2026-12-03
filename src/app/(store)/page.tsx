import Image from "next/image";
import { HeroPointer } from "@/components/store/hero-pointer";
import { HeroScene, Scribble } from "@/components/store/hero-scene";
import Link from "next/link";
import { BottomArt, Bubbles, KindArt, StarfishArt, TopArt, Wave } from "@/components/store/art";
import { ProductGrid } from "@/components/store/product-card";
import { listProducts, listStoreCategories, listStoreCollections } from "@/server/catalog/public";
import type { ProductKind } from "@/server/db/enums";
import { storeSettings } from "@/server/store-settings";

export const revalidate = 300;

const CONTAINER = "mx-auto max-w-[1320px] px-4 sm:px-[clamp(16px,4vw,48px)]";
const H2 = "font-display text-[clamp(36px,4.5vw,60px)] leading-[1.02] text-balance";

/** Tonos para las tarjetas de colección sin foto, en el orden del diseño. */
const COLLECTION_TONES = [
  { bg: "#F1ECE0", ink: "#B07A5E" },
  { bg: "#1C3D63", ink: "#9DC3CB" },
  { bg: "#CFE4E6", ink: "#2B6F7E" },
  { bg: "#F6EEE8", ink: "#B07A5E" },
];


/** El último titular lleva la palabra final en itálica turquesa, como en el logo. */
/** Cuánto se mueve una capa del hero con el mouse (px por mitad de pantalla). */
const depth = (d: number) => ({ "--d": d }) as React.CSSProperties;

function accentLast(text: string) {
  const i = text.trimEnd().lastIndexOf(" ");
  if (i < 0) return text;
  return (
    <>
      {text.slice(0, i)}{" "}
      <span className="relative inline-block whitespace-nowrap">
        <span className="ib-write font-accent text-laguna italic">{text.slice(i + 1)}</span>
        <Scribble />
      </span>
    </>
  );
}

export default async function HomePage() {
  const [texts, contact, novedades, featured, categories] = await Promise.all([
    storeSettings("texts"),
    storeSettings("contact"),
    listProducts({ sort: "nuevos" }, 8),
    listStoreCollections(true),
    listStoreCategories(),
  ]);
  const collections = featured.length ? featured : await listStoreCollections(false);

  // Si todavía no hay colecciones cargadas, la sección muestra las categorías con el mismo estilo.
  const tiles = collections.length
    ? collections.slice(0, 3).map((c) => ({ href: `/coleccion/${c.slug}`, name: c.name, note: c.description, image: c.imagePath }))
    : categories.slice(0, 3).map((c) => ({ href: `/categoria/${c.slug}`, name: c.name, note: c.description, image: null as string | null }));

  const site = (process.env.APP_URL ?? "").replace(/\/$/, "");
  const orgLd = {
    "@context": "https://schema.org",
    "@type": "ClothingStore",
    name: "Iris Bikinis",
    url: site || undefined,
    logo: site ? `${site}/brand/logo.png` : undefined,
    image: site ? `${site}/opengraph-image.png` : undefined,
    address: { "@type": "PostalAddress", addressLocality: contact.location, addressCountry: "AR" },
    sameAs: [`https://www.instagram.com/${contact.instagram}/`],
    currenciesAccepted: "ARS",
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(orgLd).replace(/</g, "\\u003c") }} />
      {/* ── Hero ── */}
      <section id="ib-hero" className={`${CONTAINER} ib-hero-fx flex flex-wrap items-center gap-12 pt-8`}>
        <HeroPointer target="ib-hero" />
        <div className="flex min-w-0 flex-[1_1_460px] flex-col gap-7">
          <span className="label ib-in text-laguna-honda [animation-delay:.1s]">Temporada {new Date().getFullYear()}</span>
          <h1 className="ib-rise font-display text-[clamp(48px,7vw,104px)] leading-[0.98] tracking-[-0.015em] text-balance">{accentLast(texts.heroTitle)}</h1>
          {texts.heroSubtitle && <p className="ib-in max-w-[440px] text-lg leading-relaxed font-light [animation-delay:.55s]">{texts.heroSubtitle}</p>}
          <div className="ib-in flex flex-wrap gap-3.5 [animation-delay:.7s]">
            <Link href="/productos" className="ib-btn ib-shine label flex items-center gap-3 rounded-full bg-laguna-honda px-7.5 py-4.5 text-espuma hover:bg-marea">
              Ver colección <span className="ib-arrow">→</span>
            </Link>
            <Link href="/productos?tipo=SET" className="ib-btn label rounded-full border border-marea px-7.5 py-4.5 hover:bg-marea hover:text-espuma">
              Armá tu conjunto
            </Link>
          </div>
        </div>
        <div className="ib-parallax relative flex min-w-0 flex-[1_1_420px] justify-center">
          <div data-depth style={depth(-6)} className="ib-arch relative flex aspect-[4/5] w-[min(100%,520px)] items-center justify-center overflow-hidden rounded-[999px_999px_2px_2px] bg-[radial-gradient(circle_at_50%_35%,#FBF7EE_0%,#EEE5D4_62%,#E3D6BE_100%)]">
            <HeroScene />
            <div data-depth style={depth(14)} className="relative w-[62%]">
              <TopArt draw className="ib-float w-full text-laguna" strokeWidth={1.1} />
            </div>
          </div>
          <div data-depth style={depth(22)} className="absolute -top-2 left-[4%]">
            <StarfishArt className="ib-star size-16 text-marea sm:size-22" />
          </div>
        </div>
      </section>

      {/* ── Colecciones ── */}
      <Wave fill="#2B6F7E" className="mt-18" />
      <section className="relative overflow-hidden bg-laguna-honda text-espuma">
        <Bubbles />
        <div className={`${CONTAINER} relative flex flex-col gap-10 pt-18 pb-24`}>
          <div className="flex flex-wrap items-end justify-between gap-6">
            <h2 className={`${H2} ib-reveal`}>{collections.length ? "Colecciones" : "Categorías"}</h2>
            <Link href="/productos" className="ib-underline label">
              Ver todas
            </Link>
          </div>
          <div className="grid grid-cols-[repeat(auto-fit,minmax(260px,1fr))] gap-5">
            {tiles.map((t, i) => {
              const tone = COLLECTION_TONES[i % COLLECTION_TONES.length]!;
              return (
                <Link key={t.href} href={t.href} className="ib-card ib-reveal flex flex-col gap-4">
                  <div className="relative aspect-[3/4] overflow-hidden rounded-[2px]" style={{ background: tone.bg }}>
                    {t.image ? (
                      <>
                        <Image src={`/media/${t.image}`} alt="" fill sizes="(max-width: 860px) 100vw, 33vw" className="ib-card-img object-cover" />
                        <div className="absolute inset-0 bg-gradient-to-t from-marea/45 to-transparent" />
                        <span className="ib-coll-name absolute inset-x-0 bottom-8 text-center font-accent text-5xl text-espuma italic">{t.name}</span>
                      </>
                    ) : (
                      <div className="ib-card-img absolute inset-0 flex items-center justify-center" style={{ background: tone.bg }}>
                        <span className="ib-coll-name px-4 text-center font-accent text-6xl italic" style={{ color: tone.ink }}>
                          {t.name}
                        </span>
                      </div>
                    )}
                  </div>
                  <div className="flex items-baseline justify-between gap-3">
                    <span className="text-[15px] font-light">{t.note || "Ver modelos"}</span>
                    <span className="ib-arrow text-lg">→</span>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </section>
      <Wave fill="#2B6F7E" flip />

      {/* ── Por partes ── */}
      <section className={`${CONTAINER} flex flex-wrap items-center gap-14 py-24`}>
        <div className="flex min-w-0 flex-[1_1_380px] flex-col gap-5.5">
          <span className="label text-laguna-honda">Por partes</span>
          <h2 className={`${H2} ib-reveal`}>
            Arriba un talle, abajo <span className="font-accent text-laguna italic">otro</span>
          </h2>
          <p className="max-w-[460px] text-[17px] leading-relaxed font-light">Combiná como quieras.</p>
          <Link href="/productos?tipo=SET" className="ib-btn label flex items-center gap-3 self-start rounded-full bg-marea px-7.5 py-4.5 text-espuma hover:bg-laguna-honda">
            Empezar <span className="ib-arrow">→</span>
          </Link>
        </div>
        <div className="flex min-w-0 flex-[1.3_1_480px] flex-wrap items-center justify-center gap-4">
          <Link href="/categoria/tops" className="ib-bob flex aspect-square flex-[1_1_200px] flex-col items-center justify-center gap-3.5 rounded-full bg-arena transition-colors hover:bg-arena-oscura">
            <TopArt className="w-[58%] text-laguna" />
            <span className="label">Top · tu talle</span>
          </Link>
          <span className="ib-pulse font-accent text-5xl text-laguna italic" aria-hidden="true">
            +
          </span>
          <Link href="/categoria/bombachas" className="ib-bob-late flex aspect-square flex-[1_1_200px] flex-col items-center justify-center gap-3.5 rounded-full bg-arena transition-colors hover:bg-arena-oscura">
            <BottomArt className="w-[50%] text-laguna" />
            <span className="label">Bombacha · tu talle</span>
          </Link>
        </div>
      </section>

      {/* ── Novedades ── */}
      <section className={`${CONTAINER} flex flex-col gap-9 pb-24`}>
        <div className="flex flex-wrap items-end justify-between gap-6 border-b border-linea pb-5">
          <h2 className="ib-reveal font-display text-[clamp(32px,4vw,52px)] leading-[1.02]">Novedades</h2>
          <Link href="/productos?orden=nuevos" className="ib-underline label">
            Ver todo
          </Link>
        </div>
        {novedades.length ? (
          <ProductGrid products={novedades} />
        ) : (
          <div className="flex flex-col items-center gap-5 py-16 text-center">
            <div className="flex gap-6 text-laguna">
              {(["TOP", "BOTTOM", "ONE_PIECE"] as const).map((k, i) => (
                <KindArt key={k} kind={k} className={`w-16 ${i % 2 ? "ib-bob-late" : "ib-bob"}`} />
              ))}
            </div>
            <p className="font-display text-2xl">Muy pronto, modelos nuevos</p>
            <p className="text-sm font-light text-marea-suave">Mientras tanto, seguinos en Instagram.</p>
          </div>
        )}
      </section>

      {/* ── Instagram ── */}
      <section className="bg-arena">
        <div className={`${CONTAINER} flex flex-col items-center gap-8 py-22 text-center`}>
          <span className="label text-laguna-honda">Instagram</span>
          <a
            href={`https://www.instagram.com/${contact.instagram}/`}
            target="_blank"
            rel="noopener noreferrer"
            className="ib-reveal font-accent text-[clamp(36px,5vw,64px)] italic transition-colors hover:text-laguna-honda"
          >
            @{contact.instagram}
          </a>
          <div className="grid w-full grid-cols-3 gap-2.5 md:grid-cols-6">
            {IG_TILES.map((t, i) => (
              <a
                key={i}
                href={`https://www.instagram.com/${contact.instagram}/`}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={i === 0 ? `Ver @${contact.instagram} en Instagram` : undefined}
                aria-hidden={i === 0 ? undefined : true}
                tabIndex={i === 0 ? undefined : -1}
                className="ib-reveal flex aspect-square items-center justify-center rounded-[2px] transition duration-500 ease-[var(--ease-ola)] hover:-translate-y-2 hover:-rotate-1 hover:saturate-150"
                style={{ background: t.bg, color: t.ink, animationDelay: `${i * 60}ms` }}
              >
                {t.kind ? <KindArt kind={t.kind} className="w-1/2" /> : <StarfishArt className="w-1/3" />}
              </a>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}

const IG_TILES: { bg: string; ink: string; kind: ProductKind | null }[] = [
  { bg: "#E9DFCF", ink: "#2B6F7E", kind: "TOP" },
  { bg: "#CFE4E6", ink: "#1C3D63", kind: null },
  { bg: "#F6EEE8", ink: "#B07A5E", kind: "BOTTOM" },
  { bg: "#8EC0C8", ink: "#FAF9F3", kind: "ONE_PIECE" },
  { bg: "#EFE7D8", ink: "#3F94A6", kind: "TOP" },
  { bg: "#1C3D63", ink: "#9DC3CB", kind: null },
];
