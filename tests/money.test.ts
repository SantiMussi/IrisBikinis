import { describe, expect, it } from "vitest";
import { formatARS, parseARS } from "@/lib/money";
import { slugify } from "@/lib/slug";

describe("formatARS", () => {
  it("formatea pesos enteros con separador de miles", () => {
    expect(formatARS(24900)).toMatch(/\$\s?24\.900/);
  });
  it("rechaza montos con decimales", () => {
    expect(() => formatARS(10.5)).toThrow();
  });
});

describe("parseARS", () => {
  it("acepta formatos comunes", () => {
    expect(parseARS("$ 24.900")).toBe(24900);
    expect(parseARS("24900")).toBe(24900);
  });
  it("devuelve null si no hay números", () => {
    expect(parseARS("abc")).toBeNull();
  });
});

describe("slugify", () => {
  it("saca tildes y espacios", () => {
    expect(slugify("Top Caracola Ñandú")).toBe("top-caracola-nandu");
  });
});
