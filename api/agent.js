// Live mode: Claude writes the "why now" and the opener, then the reviewer checks it.
// If the reviewer flags it, the agent gets one retry with the issues as feedback.
// Needs ANTHROPIC_API_KEY in the Vercel project settings; otherwise answers 501 and the UI stays in demo mode.
import { readFileSync } from 'node:fs';
import { route, review } from '../lib/score.js';

// Protection de la clé API : seuls les leads de la démo sont acceptés (le texte envoyé par le navigateur est ignoré),
// chaque résultat est gardé en mémoire 6 h, et chaque adresse IP est limitée à 10 appels par heure.
const LEADS = new Map(JSON.parse(readFileSync(new URL('../data/leads.json', import.meta.url), 'utf8')).map((l) => [l.id, l]));
const CACHE = new Map();
const HITS = new Map();
const HOUR = 3600e3;
function allowed(ip) {
  const now = Date.now();
  const list = (HITS.get(ip) || []).filter((t) => now - t < HOUR);
  if (list.length >= 10) { HITS.set(ip, list); return false; }
  list.push(now); HITS.set(ip, list);
  if (HITS.size > 5000) HITS.clear();
  return true;
}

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
  const origin = req.headers.origin;
  if (origin && new URL(origin).host !== req.headers.host) return res.status(403).json({ error: 'Forbidden origin' });
  const lead = LEADS.get(String(req.body?.lead?.id || ''));
  if (!lead) return res.status(400).json({ error: 'Unknown lead: live mode only runs on the demo leads.' });
  const hit = CACHE.get(lead.id);
  if (hit && Date.now() - hit.at < 6 * HOUR) return res.status(200).json(hit.body);
  const ip = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim() || 'unknown';
  if (!allowed(ip)) return res.status(429).json({ error: 'Too many live requests: try again in an hour. The page keeps the demo outputs.' });
  try {
    const scored = route(lead);
    let out = await ask(lead, scored);
    let rv = review(lead, out.opener || '');
    let attempts = 1;
    if (!rv.pass) { out = await ask(lead, scored, rv.issues.join('; ')); rv = review(lead, out.opener || ''); attempts = 2; }
    const body = { ...out, review: rv, attempts, model: MODEL };
    CACHE.set(lead.id, { at: Date.now(), body });
    return res.status(200).json(body);
  } catch (e) {
    return res.status(502).json({ error: 'Live mode unavailable right now.' });
  }
}
