import { describe, expect, it } from "vitest";
import { combinations, planVariants, validateStock } from "@/lib/variants";

const talle = { id: 1, values: [{ id: 10 }, { id: 11 }] };
const color = { id: 2, values: [{ id: 20 }, { id: 21 }, { id: 22 }] };

describe("combinations", () => {
  it("sin opciones hay una sola variante", () => {
    expect(combinations([])).toEqual([[]]);
  });
  it("multiplica talles por colores", () => {
    expect(combinations([talle, color])).toHaveLength(6);
  });
  it("una opción sin valores no genera variantes", () => {
    expect(combinations([talle, { id: 3, values: [] }])).toEqual([]);
  });
});

describe("planVariants", () => {
  it("conserva las variantes existentes y crea solo las que faltan", () => {
    const plan = planVariants([talle, color], [{ id: 100, valueIds: [20, 10], reserved: 0 }]);
    expect(plan.keep).toEqual([100]);
    expect(plan.create).toHaveLength(5);
    expect(plan.remove).toEqual([]);
  });
  it("borra variantes de valores eliminados, salvo que tengan reservas", () => {
    const plan = planVariants([talle], [
      { id: 1, valueIds: [10], reserved: 0 },
      { id: 2, valueIds: [99], reserved: 0 },
      { id: 3, valueIds: [98], reserved: 2 },
    ]);
    expect(plan.keep).toEqual([1]);
    expect(plan.remove).toEqual([2]);
    expect(plan.deactivate).toEqual([3]);
    expect(plan.create).toEqual([[11]]);
  });
});

describe("validateStock", () => {
  it("no deja bajar el stock por debajo de lo reservado", () => {
    expect(validateStock(1, 2)).toMatch(/reservadas/);
    expect(validateStock(2, 2)).toBeNull();
    expect(validateStock(-1, 0)).toMatch(/positivo/);
  });
});
