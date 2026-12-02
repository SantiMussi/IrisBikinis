"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useTransition } from "react";

export function SortSelect({ options, value }: { options: Record<string, string>; value: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [pending, start] = useTransition();

  return (
    <label className="flex items-center gap-2 text-sm">
      <span className="label text-[11px] text-marea-suave">Ordenar</span>
      <select
        value={value}
        aria-busy={pending}
        onChange={(e) => {
          const next = new URLSearchParams(params);
          if (e.target.value === "destacados") next.delete("orden");
          else next.set("orden", e.target.value);
          const qs = next.toString();
          start(() => router.push(qs ? `${pathname}?${qs}` : pathname, { scroll: false }));
        }}
        className="rounded-full border border-linea bg-espuma py-2 pr-8 pl-4 text-sm"
      >
        {Object.entries(options).map(([k, label]) => (
          <option key={k} value={k}>
            {label}
          </option>
        ))}
      </select>
    </label>
  );
}
