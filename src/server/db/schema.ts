import { sql } from "drizzle-orm";
import {
  boolean,
  datetime,
  index,
  int,
  json,
  mysqlEnum,
  mysqlTable,
  primaryKey,
  text,
  varchar,
} from "drizzle-orm/mysql-core";

/** Montos: enteros en pesos (ARS), sin decimales. */

const timestamps = {
  createdAt: datetime("created_at", { mode: "date" })
    .notNull()
    .default(sql`CURRENT_TIMESTAMP`),
  updatedAt: datetime("updated_at", { mode: "date" })
    .notNull()
    .default(sql`CURRENT_TIMESTAMP`)
    .$onUpdate(() => new Date()),
};

/* ───────────── Catálogo ───────────── */

export const categories = mysqlTable("categories", {
  id: int("id").autoincrement().primaryKey(),
  slug: varchar("slug", { length: 120 }).notNull().unique(),
  name: varchar("name", { length: 120 }).notNull(),
  description: text("description"),
  position: int("position").notNull().default(0),
  isActive: boolean("is_active").notNull().default(true),
  ...timestamps,
});

export const collections = mysqlTable("collections", {
  id: int("id").autoincrement().primaryKey(),
  slug: varchar("slug", { length: 120 }).notNull().unique(),
  name: varchar("name", { length: 120 }).notNull(),
  description: text("description"),
  imagePath: varchar("image_path", { length: 255 }),
  position: int("position").notNull().default(0),
  isFeatured: boolean("is_featured").notNull().default(false),
  isActive: boolean("is_active").notNull().default(true),
  ...timestamps,
});

export const PRODUCT_KINDS = ["TOP", "BOTTOM", "ONE_PIECE", "SET", "OTHER"] as const;
export const PRODUCT_STATUSES = ["DRAFT", "ACTIVE", "ARCHIVED"] as const;
/** OWN_STOCK: el conjunto tiene variantes y stock propios. COMPOSED: se arma con partes. */
export const SET_MODES = ["OWN_STOCK", "COMPOSED"] as const;

export const products = mysqlTable(
  "products",
  {
    id: int("id").autoincrement().primaryKey(),
    slug: varchar("slug", { length: 160 }).notNull().unique(),
    name: varchar("name", { length: 160 }).notNull(),
    kind: mysqlEnum("kind", PRODUCT_KINDS).notNull(),
    status: mysqlEnum("status", PRODUCT_STATUSES).notNull().default("DRAFT"),
    setMode: mysqlEnum("set_mode", SET_MODES),
    description: text("description"),
    details: text("details"),
    price: int("price").notNull(),
    compareAtPrice: int("compare_at_price"),
    categoryId: int("category_id").references(() => categories.id, { onDelete: "set null" }),
    isFeatured: boolean("is_featured").notNull().default(false),
    isNew: boolean("is_new").notNull().default(false),
    /** Tabla libre: { columns: string[], rows: string[][] } */
    sizeGuide: json("size_guide").$type<{ columns: string[]; rows: string[][] } | null>(),
    seoTitle: varchar("seo_title", { length: 160 }),
    seoDescription: varchar("seo_description", { length: 300 }),
    position: int("position").notNull().default(0),
    ...timestamps,
  },
  (t) => [index("products_status_idx").on(t.status), index("products_category_idx").on(t.categoryId)],
);

