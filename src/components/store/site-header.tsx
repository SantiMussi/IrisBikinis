import Image from "next/image";
import Link from "next/link";
import { storeSettings } from "@/server/store-settings";
import { CartButton } from "./cart/cart-drawer";
import { MobileMenu } from "./mobile-menu";
import { MAIN_NAV } from "./site-nav";

function Announcement({ items }: { items: string[] }) {
  if (!items.length) return null;
  // Se duplica la tira para que la marquesina sea continua (translateX -50%).
  const strip = items.flatMap((t, i) => [t, `·${i}`]);
  return (
    <div className="flex h-9 items-center overflow-hidden bg-marea text-espuma" role="region" aria-label="Novedades de la tienda">
      <p className="sr-only">{items.join(". ")}</p>
      <div className="ib-marquee flex shrink-0 gap-12 pl-6 text-[11px] tracking-[0.3em] whitespace-nowrap uppercase" aria-hidden="true">
        {[0, 1, 2, 3].flatMap((copy) =>
          strip.map((t, i) => <span key={`${copy}-${i}`}>{t.startsWith("·") ? "·" : t}</span>),
        )}
      </div>
    </div>
  );
}

export async function SiteHeader() {
  const [texts, contact] = await Promise.all([storeSettings("texts"), storeSettings("contact")]);
  return (
    <>
      <a href="#contenido" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[60] focus:rounded-full focus:bg-marea focus:px-4 focus:py-2 focus:text-espuma">
        Saltar al contenido
      </a>
      <Announcement items={texts.announcement} />
      <header className="sticky top-0 z-40 border-b border-transparent bg-espuma/90 backdrop-blur-md supports-[backdrop-filter]:bg-espuma/80">
        <div className="mx-auto flex max-w-[1320px] items-center justify-between gap-4 px-4 py-2 sm:px-[clamp(16px,4vw,48px)]">
          <div className="flex flex-1 items-center">
            <MobileMenu instagram={contact.instagram} />
            <nav aria-label="Principal" className="hidden flex-wrap gap-7 text-xs tracking-[0.24em] uppercase md:flex">
              {MAIN_NAV.map((item) => (
                <Link key={item.href} href={item.href} className="ib-underline">
                  {item.label}
                </Link>
              ))}
            </nav>
          </div>
          <Link href="/" aria-label="Iris Bikinis, inicio" className="flex-none">
            <Image src="/brand/logo.png" alt="Iris Bikinis" width={750} height={404} priority className="h-12 w-auto sm:h-16" />
          </Link>
          <div className="flex flex-1 items-center justify-end gap-1">
            <Link href="/productos" aria-label="Ver todos los productos" className="grid size-11 place-items-center rounded-full transition hover:bg-arena">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true">
                <circle cx="11" cy="11" r="7" />
                <path d="M20 20l-4-4" />
              </svg>
            </Link>
            <CartButton />
          </div>
        </div>
      </header>
    </>
  );
}
