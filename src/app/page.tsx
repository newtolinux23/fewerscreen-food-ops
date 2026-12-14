import fs from "node:fs";
import path from "node:path";
import { StorefrontClient } from "@/components/StorefrontClient";

export default function HomePage() {
  // Automatically detect public/video/hero.mp4 on the server so dev/prod never logs a 404 before it's added.
  const hasHeroVideo = fs.existsSync(
    path.join(process.cwd(), "public", "video", "hero.mp4")
  );

  return <StorefrontClient hasHeroVideo={hasHeroVideo} />;
}
