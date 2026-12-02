import { z } from "zod";
import { PRODUCT_KINDS, PRODUCT_STATUSES, SET_MODES } from "@/server/db/enums";

const money = z.coerce.number().int("Tiene que ser un número entero").min(0, "No puede ser negativo").max(100_000_000);
const optionalMoney = z.preprocess((v) => (v === "" || v === null || v === undefined ? null : v), money.nullable());
const optionalText = (max: number) =>
  z.preprocess((v) => (typeof v === "string" && v.trim() === "" ? null : v), z.string().trim().max(max).nullable());
const checkbox = z.preprocess((v) => v === "on" || v === "true" || v === true, z.boolean());

export const productSchema = z
  .object({
    name: z.string().trim().min(2, "Poné un nombre").max(160),
    slug: optionalText(160),
    kind: z.enum(PRODUCT_KINDS),
    status: z.enum(PRODUCT_STATUSES),
    setMode: z.preprocess((v) => (v === "" || v == null ? null : v), z.enum(SET_MODES).nullable()),
    price: money,
    compareAtPrice: optionalMoney,
    categoryId: z.preprocess((v) => (v === "" || v == null ? null : v), z.coerce.number().int().positive().nullable()),
    collectionIds: z.array(z.coerce.number().int().positive()).default([]),
    description: optionalText(5000),
    details: optionalText(5000),
    isFeatured: checkbox,
    isNew: checkbox,
    seoTitle: optionalText(160),
    seoDescription: optionalText(300),
  })
  .superRefine((p, ctx) => {
    if (p.compareAtPrice !== null && p.compareAtPrice <= p.price) {
      ctx.addIssue({ code: "custom", path: ["compareAtPrice"], message: "El precio anterior tiene que ser mayor al actual" });
    }
    if (p.kind === "SET" && !p.setMode) {
      ctx.addIssue({ code: "custom", path: ["setMode"], message: "Elegí cómo se arma el conjunto" });
    }
  })
  .transform((p) => ({ ...p, setMode: p.kind === "SET" ? p.setMode : null }));

export type ProductInput = z.infer<typeof productSchema>;

const hex = z.preprocess(
  (v) => (v === "" || v == null ? null : v),
  z.string().regex(/^#[0-9a-fA-F]{6}$/, "Color inválido").nullable(),
);

export const optionsSchema = z
  .array(
    z.object({
      id: z.number().int().positive().optional(),
      name: z.string().trim().min(1, "Nombre de la opción").max(60),
      isColor: z.boolean(),
      values: z
        .array(
          z.object({
            id: z.number().int().positive().optional(),
            label: z.string().trim().min(1, "Valor vacío").max(60),
            swatchHex: hex,
          }),
        )
        .min(1, "Cada opción necesita al menos un valor")
        .max(40),
    }),
  )
  .max(4, "Máximo 4 opciones por producto")
  .superRefine((opts, ctx) => {
    const names = new Set<string>();
    opts.forEach((o, i) => {
      const n = o.name.toLowerCase();
      if (names.has(n)) ctx.addIssue({ code: "custom", path: [i, "name"], message: "Opción repetida" });
      names.add(n);
      const labels = new Set<string>();
      o.values.forEach((v, j) => {
        const l = v.label.toLowerCase();
        if (labels.has(l)) ctx.addIssue({ code: "custom", path: [i, "values", j], message: `"${v.label}" está repetido` });
        labels.add(l);
      });
    });
    const combos = opts.reduce((acc, o) => acc * o.values.length, 1);
    if (combos > 300) ctx.addIssue({ code: "custom", path: [], message: "Demasiadas combinaciones (máximo 300)" });
  });

export type OptionsInput = z.infer<typeof optionsSchema>;

export const variantRowsSchema = z.array(
  z.object({
    id: z.number().int().positive(),
    sku: z.preprocess((v) => (typeof v === "string" && v.trim() === "" ? null : v), z.string().trim().max(64).nullable()),
    priceOverride: z.number().int().min(0).max(100_000_000).nullable(),
    stock: z.number().int().min(0).max(100_000),
    isActive: z.boolean(),
  }),
);

export type VariantRowInput = z.infer<typeof variantRowsSchema>[number];

export const taxonomySchema = z.object({
  name: z.string().trim().min(2, "Poné un nombre").max(120),
  slug: optionalText(120),
  description: optionalText(2000),
  position: z.coerce.number().int().min(0).max(9999).default(0),
  isActive: checkbox,
  isFeatured: checkbox,
});

export const sizeGuideSchema = z
  .object({
    columns: z.array(z.string().trim().max(40)).min(1).max(8),
    rows: z.array(z.array(z.string().trim().max(40))).max(20),
  })
  .nullable();
