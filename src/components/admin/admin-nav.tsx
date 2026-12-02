"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export type NavItem = { href: string; label: string; ready: boolean };

export function AdminNav({ items }: { items: NavItem[] }) {
  const pathname = usePathname();
  return (
    <nav aria-label="Panel" className="flex gap-1 overflow-x-auto md:flex-col">
      {items.map((item) => {
        const active = item.href === "/admin" ? pathname === "/admin" : pathname.startsWith(item.href);
        if (!item.ready) {
          return (
            <span key={item.href} className="whitespace-nowrap rounded-full px-4 py-2.5 text-sm text-marea-suave/60">
              {item.label} <span className="text-xs">· pronto</span>
            </span>
          );
        }
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={`whitespace-nowrap rounded-full px-4 py-2.5 text-sm transition ${
              active ? "bg-marea text-espuma" : "hover:bg-arena"
            }`}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
