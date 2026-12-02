import type { Metadata } from "next";
import Link from "next/link";
import { StarfishArt } from "@/components/store/art";
import { storeSettings } from "@/server/store-settings";

export const metadata: Metadata = { title: "Finalizar compra", robots: { index: false } };
export const revalidate = 300;

/** Provisorio hasta la Fase 4 (checkout con transferencia). */
export default async function CheckoutPage() {
  const contact = await storeSettings("contact");
  return (
    <div className="mx-auto flex max-w-xl flex-col items-center gap-6 px-4 py-24 text-center">
      <StarfishArt className="ib-star size-20 text-laguna" />
      <h1 className="font-display text-4xl">Estamos terminando el checkout</h1>
      <p className="font-light text-marea-suave">
        Muy pronto vas a poder comprar desde acá. Mientras tanto, escribinos por Instagram y te ayudamos con tu pedido.
      </p>
      <a
        href={`https://www.instagram.com/${contact.instagram}/`}
        target="_blank"
        rel="noopener noreferrer"
        className="ib-btn label rounded-full bg-laguna-honda px-7 py-4 text-espuma hover:bg-marea"
      >
        @{contact.instagram}
      </a>
      <Link href="/productos" className="ib-underline text-sm">
        Seguir mirando
      </Link>
    </div>
  );
}
