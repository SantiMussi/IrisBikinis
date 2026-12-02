import { AdminNav, type NavItem } from "@/components/admin/admin-nav";
import { requireAdmin } from "@/server/auth/session";
import { logoutAction } from "../login/actions";

export const dynamic = "force-dynamic";

const NAV: NavItem[] = [
  { href: "/admin", label: "Inicio", ready: true },
  { href: "/admin/pedidos", label: "Pedidos", ready: false },
  { href: "/admin/productos", label: "Productos", ready: false },
  { href: "/admin/categorias", label: "Categorías", ready: false },
  { href: "/admin/colecciones", label: "Colecciones", ready: false },
  { href: "/admin/configuracion", label: "Configuración", ready: false },
];

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const admin = await requireAdmin();

  return (
    <div className="min-h-dvh bg-[#f6f4ec] md:grid md:grid-cols-[240px_1fr]">
      <aside className="flex flex-col gap-6 border-b border-linea bg-espuma p-4 md:sticky md:top-0 md:h-dvh md:border-r md:border-b-0 md:p-6">
        <div className="flex items-center justify-between md:flex-col md:items-start md:gap-1">
          <span className="font-display text-3xl tracking-[0.06em] text-laguna">IRIS</span>
          <span className="label text-[0.65rem] text-marea-suave">Panel</span>
        </div>
        <AdminNav items={NAV} />
        <div className="flex items-center justify-between gap-3 text-sm md:mt-auto md:flex-col md:items-start">
          <span className="text-marea-suave">{admin.name}</span>
          <form action={logoutAction}>
            <button type="submit" className="underline underline-offset-4 hover:text-laguna-honda">
              Cerrar sesión
            </button>
          </form>
        </div>
      </aside>
      <main className="min-w-0 p-4 sm:p-8 lg:p-12">{children}</main>
    </div>
  );
}
