import { StorefrontClient } from "@/components/StorefrontClient";
import { TENANT } from "@/lib/tenant";

// Fully static: no runtime fs access, so it prerenders and serves from the
// Cloudflare edge cache. To enable the hero video, drop public/video/hero.mp4
// and set media.heroVideo in tenants/cooper.json.
export const dynamic = "force-static";

export default function HomePage() {
  return <StorefrontClient hasHeroVideo={Boolean(TENANT.media.heroVideo)} />;
}
