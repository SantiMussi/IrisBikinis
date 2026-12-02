import Link from "next/link";
import { storeSettings } from "@/server/store-settings";
import { Wave } from "./art";
import { CONSUMER_DEFENSE_URL } from "./site-nav";

const heading = "text-[11px] tracking-[0.3em] text-[#9DC3CB] uppercase";
const pill = "ib-btn rounded-full border border-espuma px-5.5 py-3 text-xs tracking-[0.22em] uppercase hover:bg-espuma hover:text-marea";

export async function SiteFooter() {
  const contact = await storeSettings("contact");
  const year = new Date().getFullYear();
  return (
    <footer className="bg-marea text-espuma">
      <div className="mx-auto flex max-w-[1320px] flex-col gap-12 px-4 pt-18 pb-10 sm:px-[clamp(16px,4vw,48px)]">
        <div className="flex flex-wrap justify-between gap-12">
          <div className="flex flex-[1_1_280px] flex-col gap-3.5">
            <span className="font-display text-4xl tracking-[0.04em]">IRIS</span>
            <span className="max-w-[300px] text-[15px] leading-relaxed font-light">Bikinis para tus días de playa.</span>
            <a href={`https://www.instagram.com/${contact.instagram}/`} target="_blank" rel="noopener noreferrer" className="ib-underline mt-2 self-start text-sm font-light">
              Instagram · @{contact.instagram}
            </a>
          </div>
          <div className="flex flex-[1_1_200px] flex-col items-start gap-3">
            <span className={heading}>¿Dudas?</span>
            <Link href="/contacto" className={pill}>
              Contacto
            </Link>
          </div>
          {/* Obligatorios para tiendas online en Argentina: no quitar sin consultarlo. */}
          <div className="flex flex-[1_1_220px] flex-col items-start gap-3">
            <span className={heading}>¿Te arrepentiste?</span>
            <Link href="/arrepentimiento" className={pill}>
              Botón de arrepentimiento
            </Link>
            <a href={CONSUMER_DEFENSE_URL} target="_blank" rel="noopener noreferrer" className="ib-underline mt-1 text-xs font-light text-[#9DC3CB]">
              Defensa de las y los consumidores
            </a>
          </div>
        </div>
        <Wave stroke="#9DC3CB" height={24} className="opacity-50" />
        <span className="text-xs text-[#9DC3CB]">
          © {year} Iris Bikinis · {contact.location}
        </span>
      </div>
    </footer>
  );
}
