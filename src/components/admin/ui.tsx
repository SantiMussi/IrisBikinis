"use client";

import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { useFormStatus } from "react-dom";
import type { ActionResult } from "@/lib/action-result";

export const inputClass =
  "h-11 w-full rounded-xl border border-linea bg-white px-4 text-[15px] outline-none transition placeholder:text-marea-suave/50 focus:border-marea disabled:bg-arena/40";
export const textareaClass =
  "min-h-28 w-full rounded-xl border border-linea bg-white px-4 py-3 text-[15px] leading-relaxed outline-none transition focus:border-marea";

export function Field({
  label,
  htmlFor,
  hint,
  error,
  children,
  className = "",
}: {
  label: string;
  htmlFor?: string;
  hint?: string;
  error?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={`flex flex-col gap-1.5 ${className}`}>
      <label htmlFor={htmlFor} className="text-sm font-medium">
        {label}
      </label>
      {children}
      {error ? (
        <span className="text-sm text-alerta">{error}</span>
      ) : hint ? (
        <span className="text-xs text-marea-suave">{hint}</span>
      ) : null}
    </div>
  );
}

export function Checkbox({ label, ...props }: ComponentProps<"input"> & { label: string }) {
  return (
    <label className="flex cursor-pointer items-center gap-3 text-sm">
      <input type="checkbox" className="size-5 accent-laguna-honda" {...props} />
      {label}
    </label>
  );
}

type Variant = "primary" | "secondary" | "danger" | "ghost";
const buttonVariants: Record<Variant, string> = {
  primary: "bg-laguna-honda text-espuma hover:bg-marea",
  secondary: "border border-marea text-marea hover:bg-arena",
  danger: "border border-alerta/40 text-alerta hover:bg-alerta hover:text-espuma",
  ghost: "text-marea hover:bg-arena",
};

export function buttonClass(variant: Variant = "primary", size: "md" | "sm" = "md") {
  const sizes = size === "sm" ? "h-9 px-4 text-sm" : "h-11 px-6 text-sm";
  return `inline-flex items-center justify-center gap-2 rounded-full font-medium transition disabled:cursor-not-allowed disabled:opacity-50 ${sizes} ${buttonVariants[variant]}`;
}

export function Button({
  variant = "primary",
  size = "md",
  className = "",
  ...props
}: ComponentProps<"button"> & { variant?: Variant; size?: "md" | "sm" }) {
  return <button className={`${buttonClass(variant, size)} ${className}`} {...props} />;
}

export function SubmitButton({
  children,
  pendingText = "Guardando…",
  pending: pendingProp,
  ...props
}: ComponentProps<typeof Button> & { pendingText?: string; pending?: boolean }) {
  const status = useFormStatus();
  const pending = pendingProp ?? status.pending;
  return (
    <Button type="submit" disabled={pending || props.disabled} {...props}>
      {pending ? pendingText : children}
    </Button>
  );
}

export function ButtonLink({ variant = "primary", size = "md", className = "", ...props }: ComponentProps<typeof Link> & { variant?: Variant; size?: "md" | "sm" }) {
  return <Link className={`${buttonClass(variant, size)} ${className}`} {...props} />;
}

export function FormMessage({ state }: { state: ActionResult }) {
  if (state.error) {
    return (
      <p role="alert" className="rounded-xl bg-alerta/10 px-4 py-3 text-sm text-alerta">
        {state.error}
      </p>
    );
  }
  if (state.ok && state.message) {
    return (
      <p role="status" className="rounded-xl bg-laguna-clara/60 px-4 py-3 text-sm text-marea">
        {state.message}
      </p>
    );
  }
  return null;
}

export function Card({ title, description, children, actions }: { title?: string; description?: string; children: ReactNode; actions?: ReactNode }) {
  return (
    <section className="flex flex-col gap-5 rounded-2xl border border-linea bg-espuma p-5 sm:p-7">
      {(title || actions) && (
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex flex-col gap-1">
            {title && <h2 className="font-display text-2xl">{title}</h2>}
            {description && <p className="text-sm text-marea-suave">{description}</p>}
          </div>
          {actions}
        </div>
      )}
      {children}
    </section>
  );
}

export function PageHeader({ eyebrow, title, actions, back }: { eyebrow?: string; title: string; actions?: ReactNode; back?: { href: string; label: string } }) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-4">
      <div className="flex flex-col gap-2">
        {back && (
          <Link href={back.href} className="text-sm text-marea-suave hover:text-marea">
            ← {back.label}
          </Link>
        )}
        {eyebrow && <span className="label text-laguna-honda">{eyebrow}</span>}
        <h1 className="font-display text-3xl md:text-4xl">{title}</h1>
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </header>
  );
}

const badgeTones = {
  green: "bg-laguna-clara text-marea",
  gray: "bg-arena text-marea-suave",
  amber: "bg-concha/50 text-alerta",
  navy: "bg-marea text-espuma",
} as const;

export function Badge({ tone = "gray", children }: { tone?: keyof typeof badgeTones; children: ReactNode }) {
  return <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium ${badgeTones[tone]}`}>{children}</span>;
}
