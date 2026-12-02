import type { Metadata } from "next";
import Link from "next/link";
import { BottomArt, Bubbles, StarfishArt, TopArt, Wave } from "@/components/store/art";
import { storeSettings } from "@/server/store-settings";

export const revalidate = 300;
export const metadata: Metadata = {
  title: "Nosotros",
  description: "Iris Bikinis: bikinis por partes desde Castelar, con envíos a todo el país.",
  alternates: { canonical: "/nosotros" },
};

export default async function AboutPage() {
  const [texts, contact] = await Promise.all([storeSettings("texts"), storeSettings("contact")]);
  const paragraphs = texts.about.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
  return (
    <>
      <section className="mx-auto flex max-w-[1320px] flex-wrap items-center gap-12 px-4 pt-12 pb-20 sm:px-[clamp(16px,4vw,48px)]">
        <div className="flex min-w-0 flex-[1_1_420px] flex-col gap-6">
          <span className="label ib-in text-laguna-honda">Nosotros</span>
          <h1 className="ib-rise font-display text-[clamp(44px,6vw,88px)] leading-[0.98]">
            Hecho para la <span className="font-accent text-laguna">playa</span>
          </h1>
          <div className="ib-in flex max-w-xl flex-col gap-4 text-[17px] leading-relaxed font-light [animation-delay:.45s]">
            {paragraphs.map((p, i) => (
              <p key={i} className="whitespace-pre-line">
                {p}
              </p>
            ))}
          </div>
          <div className="ib-in flex flex-wrap gap-3 [animation-delay:.6s]">
            <Link href="/productos" className="ib-btn ib-shine label flex items-center gap-3 rounded-full bg-laguna-honda px-7 py-4 text-espuma hover:bg-marea">
              Ver la colección <span className="ib-arrow">→</span>
            </Link>
            <Link href="/contacto" className="ib-btn label rounded-full border border-marea px-7 py-4 hover:bg-marea hover:text-espuma">
              Contacto
            </Link>
          </div>
        </div>
        <div className="relative flex min-w-0 flex-[1_1_360px] justify-center">
          <div className="ib-arch relative flex aspect-[4/5] w-[min(100%,440px)] flex-col items-center justify-center gap-6 overflow-hidden rounded-[999px_999px_2px_2px] bg-laguna-honda text-espuma">
            <Bubbles />
            <TopArt draw className="ib-float w-1/2" />
            <BottomArt draw className="ib-bob-late w-[42%]" />
          </div>
          <StarfishArt className="ib-star absolute -top-3 right-[6%] size-16 text-marea" />
        </div>
      </section>
      <Wave fill="#F1ECE0" />
      <section className="bg-arena">
        <div className="mx-auto flex max-w-[1320px] flex-wrap justify-center gap-10 px-4 py-16 text-center sm:px-[clamp(16px,4vw,48px)]">
          {[
            ["Por partes", "Elegís el talle de arriba y el de abajo"],
            ["Desde " + contact.location.split(",")[0], "Showroom y retiro sin cargo"],
            ["A todo el país", "Envíos a cualquier provincia"],
          ].map(([t, d]) => (
            <div key={t} className="ib-reveal flex max-w-60 flex-col gap-2">
              <span className="font-display text-2xl">{t}</span>
              <span className="text-sm font-light text-marea-suave">{d}</span>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
