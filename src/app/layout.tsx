import type { Metadata, Viewport } from "next";
import { cormorant, jost, marcellus } from "./fonts";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.APP_URL ?? "http://localhost:3000"),
  title: { default: "Iris Bikinis · Bikinis para tus días de playa", template: "%s · Iris Bikinis" },
  description: "Bikinis y enterizas por partes: elegís tu talle arriba y abajo. Desde Castelar, con envíos a todo el país.",
};

export const viewport: Viewport = {
  themeColor: "#faf9f3",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="es-AR" className={`${marcellus.variable} ${cormorant.variable} ${jost.variable}`}>
      <body>{children}</body>
    </html>
  );
}
