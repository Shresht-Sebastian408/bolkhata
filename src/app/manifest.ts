import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "BolKhata",
    short_name: "BolKhata",
    description: "Bolo, khata ban gaya. A voice-first credit ledger for kirana shops.",
    start_url: "/home",
    display: "standalone",
    theme_color: "#a8321f",
    background_color: "#fdf8ee",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
    ],
  };
}