export const productCollections = mysqlTable(
  "product_collections",
  {
    productId: int("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    collectionId: int("collection_id")
      .notNull()
      .references(() => collections.id, { onDelete: "cascade" }),
  },
  (t) => [primaryKey({ columns: [t.productId, t.collectionId] })],
);

/** Ejes libres por producto: "Talle", "Color", "Copa", etc. */
export const productOptions = mysqlTable("product_options", {
  id: int("id").autoincrement().primaryKey(),
  productId: int("product_id")
    .notNull()
    .references(() => products.id, { onDelete: "cascade" }),
  name: varchar("name", { length: 60 }).notNull(),
  /** Si es de color, los valores muestran swatch y pueden tener fotos propias. */
  isColor: boolean("is_color").notNull().default(false),
  position: int("position").notNull().default(0),
});

export const optionValues = mysqlTable("option_values", {
  id: int("id").autoincrement().primaryKey(),
  optionId: int("option_id")
    .notNull()
    .references(() => productOptions.id, { onDelete: "cascade" }),
  label: varchar("label", { length: 60 }).notNull(),
  swatchHex: varchar("swatch_hex", { length: 7 }),
  position: int("position").notNull().default(0),
});

export const variants = mysqlTable(
  "variants",
  {
    id: int("id").autoincrement().primaryKey(),
    productId: int("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    sku: varchar("sku", { length: 64 }).unique(),
    priceOverride: int("price_override"),
    stock: int("stock").notNull().default(0),
    /** Unidades reservadas por pedidos pendientes de pago. Disponible = stock - reserved. */
    reserved: int("reserved").notNull().default(0),
    isActive: boolean("is_active").notNull().default(true),
    position: int("position").notNull().default(0),
  },
  (t) => [index("variants_product_idx").on(t.productId)],
);

export const variantValues = mysqlTable(
  "variant_values",
  {
    variantId: int("variant_id")
      .notNull()
      .references(() => variants.id, { onDelete: "cascade" }),
    optionValueId: int("option_value_id")
      .notNull()
      .references(() => optionValues.id, { onDelete: "cascade" }),
  },
  (t) => [primaryKey({ columns: [t.variantId, t.optionValueId] })],
);

export const productImages = mysqlTable(
  "product_images",
  {
    id: int("id").autoincrement().primaryKey(),
    productId: int("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    /** Foto específica de un color (opcional). */
    optionValueId: int("option_value_id").references(() => optionValues.id, { onDelete: "set null" }),
    path: varchar("path", { length: 255 }).notNull(),
    alt: varchar("alt", { length: 200 }).notNull().default(""),
    width: int("width").notNull(),
    height: int("height").notNull(),
    position: int("position").notNull().default(0),
  },
  (t) => [index("product_images_product_idx").on(t.productId)],
);

/** Conjuntos COMPOSED: qué productos (top, bottom…) lo forman. */
export const setComponents = mysqlTable(
  "set_components",
  {
    setId: int("set_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    componentId: int("component_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    position: int("position").notNull().default(0),
  },
  (t) => [primaryKey({ columns: [t.setId, t.componentId] })],
);

/* ───────────── Pedidos ───────────── */

export const ORDER_STATUSES = [
  "PENDING_PAYMENT",
  "PAID",
  "SHIPPED",
  "DELIVERED",
  "CANCELLED",
  "EXPIRED",
] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const SHIPPING_METHODS = ["DELIVERY", "PICKUP"] as const;

export const orders = mysqlTable(
  "orders",
  {
    id: int("id").autoincrement().primaryKey(),
    number: varchar("number", { length: 20 }).notNull().unique(),
    /** Token para que la clienta vea su pedido y suba el comprobante sin cuenta. */
    accessToken: varchar("access_token", { length: 64 }).notNull(),
    status: mysqlEnum("status", ORDER_STATUSES).notNull().default("PENDING_PAYMENT"),
    customerName: varchar("customer_name", { length: 120 }).notNull(),
    email: varchar("email", { length: 160 }).notNull(),
    phone: varchar("phone", { length: 40 }).notNull(),
    dni: varchar("dni", { length: 20 }),
    shippingMethod: mysqlEnum("shipping_method", SHIPPING_METHODS).notNull(),
    shippingZone: varchar("shipping_zone", { length: 80 }),
    street: varchar("street", { length: 160 }),
    streetNumber: varchar("street_number", { length: 20 }),
    apartment: varchar("apartment", { length: 40 }),
    city: varchar("city", { length: 120 }),
    province: varchar("province", { length: 80 }),
    zip: varchar("zip", { length: 12 }),
    customerNotes: text("customer_notes"),
    subtotal: int("subtotal").notNull(),
    shippingCost: int("shipping_cost").notNull().default(0),
    total: int("total").notNull(),
    paymentProvider: varchar("payment_provider", { length: 30 }).notNull(),
    expiresAt: datetime("expires_at", { mode: "date" }),
    paidAt: datetime("paid_at", { mode: "date" }),
    shippedAt: datetime("shipped_at", { mode: "date" }),
    deliveredAt: datetime("delivered_at", { mode: "date" }),
    cancelledAt: datetime("cancelled_at", { mode: "date" }),
    trackingNumber: varchar("tracking_number", { length: 80 }),
    trackingUrl: varchar("tracking_url", { length: 255 }),
    internalNotes: text("internal_notes"),
    ...timestamps,
  },
  (t) => [
    index("orders_status_idx").on(t.status),
    index("orders_expires_idx").on(t.status, t.expiresAt),
    index("orders_created_idx").on(t.createdAt),
  ],
);

export const orderItems = mysqlTable(
  "order_items",
  {
    id: int("id").autoincrement().primaryKey(),
    orderId: int("order_id")
      .notNull()
      .references(() => orders.id, { onDelete: "cascade" }),
    /** Para conjuntos COMPOSED: la línea del conjunto es el padre y las partes cuelgan de ella. */
    parentId: int("parent_id"),
    productId: int("product_id").references(() => products.id, { onDelete: "set null" }),
    variantId: int("variant_id").references(() => variants.id, { onDelete: "set null" }),
    name: varchar("name", { length: 160 }).notNull(),
    optionsLabel: varchar("options_label", { length: 200 }),
    unitPrice: int("unit_price").notNull(),
    quantity: int("quantity").notNull(),
    lineTotal: int("line_total").notNull(),
  },
  (t) => [index("order_items_order_idx").on(t.orderId)],
);

export const paymentProofs = mysqlTable("payment_proofs", {
  id: int("id").autoincrement().primaryKey(),
  orderId: int("order_id")
    .notNull()
    .references(() => orders.id, { onDelete: "cascade" }),
  path: varchar("path", { length: 255 }).notNull(),
  originalName: varchar("original_name", { length: 200 }).notNull(),
  mime: varchar("mime", { length: 60 }).notNull(),
  size: int("size").notNull(),
  createdAt: timestamps.createdAt,
});

export const orderEvents = mysqlTable(
  "order_events",
  {
    id: int("id").autoincrement().primaryKey(),
    orderId: int("order_id")
      .notNull()
      .references(() => orders.id, { onDelete: "cascade" }),
    fromStatus: mysqlEnum("from_status", ORDER_STATUSES),
    toStatus: mysqlEnum("to_status", ORDER_STATUSES),
    note: text("note"),
    actor: varchar("actor", { length: 60 }).notNull(),
    createdAt: timestamps.createdAt,
  },
  (t) => [index("order_events_order_idx").on(t.orderId)],
);

/* ───────────── Configuración y admin ───────────── */

export const settings = mysqlTable("settings", {
  key: varchar("key", { length: 64 }).primaryKey(),
  value: json("value").notNull(),
  updatedAt: timestamps.updatedAt,
});

export const adminUsers = mysqlTable("admin_users", {
  id: int("id").autoincrement().primaryKey(),
  email: varchar("email", { length: 160 }).notNull().unique(),
  name: varchar("name", { length: 120 }).notNull(),
  passwordHash: varchar("password_hash", { length: 255 }).notNull(),
  lastLoginAt: datetime("last_login_at", { mode: "date" }),
  ...timestamps,
});

export const sessions = mysqlTable(
  "sessions",
  {
    /** SHA-256 del token de la cookie: si se filtra la tabla, no sirve para entrar. */
    id: varchar("id", { length: 64 }).primaryKey(),
    userId: int("user_id")
      .notNull()
      .references(() => adminUsers.id, { onDelete: "cascade" }),
    expiresAt: datetime("expires_at", { mode: "date" }).notNull(),
    ip: varchar("ip", { length: 64 }),
    userAgent: varchar("user_agent", { length: 255 }),
    createdAt: timestamps.createdAt,
  },
  (t) => [index("sessions_user_idx").on(t.userId)],
);

export const rateLimits = mysqlTable("rate_limits", {
  key: varchar("key", { length: 191 }).primaryKey(),
  count: int("count").notNull(),
  resetAt: datetime("reset_at", { mode: "date" }).notNull(),
});
