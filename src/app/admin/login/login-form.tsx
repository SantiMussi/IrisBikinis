"use client";

import { useActionState } from "react";
import { loginAction, type LoginState } from "./actions";

export function LoginForm({ next }: { next?: string }) {
  const [state, action, pending] = useActionState<LoginState, FormData>(loginAction, {});

  return (
    <form action={action} className="flex flex-col gap-5" noValidate>
      <input type="hidden" name="next" value={next ?? ""} />
      <label className="flex flex-col gap-2" htmlFor="email">
        <span className="label text-marea-suave">Mail</span>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="username"
          required
          defaultValue={state.email}
          className="h-12 rounded-full border border-linea bg-white/70 px-5 text-base outline-none transition focus:border-marea"
        />
      </label>
      <label className="flex flex-col gap-2" htmlFor="password">
        <span className="label text-marea-suave">Contraseña</span>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          className="h-12 rounded-full border border-linea bg-white/70 px-5 text-base outline-none transition focus:border-marea"
        />
      </label>
      <p role="alert" aria-live="polite" className="min-h-5 text-sm text-alerta">
        {state.error}
      </p>
      <button
        type="submit"
        disabled={pending}
        className="label h-14 rounded-full bg-laguna-honda text-espuma transition hover:bg-marea disabled:opacity-60"
      >
        {pending ? "Entrando…" : "Entrar"}
      </button>
    </form>
  );
}
