// Live mode: Claude writes the "why now" and the opener, then the reviewer checks it.
// If the reviewer flags it, the agent gets one retry with the issues as feedback.
// Needs ANTHROPIC_API_KEY in the Vercel project settings; otherwise answers 501 and the UI stays in demo mode.
import { route, review } from '../lib/score.js';

const MODEL = process.env.ANTHROPIC_MODEL || 'claude-sonnet-5-5';

async function ask(lead, scored, feedback) {
  const prompt = [
    'You are a GTM engineer writing for a B2B SaaS sales team.',
    'Using ONLY the data below, return JSON {"why": string, "opener": string}.',
    '"why": one sentence on why to contact now. "opener": first line of an email, max 30 words, must cite one real signal, no numbers that are not in the data, no superlatives.',
    `Lead: ${JSON.stringify(lead)}`,
    `Scoring: fit ${scored.fit.score}/50 (${scored.fit.reasons.join('; ')}), intent ${scored.intent.score}/50 (${scored.intent.reasons.join('; ')}), route ${scored.label}.`,
    feedback ? `Your previous draft was rejected by the reviewer for: ${feedback}. Fix it.` : '',
  ].join('\n');
  const r = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-api-key': process.env.ANTHROPIC_API_KEY, 'anthropic-version': '2023-06-01' },
    body: JSON.stringify({ model: MODEL, max_tokens: 300, messages: [{ role: 'user', content: prompt }] }),
  });
  if (!r.ok) throw new Error(`Anthropic API ${r.status}`);
  const j = await r.json();
  const text = j.content.map((c) => c.text || '').join('');
  const m = text.match(/\{[\s\S]*\}/);
  return JSON.parse(m ? m[0] : text);
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' });
  if (!process.env.ANTHROPIC_API_KEY) return res.status(501).json({ error: 'Live mode is off: no API key configured. The page shows demo outputs.' });
  try {
    const lead = req.body.lead;
    const scored = route(lead);
    let out = await ask(lead, scored);
    let rv = review(lead, out.opener || '');
    let attempts = 1;
    if (!rv.pass) { out = await ask(lead, scored, rv.issues.join('; ')); rv = review(lead, out.opener || ''); attempts = 2; }
    return res.status(200).json({ ...out, review: rv, attempts, model: MODEL });
  } catch (e) {
    return res.status(502).json({ error: String(e.message || e) });
  }
}
