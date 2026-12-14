import type { MetadataRoute } from "next";

/**
 * Served at /manifest.webmanifest. Lets people install Peeerly from the
 * browser: on iPhone, Safari → Share → Add to Home Screen; on Android, Chrome
 * → Install app. The installed app opens full screen, without browser bars.
 *
 * start_url is "/" because the landing page already sends logged-in users to
 * /dashboard, the same first page the Android app opens.
 */
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "Peeerly",
    short_name: "Peeerly",
    description:
      "Play live quizzes with your class and learn from seniors' real placement experiences.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#f3f6fe",
    theme_color: "#f3f6fe",
    categories: ["education"],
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
        src: "/icons/icon-maskable-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
