import type { MetadataRoute } from "next";
import { APP_NAME, APP_TAGLINE } from "@/config/constants";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: APP_NAME,
    short_name: "AI GF Sim",
    description: APP_TAGLINE,
    start_url: "/",
    display: "standalone",
    background_color: "#FFF7F4",
    theme_color: "#3D5B59",
    orientation: "portrait-primary",
    icons: [
      {
        src: "/icons/icon-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
