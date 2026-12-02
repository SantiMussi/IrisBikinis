import type { Metadata } from "next";
import { BankForm, ContactForm, OrdersForm, ShippingForm, TextsForm } from "@/components/admin/settings-forms";
import { PageHeader } from "@/components/admin/ui";
import { requireAdmin } from "@/server/auth/session";
import { getSettings } from "@/server/settings";
import { saveSettingsAction } from "./actions";

export const metadata: Metadata = { title: "Configuración" };

const SECTIONS = [
  { id: "bank", label: "Pago" },
  { id: "contact", label: "Contacto" },
  { id: "shipping", label: "Envíos" },
  { id: "orders", label: "Pedidos" },
  { id: "texts", label: "Textos" },
];

export default async function SettingsPage() {
  await requireAdmin();
  const [bank, contact, shipping, orders, texts] = await Promise.all([
    getSettings("bank"),
    getSettings("contact"),
    getSettings("shipping"),
    getSettings("orders"),
    getSettings("texts"),
  ]);
  return (
    <div className="flex max-w-4xl flex-col gap-8">
      <PageHeader title="Configuración" />
      <nav aria-label="Secciones" className="flex flex-wrap gap-2">
        {SECTIONS.map((s) => (
          <a key={s.id} href={`#${s.id}`} className="rounded-full border border-linea bg-white px-4 py-2 text-sm hover:border-marea">
            {s.label}
          </a>
        ))}
      </nav>
      <BankForm initial={bank} save={saveSettingsAction} />
      <ContactForm initial={contact} save={saveSettingsAction} />
      <ShippingForm initial={shipping} save={saveSettingsAction} />
      <OrdersForm initial={orders} save={saveSettingsAction} />
      <TextsForm initial={texts} save={saveSettingsAction} />
    </div>
  );
}
