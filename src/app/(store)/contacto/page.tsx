import type { Metadata } from "next";
import { StarfishArt } from "@/components/store/art";
import { storeSettings } from "@/server/store-settings";

export const revalidate = 300;
export const metadata: Metadata = { title: "Contacto", description: "Escribinos por Instagram, WhatsApp o mail." };

const pill = "ib-btn label flex items-center justify-center gap-3 rounded-full px-7 py-4";

export default async function ContactPage() {
  const contact = await storeSettings("contact");
  const wa = contact.whatsapp.replace(/\D/g, "");
  return (
    <div className="mx-auto flex max-w-xl flex-col items-center gap-6 px-4 py-24 text-center">
      <StarfishArt className="ib-star size-16 text-laguna" />
      <h1 className="ib-rise font-display text-[clamp(40px,6vw,64px)] leading-none">Contacto</h1>
      <p className="ib-in font-light text-marea-suave [animation-delay:.4s]">¿Dudas con un talle o un pedido? Escribinos y te respondemos.</p>
      <div className="ib-in mt-2 flex w-full max-w-xs flex-col gap-3 [animation-delay:.55s]">
        {wa && (
          <a href={`https://wa.me/${wa}`} target="_blank" rel="noopener noreferrer" className={`${pill} bg-laguna-honda text-espuma hover:bg-marea`}>
            WhatsApp <span className="ib-arrow">→</span>
          </a>
        )}
        <a
          href={`https://www.instagram.com/${contact.instagram}/`}
          target="_blank"
          rel="noopener noreferrer"
          className={`${pill} ${wa ? "border border-marea hover:bg-marea hover:text-espuma" : "bg-laguna-honda text-espuma hover:bg-marea"}`}
        >
          Instagram <span className="ib-arrow">→</span>
        </a>
        {contact.email && (
          <a href={`mailto:${contact.email}`} className={`${pill} border border-marea hover:bg-marea hover:text-espuma`}>
            Mail <span className="ib-arrow">→</span>
          </a>
        )}
      </div>
      {contact.location && <p className="mt-4 text-sm font-light text-marea-suave">Showroom en {contact.location}</p>}
    </div>
  );
}
