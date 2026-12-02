import Link from "next/link";
import { storeSettings } from "@/server/store-settings";
import { Wave } from "./art";
import { CONSUMER_DEFENSE_URL, HELP_LINKS, LEGAL_LINKS } from "./site-nav";

const heading = "text-[11px] tracking-[0.3em] text-[#9DC3CB] uppercase";

export async function SiteFooter() {
  const contact = await storeSettings("contact");
  const year = new Date().getFullYear();
  const wa = contact.whatsapp.replace(/\D/g, "");
  return (
    <footer className="bg-marea text-espuma">
      <div className="mx-auto flex max-w-[1320px] flex-col gap-12 px-4 pt-18 pb-10 sm:px-[clamp(16px,4vw,48px)]">
        <div className="flex flex-wrap justify-between gap-12">
          <div className="flex flex-[1_1_280px] flex-col gap-3.5">
            <span className="font-display text-4xl tracking-[0.04em]">IRIS</span>
            <span className="max-w-[300px] text-[15px] leading-relaxed font-light">Bikinis para tus días de playa.</span>
            <div className="mt-2 flex flex-col gap-2 text-sm font-light">
              <a href={`https://www.instagram.com/${contact.instagram}/`} target="_blank" rel="noopener noreferrer" className="ib-underline self-start">
                Instagram · @{contact.instagram}
              </a>
              {wa && (
                <a href={`https://wa.me/${wa}`} target="_blank" rel="noopener noreferrer" className="ib-underline self-start">
                  WhatsApp
                </a>
              )}
              {contact.email && (
                <a href={`mailto:${contact.email}`} className="ib-underline self-start">
                  {contact.email}
                </a>
              )}
            </div>
          </div>
          <nav aria-label="Ayuda" className="flex flex-[1_1_160px] flex-col gap-3 text-sm font-light">
            <span className={heading}>Ayuda</span>
            {HELP_LINKS.map((l) => (
              <Link key={l.href} href={l.href} className="ib-underline self-start">
                {l.label}
              </Link>
            ))}
          </nav>
          <nav aria-label="Legales" className="flex flex-[1_1_160px] flex-col gap-3 text-sm font-light">
            <span className={heading}>Legales</span>
            {LEGAL_LINKS.map((l) => (
              <Link key={l.href} href={l.href} className="ib-underline self-start">
                {l.label}
              </Link>
            ))}
            <a href={CONSUMER_DEFENSE_URL} target="_blank" rel="noopener noreferrer" className="ib-underline self-start">
              Defensa de las y los consumidores
            </a>
          </nav>
          <div className="flex flex-[1_1_220px] flex-col items-start gap-3">
            <span className={heading}>¿Te arrepentiste?</span>
            <Link
              href="/arrepentimiento"
              className="ib-btn rounded-full border border-espuma px-5.5 py-3 text-xs tracking-[0.22em] uppercase hover:bg-espuma hover:text-marea"
            >
              Botón de arrepentimiento
            </Link>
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
