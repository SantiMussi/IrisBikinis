import type { Metadata } from "next";
import { CheckoutForm } from "@/components/store/checkout/checkout-form";
import { storeSettings } from "@/server/store-settings";
import { placeOrderAction } from "./actions";

export const metadata: Metadata = { title: "Finalizar compra", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function CheckoutPage() {
  const shipping = await storeSettings("shipping");
  return (
    <div className="mx-auto flex max-w-[1200px] flex-col gap-8 px-4 pt-10 pb-24 sm:px-[clamp(16px,4vw,48px)]">
      <h1 className="ib-rise font-display text-[clamp(36px,5vw,60px)] leading-none">Finalizar compra</h1>
      <CheckoutForm
        action={placeOrderAction}
        shipping={{
          pickupEnabled: shipping.pickupEnabled,
          deliveryEnabled: shipping.deliveryEnabled,
          zones: shipping.zones,
          freeShippingFrom: shipping.freeShippingFrom,
          pickupAddress: shipping.pickupAddress,
          pickupInstructions: shipping.pickupInstructions,
        }}
      />
    </div>
  );
}
