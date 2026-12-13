import type { Metadata, Viewport } from "next";
import { Kalam, Mukta, Rozha_One } from "next/font/google";
import "./globals.css";

const display = Rozha_One({ variable: "--font-rozha", weight: "400", subsets: ["latin", "devanagari"] });
const body = Mukta({ variable: "--font-mukta", weight: ["400", "500", "700"], subsets: ["latin", "devanagari"] });
const hand = Kalam({ variable: "--font-kalam", weight: ["400", "700"], subsets: ["latin", "devanagari"] });

export const metadata: Metadata = {
  title: "BolKhata: bolo, khata ban gaya",
  description: "A voice-first credit ledger for kirana shops. Speak in Hindi, Hinglish, Tamil or English.",
};

export const viewport: Viewport = { themeColor: "#4a0a10" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable} ${hand.variable} h-full antialiased`}>
      <body className="min-h-full font-sans">{children}</body>
    </html>
  );
}
