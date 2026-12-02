"use client";

import Link from "next/link";
import { useEffect } from "react";
import { StarfishArt } from "@/components/store/art";

export default function StoreError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);
  return (
    <div className="mx-auto flex max-w-xl flex-col items-center gap-6 px-4 py-28 text-center">
      <StarfishArt className="ib-float size-20 text-laguna" />
      <h1 className="font-display text-4xl">Se nos fue una ola</h1>
      <p className="font-light text-marea-suave">Algo falló al cargar esta página. Probá de nuevo en un ratito.</p>
      <div className="flex flex-wrap justify-center gap-3">
        <button type="button" onClick={reset} className="ib-btn label rounded-full bg-laguna-honda px-7 py-4 text-espuma hover:bg-marea">
          Reintentar
        </button>
        <Link href="/" className="ib-btn label rounded-full border border-marea px-7 py-4 hover:bg-marea hover:text-espuma">
          Ir al inicio
        </Link>
      </div>
    </div>
  );
}
