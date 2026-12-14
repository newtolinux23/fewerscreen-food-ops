import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/tenant";

export const dynamic = "force-static";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/api/", "/ops", "/tv", "/route"] }],
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
