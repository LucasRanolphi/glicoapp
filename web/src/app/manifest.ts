import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "GlicoApp",
    short_name: "GlicoApp",
    description: "Registro e acompanhamento de glicemia para pacientes e cuidadores.",
    lang: "pt-BR",
    start_url: "/",
    display: "standalone",
    background_color: "#f5f7fa",
    theme_color: "#2456c9",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
