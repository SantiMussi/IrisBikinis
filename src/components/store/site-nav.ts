export const MAIN_NAV = [
  { href: "/productos", label: "Bikinis" },
  { href: "/categoria/enterizas", label: "Enterizas" },
  { href: "/productos?tipo=SET", label: "Armá tu conjunto" },
  { href: "/nosotros", label: "Nosotros" },
] as const;

export const HELP_LINKS = [
  { href: "/preguntas-frecuentes", label: "Preguntas frecuentes" },
  { href: "/envios-y-cambios", label: "Envíos y cambios" },
  { href: "/guia-de-talles", label: "Guía de talles" },
  { href: "/contacto", label: "Contacto" },
] as const;

export const LEGAL_LINKS = [
  { href: "/terminos", label: "Términos y condiciones" },
  { href: "/privacidad", label: "Privacidad" },
] as const;

/** Enlace a la ventanilla de Defensa del Consumidor que exigen las normas de comercio electrónico (confirmar vigencia con asesoría). */
export const CONSUMER_DEFENSE_URL = "https://www.argentina.gob.ar/produccion/defensadelconsumidor/formulario";
