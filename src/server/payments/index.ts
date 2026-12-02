import "server-only";
import type { Settings } from "@/server/settings";
import { storeSettings } from "@/server/store-settings";

/**
 * Medios de pago intercambiables. Hoy: transferencia. Para sumar Mercado Pago se agrega
 * un proveedor que devuelva { kind: "redirect", url } (preferencia de Checkout Pro) y un
 * webhook que llame a markOrderPaid: el resto del flujo (pedido, reserva, mails) no cambia.
 */

export type PaymentOrder = { id: number; number: string; total: number; email: string };

export type PaymentStep =
  | { kind: "instructions"; bank: Settings<"bank"> }
  | { kind: "redirect"; url: string };

export interface PaymentProvider {
  id: string;
  label: string;
  isAvailable(): Promise<boolean>;
  /** Qué tiene que hacer la clienta para pagar este pedido. */
  nextStep(order: PaymentOrder): Promise<PaymentStep>;
}

const transfer: PaymentProvider = {
  id: "transfer",
  label: "Transferencia bancaria",
  async isAvailable() {
    return true;
  },
  async nextStep() {
    return { kind: "instructions", bank: await storeSettings("bank") };
  },
};

const PROVIDERS: Record<string, PaymentProvider> = { [transfer.id]: transfer };

export const DEFAULT_PROVIDER = transfer.id;

export function getProvider(id: string): PaymentProvider {
  return PROVIDERS[id] ?? transfer;
}
