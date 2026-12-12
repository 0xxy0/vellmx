/**
 * Cloudflare Pages Function — POST /api/contact
 * Receives the audit form, validates, and sends email via Resend.
 *
 * Required environment variable (Cloudflare Pages → Settings → Environment variables):
 *   RESEND_API_KEY   — from https://resend.com (free tier: 100 emails/day, 3000/month)
 *   CONTACT_TO       — where to deliver leads (e.g. hello@vellmx.com)
 *   CONTACT_FROM     — verified sender on Resend (e.g. leads@vellmx.com)
 *
 * Optional:
 *   TURNSTILE_SECRET — if you enable Cloudflare Turnstile (free bot protection)
 */

export async function onRequestPost({ request, env }) {
  const cors = {
    'Access-Control-Allow-Origin': 'https://vellmx.com',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
  };

  let data;
  try {
    data = await request.json();
  } catch {
    return json({ ok: false, error: 'Invalid JSON' }, 400, cors);
  }

  // ---- Validation (mirror the client side) ----
  const errors = [];
  const clean = (v) => (typeof v === 'string' ? v.trim() : '');
  const name = clean(data.name);
  const email = clean(data.email);
  const company = clean(data.company);
  const industry = clean(data.industry);
  const bottleneck = clean(data.bottleneck);
  const honeypot = clean(data.website);

  if (honeypot) return json({ ok: true }, 200, cors); // silent bot success
  if (name.length < 2) errors.push('name');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) errors.push('email');
  if (company.length < 2) errors.push('company');
  if (!industry) errors.push('industry');
  if (bottleneck.length < 10) errors.push('bottleneck');
  if (errors.length) return json({ ok: false, error: 'Validation failed', fields: errors }, 422, cors);

  // ---- Optional: Cloudflare Turnstile verification ----
  if (env.TURNSTILE_SECRET && data.turnstileToken) {
    const verify = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      body: new URLSearchParams({ secret: env.TURNSTILE_SECRET, response: data.turnstileToken }),
    });
    const out = await verify.json();
    if (!out.success) return json({ ok: false, error: 'Captcha failed' }, 400, cors);
  }

  // ---- Send email via Resend ----
  if (!env.RESEND_API_KEY || !env.CONTACT_TO || !env.CONTACT_FROM) {
    return json({ ok: false, error: 'Email not configured on server' }, 500, cors);
  }

  const subject = `Workflow Audit Request — ${company}`;
  const textBody = [
    'New workflow audit request',
    '-------------------------',
    `Name:        ${name}`,
    `Email:       ${email}`,
    `Company:     ${company}`,
    `Industry:    ${industry}`,
    '',
    'Bottleneck:',
    bottleneck,
    '',
    `Submitted:   ${new Date().toISOString()}`,
    `Source:      ${clean(data.source) || 'vellmx.com'}`,
  ].join('\n');

  const htmlBody = `
    <div style="font-family:-apple-system,Segoe UI,Roboto,sans-serif;max-width:600px;margin:0 auto;color:#111827">
      <h2 style="color:#10b981;margin:0 0 16px">New Workflow Audit Request</h2>
      <table style="border-collapse:collapse;width:100%;font-size:14px">
        <tr><td style="padding:6px 0;color:#6b7280;width:110px">Name</td><td style="padding:6px 0"><strong>${escapeHtml(name)}</strong></td></tr>
        <tr><td style="padding:6px 0;color:#6b7280">Email</td><td style="padding:6px 0"><a href="mailto:${escapeHtml(email)}">${escapeHtml(email)}</a></td></tr>
        <tr><td style="padding:6px 0;color:#6b7280">Company</td><td style="padding:6px 0">${escapeHtml(company)}</td></tr>
        <tr><td style="padding:6px 0;color:#6b7280">Industry</td><td style="padding:6px 0">${escapeHtml(industry)}</td></tr>
      </table>
      <h3 style="margin:24px 0 8px;font-size:15px;color:#111827">Biggest bottleneck</h3>
      <div style="background:#f3f4f6;padding:14px 16px;border-radius:8px;white-space:pre-wrap;font-size:14px">${escapeHtml(bottleneck)}</div>
      <p style="color:#9ca3af;font-size:12px;margin-top:24px">Submitted ${new Date().toISOString()} · Source: ${escapeHtml(clean(data.source) || 'vellmx.com')}</p>
    </div>
  `;

  const resend = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${env.RESEND_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from: env.CONTACT_FROM,
      to: [env.CONTACT_TO],
      reply_to: email,
      subject,
      text: textBody,
      html: htmlBody,
    }),
  });

  if (!resend.ok) {
    const err = await resend.text();
    console.error('Resend error:', resend.status, err);
    return json({ ok: false, error: 'Email delivery failed' }, 502, cors);
  }

  return json({ ok: true }, 200, cors);
}

// Handle CORS preflight (not needed for same-origin, but harmless)
export async function onRequestOptions({ request }) {
  return new Response(null, {
    status: 204,
    headers: {
      'Access-Control-Allow-Origin': 'https://vellmx.com',
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    },
  });
}

function json(obj, status = 200, extra = {}) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: { 'Content-Type': 'application/json', ...extra },
  });
}

function escapeHtml(s) {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}