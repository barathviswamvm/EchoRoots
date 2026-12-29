import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Walk with Amma",
    short_name: "Walk with Amma",
    description: "Guided walks and family voice notes in 11 languages.",
    id: "/",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#faf8f2",
    theme_color: "#faf8f2",
    icons: [192, 512].map(size => ({
      src: "/walk-" + size + ".png?v=steps",
      sizes: size + "x" + size,
      type: "image/png",
    })),
  };
}
