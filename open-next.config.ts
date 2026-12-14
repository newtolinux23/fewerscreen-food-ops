import { defineCloudflareConfig } from "@opennextjs/cloudflare";

// Phase 1: static storefront + two API routes, no ISR, so no incremental cache
// binding is needed. Phase 2 can add an R2/KV incremental cache here.
export default defineCloudflareConfig({});
