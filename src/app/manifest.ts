import type { MetadataRoute } from "next";
export default function manifest(): MetadataRoute.Manifest {
  return { id: "/", name: "BrandForge", short_name: "BrandForge", description: "Crie o logo do que você quiser.", lang: "pt-BR", start_url: "/", display: "standalone", background_color: "#ffffff", theme_color: "#0b3d2e", categories: ["design", "business"],
    icons: [{ src: "/icons/192.png", sizes: "192x192", type: "image/png" }, { src: "/icons/512.png", sizes: "512x512", type: "image/png" }, { src: "/icons/mask.png", sizes: "512x512", type: "image/png", purpose: "maskable" }],
    shortcuts: [{ name: "Criar logo", url: "/criar" }, { name: "Entrevista", url: "/entrevista" }, { name: "Minhas marcas", url: "/marcas" }] };
}
