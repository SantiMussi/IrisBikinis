import Link from "next/link";
import { BottomArt } from "@/components/store/art";

export default function NotFound() {
  return (
    <div className="mx-auto flex max-w-xl flex-col items-center gap-6 px-4 py-28 text-center">
      <BottomArt className="ib-float w-32 text-laguna" />
      <h1 className="font-display text-4xl">Esta página se la llevó la marea</h1>
      <p className="font-light text-marea-suave">Puede que el producto ya no esté disponible.</p>
      <Link href="/productos" className="ib-btn label rounded-full bg-laguna-honda px-7 py-4 text-espuma hover:bg-marea">
        Ver la colección
      </Link>
    </div>
  );
}
