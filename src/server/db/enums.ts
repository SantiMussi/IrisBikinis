export const PRODUCT_KINDS = ["TOP", "BOTTOM", "ONE_PIECE", "SET", "OTHER"] as const;
export const PRODUCT_STATUSES = ["DRAFT", "ACTIVE", "ARCHIVED"] as const;
/** OWN_STOCK: el conjunto tiene variantes y stock propios. COMPOSED: se arma con partes. */
export const SET_MODES = ["OWN_STOCK", "COMPOSED"] as const;
export const ORDER_STATUSES = ["PENDING_PAYMENT", "PAID", "SHIPPED", "DELIVERED", "CANCELLED", "EXPIRED"] as const;
export const SHIPPING_METHODS = ["DELIVERY", "PICKUP"] as const;

export type ProductKind = (typeof PRODUCT_KINDS)[number];
export type ProductStatus = (typeof PRODUCT_STATUSES)[number];
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const KIND_LABELS: Record<ProductKind, string> = {
  TOP: "Top",
  BOTTOM: "Bombacha",
  ONE_PIECE: "Enteriza",
  SET: "Conjunto",
  OTHER: "Otro",
};
export const STATUS_LABELS: Record<ProductStatus, string> = {
  DRAFT: "Borrador",
  ACTIVE: "Publicado",
  ARCHIVED: "Archivado",
};

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  PENDING_PAYMENT: "Pendiente de pago",
  PAID: "Pagado",
  SHIPPED: "Enviado",
  DELIVERED: "Entregado",
  CANCELLED: "Cancelado",
  EXPIRED: "Vencido",
};
