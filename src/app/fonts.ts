import { Caveat, Fraunces, Jost } from "next/font/google";

/** Títulos: Fraunces "soft" (puntas redondeadas, aire retro de surf). */
export const fraunces = Fraunces({
  subsets: ["latin"],
  axes: ["SOFT", "WONK", "opsz"],
  variable: "--font-fraunces",
  display: "swap",
});
/** Palabras destacadas: letra manuscrita, como un cartel de parador. */
export const caveat = Caveat({ subsets: ["latin"], weight: ["500", "600"], variable: "--font-caveat", display: "swap" });
export const jost = Jost({ subsets: ["latin"], weight: ["300", "400", "500"], variable: "--font-jost", display: "swap" });
