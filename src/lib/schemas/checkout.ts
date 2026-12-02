import { z } from "zod";
import { MAX_LINES, MAX_QTY_PER_LINE } from "@/lib/orders";

const text = (max: number, msg = "Completá este campo.") => z.string().trim().min(1, msg).max(max, "Es demasiado largo.");
const optional = (max: number) => z.string().trim().max(max, "Es demasiado largo.").optional().default("");

export const PROVINCES = [
  "Buenos Aires",
  "CABA",
  "Catamarca",
  "Chaco",
  "Chubut",
  "Córdoba",
  "Corrientes",
  "Entre Ríos",
  "Formosa",
  "Jujuy",
  "La Pampa",
  "La Rioja",
  "Mendoza",
  "Misiones",
  "Neuquén",
  "Río Negro",
  "Salta",
  "San Juan",
  "San Luis",
  "Santa Cruz",
  "Santa Fe",
  "Santiago del Estero",
  "Tierra del Fuego",
  "Tucumán",
] as const;

const lineSchema = z.object({
  productId: z.number().int().positive(),
  variantIds: z.array(z.number().int().positive()).min(1).max(4),
  quantity: z.number().int().min(1).max(MAX_QTY_PER_LINE),
});

export const checkoutSchema = z
  .object({
    customerName: text(120, "Escribí tu nombre y apellido."),
    email: z.string().trim().toLowerCase().max(160).email("Revisá el mail."),
    phone: z
      .string()
      .trim()
      .max(40)
      .refine((v) => v.replace(/\D/g, "").length >= 8, "Revisá el teléfono (con característica)."),
    dni: z
      .string()
      .trim()
      .max(20)
      .refine((v) => v === "" || /^\d{7,9}$/.test(v.replace(/\D/g, "")), "Revisá el DNI.")
      .optional()
      .default(""),
    shippingMethod: z.enum(["DELIVERY", "PICKUP"], { message: "Elegí cómo recibir tu pedido." }),
    shippingZone: z.string().trim().max(40).optional().default(""),
    street: optional(160),
    streetNumber: optional(20),
    apartment: optional(40),
    city: optional(120),
    province: optional(80),
    zip: optional(12),
    notes: optional(500),
    lines: z.array(lineSchema).min(1, "Tu carrito está vacío.").max(MAX_LINES),
  })
  .superRefine((v, ctx) => {
    if (v.shippingMethod !== "DELIVERY") return;
    const required: [keyof typeof v, string][] = [
      ["shippingZone", "Elegí la zona de envío."],
      ["street", "Escribí la calle."],
      ["streetNumber", "Escribí la altura."],
      ["city", "Escribí la localidad."],
      ["province", "Elegí la provincia."],
      ["zip", "Escribí el código postal."],
    ];
    for (const [key, message] of required) {
      if (!String(v[key] ?? "").trim()) ctx.addIssue({ code: "custom", path: [key], message });
    }
    if (v.province && !PROVINCES.includes(v.province as (typeof PROVINCES)[number])) {
      ctx.addIssue({ code: "custom", path: ["province"], message: "Elegí la provincia." });
    }
  });

export type CheckoutInput = z.infer<typeof checkoutSchema>;
