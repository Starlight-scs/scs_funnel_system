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

async function sendAlert(lead: Record<string, unknown>, campaignSlug: string, branchSlug: string) {
  const key = process.env.RESEND_API_KEY;
  const to = (process.env.LEAD_ALERT_EMAILS || '').split(',').map((s) => s.trim()).filter(Boolean);
  if (!key || to.length === 0) {
    console.warn('Lead alert skipped: RESEND_API_KEY or LEAD_ALERT_EMAILS not set');
    return;
  }

  let branch: BranchInfo = {};
  let campaignName = campaignSlug;
  try {
    const [b, c] = await Promise.all([
      fetch(`${BACKEND}campaigns/${campaignSlug}/branches/${branchSlug}/`).then((r) => (r.ok ? r.json() : {})),
      fetch(`${BACKEND}campaigns/${campaignSlug}/`).then((r) => (r.ok ? r.json() : {})),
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

  const html = `<div style="font-family:Arial,Helvetica,sans-serif;max-width:560px;margin:0 auto;color:#0c2b22">
    <p style="text-transform:uppercase;letter-spacing:.18em;font-size:11px;color:#0b7f60;margin:0 0 6px">New lead · ${esc(campaignName)}</p>
    <h2 style="margin:0 0 4px;font-size:22px">${esc(name) || 'New lead'}</h2>
    <p style="margin:0 0 16px;color:#5b6b66">${esc(path)} · ${esc(action)}</p>
    <p style="margin:0;font-size:15px"><b>Email:</b> <a href="mailto:${esc(lead.email)}">${esc(lead.email)}</a></p>
    ${lead.phone ? `<p style="margin:4px 0 0;font-size:15px"><b>Phone:</b> <a href="tel:${esc(lead.phone)}">${esc(lead.phone)}</a></p>` : ''}
    ${answersHtml}
    <p style="margin:28px 0 0;font-size:12px;color:#8a9893">Sent by unlockthenextstep.com · Reply to this email to reach ${esc(lead.first_name) || 'the lead'} directly.</p>
  </div>`;

  const text = [
    `New lead — ${campaignName}`,
    `${name} · ${path} · ${action}`,
    `Email: ${lead.email}`,
    lead.phone ? `Phone: ${lead.phone}` : '',
    '',
    ...responses.map((r) => `${qText.get(r.question) || `Question ${r.question}`}\n  → ${r.answer}`),
  ].filter((l) => l !== undefined).join('\n');

  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: process.env.LEAD_ALERT_FROM || 'Unlock The Next Step <leads@unlockthenextstep.com>',
      to,
      reply_to: lead.email,
      subject: `New lead: ${name || lead.email} — ${path}`,
      html,
      text,
    }),
  });
  if (!res.ok) console.error('Lead alert email failed', res.status, await res.text());
}

export async function POST(request: Request) {
  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ detail: 'Invalid JSON' }, { status: 400 });
  }

  const { _campaign_slug, _branch_slug, ...lead } = body;

  const upstream = await fetch(`${BACKEND}leads/`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(lead),
  });
  const data = await upstream.json().catch(() => ({}));

  if (upstream.ok) {
    try {
      await sendAlert(lead, String(_campaign_slug || ''), String(_branch_slug || ''));
    } catch (e) {
      console.error('Lead alert error', e);
    }
  }

  return NextResponse.json(data, { status: upstream.status });
}
