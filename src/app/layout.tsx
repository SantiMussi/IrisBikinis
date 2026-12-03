import type { Metadata, Viewport } from "next";
import { caveat, fraunces, jost } from "./fonts";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.APP_URL ?? "http://localhost:3000"),
  title: { default: "Iris Bikinis · Bikinis para tus días de playa", template: "%s · Iris Bikinis" },
  description: "Bikinis y enterizas por partes: elegís tu talle arriba y abajo. Desde Castelar, con envíos a todo el país.",
  applicationName: "Iris Bikinis",
  openGraph: { type: "website", locale: "es_AR", siteName: "Iris Bikinis" },
  twitter: { card: "summary_large_image" },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  themeColor: "#f4faf9",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="es-AR" className={`${fraunces.variable} ${caveat.variable} ${jost.variable}`}>
      <body>{children}</body>
    </html>
  );
}
