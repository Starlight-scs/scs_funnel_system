// First-touch attribution: captured once per browser session on the first page
// a visitor lands on, then attached to every lead they submit.

const KEY = 'utns_attribution';
const PARAMS = [
  'utm_source',
  'utm_medium',
  'utm_campaign',
  'utm_content',
  'utm_term',
  'gclid',
  'fbclid',
  'msclkid',
  'li_fat_id',
  'ttclid',
] as const;

export type Attribution = Partial<Record<(typeof PARAMS)[number] | 'landing_url' | 'referrer' | 'first_seen_at', string>>;

export function captureAttribution() {
  if (typeof window === 'undefined') return;
  try {
    const qs = new URLSearchParams(window.location.search);
    const fromUrl: Attribution = {};
    for (const p of PARAMS) {
      const v = qs.get(p);
      if (v) fromUrl[p] = v.slice(0, 300);
    }
    const existing = readAttribution();
    // Keep first touch, but let a fresh ad click (new UTMs/click IDs) overwrite it.
    if (existing && Object.keys(fromUrl).length === 0) return;
    const referrer = document.referrer && !document.referrer.startsWith(window.location.origin) ? document.referrer : '';
    const data: Attribution = {
      ...fromUrl,
      landing_url: window.location.href.slice(0, 500),
      referrer: (referrer || existing?.referrer || '').slice(0, 500),
      first_seen_at: new Date().toISOString(),
    };
    sessionStorage.setItem(KEY, JSON.stringify(data));
  } catch {
    /* storage blocked — attribution is best-effort */
  }
}

export function readAttribution(): Attribution | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = sessionStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as Attribution) : null;
  } catch {
    return null;
  }
}
