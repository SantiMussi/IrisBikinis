"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { MAIN_NAV } from "./site-nav";

export function MobileMenu({ instagram }: { instagram: string }) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

  // Cerrar al navegar.
  const [lastPath, setLastPath] = useState(pathname);
  if (lastPath !== pathname) {
    setLastPath(pathname);
    setOpen(false);
  }

  useEffect(() => {
    if (!open) return;
    const { overflow } = document.body.style;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = overflow;
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Abrir menú"
        aria-expanded={open}
        className="grid size-11 place-items-center rounded-full hover:bg-arena md:hidden"
      >
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true">
          <path d="M4 8h16M4 16h11" />
        </svg>
      </button>
      {open && (
        <div className="fixed inset-0 z-50 md:hidden" role="dialog" aria-modal="true" aria-label="Menú">
          <div className="absolute inset-0 flex flex-col bg-espuma px-6 pt-5 pb-10 [animation:ib-fade_.3s_ease]">
            <div className="flex justify-end">
              <button type="button" onClick={() => setOpen(false)} aria-label="Cerrar menú" className="grid size-11 place-items-center rounded-full text-3xl hover:bg-arena" autoFocus>
                ×
              </button>
            </div>
            <nav aria-label="Principal" className="mt-8 flex flex-col gap-6">
              {MAIN_NAV.map((item, i) => (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setOpen(false)}
                  className="font-display text-4xl"
                  style={{ animation: `ib-up .6s var(--ease-ola) ${0.06 * i + 0.05}s both` }}
                >
                  {item.label}
                </Link>
              ))}
            </nav>
            <a href={`https://www.instagram.com/${instagram}/`} target="_blank" rel="noopener noreferrer" className="mt-auto font-accent text-3xl text-laguna-honda italic">
              @{instagram}
            </a>
          </div>
        </div>
      )}
    </>
  );
}
