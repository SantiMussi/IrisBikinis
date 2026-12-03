import type { Metadata } from "next";
import { StarfishArt } from "@/components/store/art";
import { LookupForm } from "@/components/store/order/lookup-form";
import { lookupOrdersAction } from "./actions";

export const metadata: Metadata = {
  title: "Seguí tu pedido",
  description: "Poné el mail con el que compraste y te mandamos el link de tus pedidos.",
  robots: { index: false },
};

export default function TrackingPage() {
  return (
    <div className="mx-auto flex max-w-xl flex-col items-center gap-6 px-4 py-24 text-center">
      <StarfishArt className="ib-star size-16 text-laguna" />
      <h1 className="ib-rise font-display text-[clamp(40px,6vw,64px)] leading-none">Seguí tu pedido</h1>
      <p className="ib-in max-w-sm font-light text-marea-suave [animation-delay:.4s]">
        Poné el mail con el que compraste y te mandamos el link para ver cómo va cada pedido.
      </p>
      <div className="ib-in mt-2 w-full max-w-sm [animation-delay:.55s]">
        <LookupForm action={lookupOrdersAction} />
      </div>
    </div>
  );
}
