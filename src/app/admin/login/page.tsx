import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getSession } from "@/server/auth/session";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Entrar" };
export const dynamic = "force-dynamic";

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  if (await getSession()) redirect("/admin");
  const { next } = await searchParams;

  return (
    <main className="grid min-h-dvh place-items-center bg-arena px-4">
      <div className="w-full max-w-sm rounded-[2px] bg-espuma p-8 shadow-[0_30px_80px_-40px_rgba(28,61,99,0.35)] sm:p-10">
        <div className="mb-8 flex flex-col items-center gap-2 text-center">
          <span className="font-display text-4xl tracking-[0.06em] text-laguna">IRIS</span>
          <span className="label text-marea-suave">Panel de administración</span>
        </div>
        <LoginForm next={next} />
      </div>
    </main>
  );
}
