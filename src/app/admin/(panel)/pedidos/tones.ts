import type { OrderStatus } from "@/server/db/enums";

export const TONES: Record<OrderStatus, "green" | "gray" | "amber" | "navy"> = {
  PENDING_PAYMENT: "amber",
  PAID: "green",
  SHIPPED: "navy",
  DELIVERED: "gray",
  CANCELLED: "gray",
  EXPIRED: "gray",
};
