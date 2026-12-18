import { existsSync, readdirSync } from "node:fs";
import type { NextConfig } from "next";

const isGithubPages = process.env.GITHUB_PAGES === "true";

// Build-time only (never runs on the Worker): which dish photos exist, by dish id.
// Drop public/images/menu/<dish-id>.jpg in and rebuild; the card picks it up.
const PHOTO_DIR = "public/images/menu";
const dishPhotos = existsSync(PHOTO_DIR)
  ? readdirSync(PHOTO_DIR).filter((f) => f.endsWith(".jpg")).map((f) => f.slice(0, -4))
  : [];

const nextConfig: NextConfig = {
  env: { DISH_PHOTOS: dishPhotos.join(",") },
  ...(isGithubPages
    ? {
        output: "export",
        basePath: "/fewerscreen-food-ops",
        images: {
          unoptimized: true,
        },
      }
    : {
        images: {
          formats: ["image/avif", "image/webp"],
          deviceSizes: [390, 640, 828, 1080, 1200, 1600],
        },
      }),
};

export default nextConfig;
