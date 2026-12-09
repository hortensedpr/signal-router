// Transparent lead scoring and routing: ICP fit + intent signals.
export const ICP = {
  industries: ['B2B SaaS', 'Fintech', 'Insurtech', 'Cybersecurity', 'Healthtech'],
  buyerRoles: [/revops/i, /head of (sales|growth|revops)/i, /vp sales/i, /cfo|director of finance/i, /cto/i],
  influencerRoles: [/manager/i, /analyst/i, /founder|owner/i],
  excludeRoles: [/recruit/i, /intern/i],
};

export const ROUTES = {
  hot: { label: 'AE call within 24h', sequence: 'Hot inbound' },
  sdr: { label: 'SDR sequence', sequence: 'Use-case nurture (5 steps)' },
  nurture: { label: 'Marketing nurture', sequence: 'Case-study drip' },
  newsletter: { label: 'Newsletter only', sequence: 'Monthly newsletter' },
  exclude: { label: 'Exclude', sequence: 'No outreach (job-seeker or non-buyer signal)' },
};

export function fitScore(l) {
  const r = [];
  let s = 0;
  if (l.employees >= 50 && l.employees <= 1500) { s += 20; r.push(`${l.employees} employees, in ICP range`); }
  else if (l.employees >= 20 && l.employees <= 5000) { s += 10; r.push(`${l.employees} employees, near ICP range`); }
  if (ICP.industries.includes(l.industry)) { s += 15; r.push(`${l.industry} is an ICP industry`); }
  if (ICP.buyerRoles.some((re) => re.test(l.role))) { s += 15; r.push(`${l.role} is a buyer role`); }
  else if (ICP.influencerRoles.some((re) => re.test(l.role))) { s += 6; r.push(`${l.role} can influence`); }
  return { score: Math.min(50, s), reasons: r };
}

export function intentScore(l) {
  const r = [];
  let s = 0;
  const p = new Set(l.pages);
  if (l.source === 'demo_request') { s += 25; r.push('requested a demo'); }
  if (p.has('pricing')) { s += 12; r.push('viewed pricing'); }
  if (p.has('docs') || p.has('integrations')) { s += 8; r.push('read docs or integrations'); }
  if (p.has('case-studies')) { s += 6; r.push('read case studies'); }
  if (l.visits7d >= 3) { s += 6; r.push(`${l.visits7d} visits in 7 days`); }
  if (l.lastSeenDays <= 2) { s += 4; r.push(`seen ${l.lastSeenDays === 0 ? 'today' : l.lastSeenDays + 'd ago'}`); }
  return { score: Math.min(50, s), reasons: r };
}

export function route(l) {
  const fit = fitScore(l), intent = intentScore(l);
  const score = fit.score + intent.score;
  const onlyCareers = l.pages.every((x) => x === 'careers' || x === 'blog') && l.pages.includes('careers');
  let r;
  if (onlyCareers || ICP.excludeRoles.some((re) => re.test(l.role)) && intent.score < 20) r = 'exclude';
  else if ((score >= 75 && intent.score >= 30) || (l.source === 'demo_request' && fit.score >= 35)) r = 'hot';
  else if (score >= 45 && fit.score >= 25) r = 'sdr';
  else if (score >= 20 && fit.score >= 15) r = 'nurture';
  else r = 'newsletter';
  return { id: l.id, score, fit, intent, route: r, ...ROUTES[r] };
}

export function evaluate(leads, labels) {
  const rows = leads.map((l) => { const out = route(l); return { id: l.id, company: l.company, predicted: out.route, expected: labels[l.id], ok: out.route === labels[l.id] }; });
  const correct = rows.filter((x) => x.ok).length;
  return { accuracy: correct / rows.length, correct, total: rows.length, rows };
}

// Deterministic reviewer for agent-written openers: grounded, short, no invented numbers.
export function review(lead, text) {
  const issues = [];
  const words = text.trim().split(/\s+/).length;
  if (words > 35) issues.push(`too long (${words} words, max 35)`);
  const signals = ['pricing', 'demo', 'docs', 'integration', 'case stud', lead.company.toLowerCase(), lead.industry.toLowerCase()];
  if (!signals.some((s) => text.toLowerCase().includes(s))) issues.push('does not reference a real signal from the data');
  const nums = text.match(/\d[\d,.]*/g) || [];
  const known = [String(lead.employees), String(lead.visits7d)];
  nums.forEach((n) => { if (!known.includes(n.replace(/[,.]$/, ''))) issues.push(`number "${n}" is not in the data`); });
  if (/guarantee|best in the world|100%/i.test(text)) issues.push('overclaiming language');
  return { pass: issues.length === 0, issues };
}
