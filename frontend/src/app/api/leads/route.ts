import { NextResponse } from 'next/server';

// POST /api/leads
// 1. Saves the lead to the Django backend (source of truth).
// 2. If that succeeds, emails a new-lead alert via Resend.
// The alert is best-effort: an email failure never fails the visitor's submission.

const BACKEND = (process.env.BACKEND_API_URL || process.env.NEXT_PUBLIC_API_URL ||
  'https://scsfunnelsystem-production.up.railway.app/api/')
  .replace(/\\n/g, '')
  .trim()
  .replace(/\/?$/, '/');

type Question = { id: number; text: string };
type BranchInfo = {
  name?: string;
  label?: string;
  assessment?: { title?: string; questions?: Question[] } | null;
};

const esc = (s: unknown) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));

import { CONSENT_TEXT, CONSENT_VERSION } from '@/lib/consent';

const SLUG_RE = /^[a-z0-9-]{1,100}$/;
const ATTR_KEYS = [
  'utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term',
  'gclid', 'fbclid', 'msclkid', 'li_fat_id', 'ttclid',
  'landing_url', 'referrer', 'first_seen_at',
];

// Keep only known attribution keys, as short strings.
function cleanAttribution(raw: unknown): Record<string, string> {
  const out: Record<string, string> = {};
  if (!raw || typeof raw !== 'object') return out;
  for (const k of ATTR_KEYS) {
    const v = (raw as Record<string, unknown>)[k];
    if (typeof v === 'string' && v) out[k] = v.slice(0, 500);
  }
  return out;
}

// Best-effort per-instance rate limit (serverless instances don't share memory;
// Django also throttles). 5 submissions per IP per 10 minutes.
const WINDOW_MS = 10 * 60 * 1000;
const MAX_PER_WINDOW = 5;
const hits = new Map<string, number[]>();
function rateLimited(ip: string): boolean {
  const now = Date.now();
  const recent = (hits.get(ip) || []).filter((t) => now - t < WINDOW_MS);
  recent.push(now);
  hits.set(ip, recent);
  if (hits.size > 5000) hits.clear();
  return recent.length > MAX_PER_WINDOW;
}

async function sendAlert(
  lead: Record<string, unknown>,
  campaignSlug: string,
  branchSlug: string,
  opts: { unsaved?: boolean } = {},
) {
  const key = process.env.RESEND_API_KEY;
  const to = (process.env.LEAD_ALERT_EMAILS || '').split(',').map((s) => s.trim()).filter(Boolean);
  if (!key || to.length === 0) {
    console.warn('Lead alert skipped: RESEND_API_KEY or LEAD_ALERT_EMAILS not set');
    if (opts.unsaved) throw new Error('No alert channel configured for unsaved lead');
    return;
  }

  let branch: BranchInfo = {};
  let campaignName = campaignSlug;
  try {
    const [b, c] = await Promise.all([
      fetch(`${BACKEND}campaigns/${campaignSlug}/branches/${branchSlug}/`, { signal: AbortSignal.timeout(4000) }).then((r) => (r.ok ? r.json() : {})),
      fetch(`${BACKEND}campaigns/${campaignSlug}/`, { signal: AbortSignal.timeout(4000) }).then((r) => (r.ok ? r.json() : {})),
    ]);
    branch = b || {};
    campaignName = (c as { name?: string })?.name || campaignSlug;
  } catch (e) {
    console.error('Lead alert: could not load branch details', e);
  }

  const qText = new Map((branch.assessment?.questions || []).map((q) => [q.id, q.text]));
  const responses = (lead.responses as { question: number; answer: string }[]) || [];
  const name = `${lead.first_name ?? ''} ${lead.last_name ?? ''}`.trim();
  const path = branch.name || branchSlug;
  const action = lead.cta_type === 'schedule' ? 'Booked a call' : lead.cta_type === 'assessment' ? 'Completed the assessment' : String(lead.cta_type || '');

  const answersHtml = responses.length
    ? `<h3 style="margin:24px 0 8px;font-size:15px">Answers${branch.assessment?.title ? ` — ${esc(branch.assessment.title)}` : ''}</h3>
       <table cellpadding="0" cellspacing="0" style="width:100%;border-collapse:collapse">${responses
         .map((r) => `<tr><td style="padding:8px 0;border-top:1px solid #e3e8e6">
           <div style="color:#5b6b66;font-size:13px">${esc(qText.get(r.question) || `Question ${r.question}`)}</div>
           <div style="font-size:15px;font-weight:600;color:#0c2b22">${esc(r.answer) || '—'}</div></td></tr>`)
         .join('')}</table>`
    : '';

  const attribution = (lead.attribution as Record<string, string>) || {};
  const attrRows = Object.entries(attribution);
  const sourceLabel = attribution.utm_source
    ? [attribution.utm_source, attribution.utm_medium, attribution.utm_campaign].filter(Boolean).join(' / ')
    : attribution.gclid ? 'Google Ads (gclid)'
    : attribution.fbclid ? 'Meta (fbclid)'
    : attribution.referrer ? `Referral: ${attribution.referrer}`
    : 'Direct / unknown';
  const attrHtml = `<h3 style="margin:24px 0 8px;font-size:15px">Source</h3>
    <p style="margin:0 0 6px;font-size:15px;font-weight:600">${esc(sourceLabel)}</p>
    ${attrRows.length ? `<p style="margin:0;font-size:12px;color:#5b6b66">${attrRows.map(([k, v]) => `${esc(k)}: ${esc(v)}`).join('<br>')}</p>` : ''}`;
  const unsavedBanner = opts.unsaved
    ? `<p style="margin:0 0 16px;padding:10px 12px;background:#fdecea;border:1px solid #f5c2bd;border-radius:6px;color:#8a1c12;font-size:14px"><b>Not saved to the database.</b> The backend was unavailable when this lead came in — this email is the only record. Please add it manually.</p>`
    : '';

  const html = `<div style="font-family:Arial,Helvetica,sans-serif;max-width:560px;margin:0 auto;color:#0c2b22">
    ${unsavedBanner}
    <p style="text-transform:uppercase;letter-spacing:.18em;font-size:11px;color:#0b7f60;margin:0 0 6px">New lead · ${esc(campaignName)}</p>
    <h2 style="margin:0 0 4px;font-size:22px">${esc(name) || 'New lead'}</h2>
    <p style="margin:0 0 16px;color:#5b6b66">${esc(path)} · ${esc(action)}</p>
    <p style="margin:0;font-size:15px"><b>Email:</b> <a href="mailto:${esc(lead.email)}">${esc(lead.email)}</a></p>
    ${lead.phone ? `<p style="margin:4px 0 0;font-size:15px"><b>Phone:</b> <a href="tel:${esc(lead.phone)}">${esc(lead.phone)}</a></p>` : ''}
    ${answersHtml}
    ${attrHtml}
    <p style="margin:16px 0 0;font-size:12px;color:#5b6b66">Contact consent: <b>${lead.contact_consent === true ? 'Yes' : 'No'}</b> — phone, text &amp; email (wording ${esc(String(lead.consent_version || ''))})</p>
    <p style="margin:28px 0 0;font-size:12px;color:#8a9893">Sent by unlockthenextstep.com · Reply to this email to reach ${esc(lead.first_name) || 'the lead'} directly.</p>
  </div>`;

  const text = [
    `New lead — ${campaignName}`,
    `${name} · ${path} · ${action}`,
    `Email: ${lead.email}`,
    lead.phone ? `Phone: ${lead.phone}` : '',
    '',
    ...responses.map((r) => `${qText.get(r.question) || `Question ${r.question}`}\n  → ${r.answer}`),
    '',
    `Source: ${sourceLabel}`,
    `Contact consent: ${lead.contact_consent === true ? 'Yes' : 'No'} (phone, text & email; wording ${lead.consent_version || ''})`,
    ...attrRows.map(([k, v]) => `  ${k}: ${v}`),
  ].filter((l) => l !== undefined).join('\n');

  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: process.env.LEAD_ALERT_FROM || 'Unlock The Next Step <leads@unlockthenextstep.com>',
      to,
      reply_to: lead.email,
      subject: `${opts.unsaved ? '⚠️ NOT SAVED — ' : ''}New lead: ${name || lead.email} — ${path}`,
      html,
      text,
    }),
  });
  if (!res.ok) {
    console.error('Lead alert email failed', res.status, await res.text());
    if (opts.unsaved) throw new Error(`Resend failed: ${res.status}`);
  }
}

