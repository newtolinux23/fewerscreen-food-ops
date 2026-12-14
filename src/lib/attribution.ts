import { TENANT, type AttributionSrc } from "@/lib/tenant";

export interface Attribution {
  src: AttributionSrc | null;
  utm_source: string | null;
  utm_medium: string | null;
  utm_campaign: string | null;
  utm_content: string | null;
  utm_term: string | null;
  click_id: string | null;
  referrer: string | null;
  landing_path: string | null;
  captured_at: string | null;
}

const STORAGE_KEY = `fs_attr_${TENANT.id}`;
const MAX_AGE_MS = 30 * 24 * 60 * 60 * 1000;

export const EMPTY_ATTRIBUTION: Attribution = {
  src: null,
  utm_source: null,
  utm_medium: null,
  utm_campaign: null,
  utm_content: null,
  utm_term: null,
  click_id: null,
  referrer: null,
  landing_path: null,
  captured_at: null,
};

function clean(v: string | null): string | null {
  if (!v) return null;
  const t = v.trim().slice(0, 120);
  return t.length ? t : null;
}

export function normalizeSrc(v: string | null | undefined): AttributionSrc | null {
  const s = (v ?? "").trim().toLowerCase();
  return (TENANT.attribution.srcValues as string[]).includes(s)
    ? (s as AttributionSrc)
    : null;
}

/**
 * Last-touch attribution: a visit carrying ?src= or any utm_* / click id
 * overwrites the stored touch; plain visits keep the previous one for 30 days.
 */
export function captureAttribution(): Attribution {
  if (typeof window === "undefined") return EMPTY_ATTRIBUTION;
  const params = new URLSearchParams(window.location.search);
  const clickKey = TENANT.attribution.clickIdKeys.find((k) => params.get(k));
  const incoming: Attribution = {
    src: normalizeSrc(params.get("src")),
    utm_source: clean(params.get("utm_source")),
    utm_medium: clean(params.get("utm_medium")),
    utm_campaign: clean(params.get("utm_campaign")),
    utm_content: clean(params.get("utm_content")),
    utm_term: clean(params.get("utm_term")),
    click_id: clickKey ? clean(`${clickKey}:${params.get(clickKey)}`) : null,
    referrer: clean(document.referrer || null),
    landing_path: clean(window.location.pathname),
    captured_at: new Date().toISOString(),
  };
  const hasTouch =
    incoming.src ||
    incoming.utm_source ||
    incoming.utm_campaign ||
    incoming.click_id;

  if (hasTouch) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(incoming));
    } catch {
      /* storage blocked (private mode) — still return the in-memory touch */
    }
    return incoming;
  }
  return getAttribution();
}

export function getAttribution(): Attribution {
  if (typeof window === "undefined") return EMPTY_ATTRIBUTION;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return EMPTY_ATTRIBUTION;
    const parsed = JSON.parse(raw) as Attribution;
    const age = parsed.captured_at ? Date.now() - Date.parse(parsed.captured_at) : Infinity;
    if (!(age < MAX_AGE_MS)) {
      localStorage.removeItem(STORAGE_KEY);
      return EMPTY_ATTRIBUTION;
    }
    return { ...EMPTY_ATTRIBUTION, ...parsed, src: normalizeSrc(parsed.src) };
  } catch {
    return EMPTY_ATTRIBUTION;
  }
}
