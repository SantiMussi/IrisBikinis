import type { Metadata } from "next";
import { requireAdmin } from "@/server/auth/session";

export const metadata: Metadata = { title: "Inicio" };

export default async function AdminHome() {
  const admin = await requireAdmin();
  const firstName = admin.name.split(" ")[0];

  return (
    <div className="flex max-w-4xl flex-col gap-8">
      <header className="flex flex-col gap-2">
        <span className="label text-laguna-honda">Inicio</span>
        <h1 className="font-display text-4xl md:text-5xl">
          Hola, <em className="font-accent text-laguna">{firstName}</em>
        </h1>
      </header>
      <p className="font-light text-marea-suave">
        Acá vas a ver las ventas, los pedidos pendientes de pago y el stock bajo.
      </p>
    </div>
  );
}