export async function POST(request: Request) {
  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ detail: 'Invalid JSON' }, { status: 400 });
  }

  const { _campaign_slug, _branch_slug, _hp, attribution, ...rest } = body;

  // Honeypot filled in → almost certainly a bot. Pretend success, store nothing.
  if (typeof _hp === 'string' && _hp.trim()) {
    return NextResponse.json({ ok: true }, { status: 201 });
  }

  const ip = (request.headers.get('x-forwarded-for') || '').split(',')[0].trim() || 'unknown';
  if (rateLimited(ip)) {
    return NextResponse.json({ detail: 'Too many submissions. Please try again later.' }, { status: 429 });
  }

  const campaignSlug = String(_campaign_slug || '');
  const branchSlug = String(_branch_slug || '');
  if (!SLUG_RE.test(campaignSlug) || !SLUG_RE.test(branchSlug)) {
    return NextResponse.json({ detail: 'Invalid campaign or branch.' }, { status: 400 });
  }

  // Consent is required, and the wording on record comes from the server, never the client.
  if (rest.contact_consent !== true) {
    return NextResponse.json({ detail: 'Consent to be contacted is required.' }, { status: 400 });
  }

  const lead: Record<string, unknown> = {
    ...rest,
    contact_consent: true,
    consent_text: CONSENT_TEXT,
    consent_version: CONSENT_VERSION,
    attribution: cleanAttribution(attribution),
  };

  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (process.env.LEAD_INGEST_SECRET) headers['X-Lead-Ingest-Key'] = process.env.LEAD_INGEST_SECRET;

  let upstream: Response | null = null;
  let data: unknown = {};
  for (let attempt = 0; attempt < 2 && !upstream; attempt++) {
    try {
      const res = await fetch(`${BACKEND}leads/`, {
        method: 'POST',
        headers,
        body: JSON.stringify(lead),
        signal: AbortSignal.timeout(8000),
      });
      // Retry once on a backend 5xx (e.g. Railway restarting); 4xx is final.
      if (res.status >= 500 && attempt === 0) continue;
      upstream = res;
      data = await res.json().catch(() => ({}));
    } catch (e) {
      console.error(`Lead save attempt ${attempt + 1} failed`, e);
    }
  }

  // Backend down: never lose the lead — email it flagged as unsaved, and let the visitor through.
  if (!upstream || upstream.status >= 500) {
    try {
      await sendAlert(lead, campaignSlug, branchSlug, { unsaved: true });
      return NextResponse.json({ ok: true, saved: false }, { status: 202 });
    } catch (e) {
      console.error('Lead fallback alert failed', e);
      return NextResponse.json({ detail: 'Submission failed. Please try again.' }, { status: 503 });
    }
  }

  if (upstream.ok) {
    try {
      await sendAlert(lead, campaignSlug, branchSlug);
    } catch (e) {
      console.error('Lead alert error', e);
    }
  }

  return NextResponse.json(data, { status: upstream.status });
}
