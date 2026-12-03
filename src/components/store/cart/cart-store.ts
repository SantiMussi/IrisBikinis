"use client";

import { useSyncExternalStore } from "react";

/**
 * Carrito en el navegador (localStorage). Los precios guardados acá son solo para mostrar:
 * en el checkout el servidor recalcula todo desde la base.
 */

export type CartPart = { productId: number; variantId: number; label: string };
export type CartLine = {
  key: string;
  productId: number;
  slug: string;
  name: string;
  kind: string;
  image: string | null;
  unitPrice: number;
  quantity: number;
  maxQuantity: number;
  parts: CartPart[];
};

type State = { lines: CartLine[]; open: boolean; lastAddedKey: string | null };

const KEY = "iris-cart-v1";
const MAX_PER_LINE = 10;
const EMPTY: State = { lines: [], open: false, lastAddedKey: null };

let state: State = EMPTY;
let loaded = false;
const listeners = new Set<() => void>();

function load() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  try {
    const raw = window.localStorage.getItem(KEY);
    const lines = raw ? (JSON.parse(raw) as CartLine[]) : [];
    if (Array.isArray(lines)) state = { ...state, lines: lines.filter((l) => l && typeof l.key === "string" && l.quantity > 0) };
  } catch {
    // localStorage puede no estar disponible (modo privado): el carrito vive solo en memoria.
  }
  window.addEventListener("storage", (e) => {
    if (e.key !== KEY) return;
    loaded = false;
    load();
    emit();
  });
}

function emit() {
  for (const l of listeners) l();
}

function set(next: Partial<State>, persist = true) {
  state = { ...state, ...next };
  if (persist) {
    try {
      window.localStorage.setItem(KEY, JSON.stringify(state.lines));
    } catch {
      /* sin persistencia */
    }
  }
  emit();
}

export const lineKey = (productId: number, parts: { variantId: number }[]) => `${productId}:${parts.map((p) => p.variantId).join("-")}`;

export const cart = {
  add(line: Omit<CartLine, "key" | "quantity">, quantity = 1, opts: { open?: boolean } = {}) {
    load();
    const key = lineKey(line.productId, line.parts);
    const cap = Math.min(line.maxQuantity, MAX_PER_LINE);
    const existing = state.lines.find((l) => l.key === key);
    const lines = existing
      ? state.lines.map((l) => (l.key === key ? { ...l, ...line, quantity: Math.min(l.quantity + quantity, cap) } : l))
      : [...state.lines, { ...line, key, quantity: Math.min(quantity, cap) }];
    set({ lines, open: opts.open ?? true, lastAddedKey: key });
  },
  setQuantity(key: string, quantity: number) {
    const lines = state.lines
      .map((l) => (l.key === key ? { ...l, quantity: Math.max(0, Math.min(quantity, Math.min(l.maxQuantity, MAX_PER_LINE))) } : l))
      .filter((l) => l.quantity > 0);
    set({ lines });
  },
  remove(key: string) {
    set({ lines: state.lines.filter((l) => l.key !== key) });
  },
  clear() {
    set({ lines: [] });
  },
  open() {
    set({ open: true }, false);
  },
  close() {
    set({ open: false, lastAddedKey: null }, false);
  },
};

function subscribe(fn: () => void) {
  load();
  listeners.add(fn);
  // Al montar en el cliente, avisar que se cargó lo guardado.
  queueMicrotask(fn);
  return () => listeners.delete(fn);
}

export function useCart() {
  const s = useSyncExternalStore(subscribe, () => state, () => EMPTY);
  const count = s.lines.reduce((acc, l) => acc + l.quantity, 0);
  const subtotal = s.lines.reduce((acc, l) => acc + l.unitPrice * l.quantity, 0);
  return { ...s, count, subtotal };
}
