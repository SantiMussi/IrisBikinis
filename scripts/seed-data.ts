/** Datos iniciales compartidos por el seed y el SQL para phpMyAdmin. */
export const DEFAULT_SETTINGS: Record<string, unknown> = {
  bank: { holder: "", bank: "", cbu: "", alias: "", cuit: "", extraInstructions: "", proofWhatsapp: "" },
  shipping: {
    pickupEnabled: true,
    pickupAddress: "Castelar, Buenos Aires",
    pickupInstructions: "",
    deliveryEnabled: true,
    zones: [
      { id: "caba", name: "CABA", cost: 0 },
      { id: "gba", name: "GBA", cost: 0 },
      { id: "interior", name: "Interior del país", cost: 0 },
    ],
    freeShippingFrom: null,
  },
  orders: { reservationHours: 48, lowStockThreshold: 2 },
  contact: { whatsapp: "", email: "", instagram: "iris.bikiniss", location: "Castelar, Buenos Aires" },
  texts: {
    announcement: ["Envíos a todo el país", "Pagás por transferencia"],
    heroTitle: "Bikinis para tus días de playa",
    heroSubtitle: "Desde Castelar a todo el país.",
  },
};

export const CATEGORIES = [
  { slug: "tops", name: "Tops", position: 1 },
  { slug: "bombachas", name: "Bombachas", position: 2 },
  { slug: "enterizas", name: "Enterizas", position: 3 },
  { slug: "conjuntos", name: "Conjuntos", position: 4 },
];
