import { route, evaluate, review, ROUTES } from './lib/score.js';
const [leads, labels, sample] = await Promise.all(['data/leads.json', 'data/labels.json', 'data/sample_agent.json'].map((u) => fetch(u).then((r) => r.json())));
const scored = leads.map((l) => ({ lead: l, r: route(l) })).sort((a, b) => b.r.score - a.r.score);
const live = {};
const $ = (s) => document.querySelector(s);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

const ev = evaluate(leads, labels);
const flagged = leads.filter((l) => sample[l.id] && !review(l, sample[l.id].opener).pass).length;
const counts = scored.reduce((a, x) => ((a[x.r.route] = (a[x.r.route] || 0) + 1), a), {});
$('#kpis').innerHTML = [
  [leads.length, 'inbound accounts'],
  [counts.hot || 0, 'sent to an AE within 24h'],
  [`${ev.correct}/${ev.total}`, 'routes match human labels'],
  [flagged, 'agent draft flagged by the reviewer'],
].map(([v, t]) => `<div class="kpi"><b>${v}</b><span>${t}</span></div>`).join('');

function bar(v) { return `<span class="bar"><i style="width:${v * 2}%"></i></span>${v}`; }
$('#rows').innerHTML = scored.map(({ lead: l, r }) => `<tr class="row" data-id="${l.id}"><td class="co"><b>${esc(l.company)}</b><span>${esc(l.contact)} · ${esc(l.role)}</span></td><td class="hide-s">${bar(r.fit.score)}</td><td class="hide-s">${bar(r.intent.score)}</td><td><b>${r.score}</b></td><td><span class="chip ${r.route}">${esc(r.label)}</span></td></tr>`).join('');
document.querySelectorAll('tr.row').forEach((tr) => tr.addEventListener('click', () => show(tr.dataset.id)));

function show(id) {
  document.querySelectorAll('tr.row').forEach((tr) => tr.classList.toggle('on', tr.dataset.id === id));
  const { lead: l, r } = scored.find((x) => x.lead.id === id);
  const out = live[id] || sample[id];
  const rv = out ? (out.review || review(l, out.opener)) : null;
  $('#panel').innerHTML = `
    <div class="muted">${esc(l.industry)} · ${l.employees} employees · ${esc(l.country)}</div>
    <h3>${esc(l.company)}</h3>
    <div class="row2"><span class="chip ${r.route}">${esc(r.label)}</span><span class="muted">Sequence: ${esc(r.sequence)}</span></div>
    <div class="sec"><h4>Fit ${r.fit.score}/50</h4><ul class="r">${r.fit.reasons.map((x) => `<li>${esc(x)}</li>`).join('') || '<li>no ICP signal</li>'}</ul></div>
    <div class="sec"><h4>Intent ${r.intent.score}/50</h4><ul class="r">${r.intent.reasons.map((x) => `<li>${esc(x)}</li>`).join('') || '<li>no buying signal</li>'}</ul></div>
    <div class="sec"><h4>Agent draft ${live[id] ? '(live, ' + esc(live[id].model) + ')' : '(demo mode)'}</h4>
      ${out ? `<div class="out"><b>Why now:</b> ${esc(out.why)}<br><b>Opener:</b> ${esc(out.opener)}</div>
      <div class="rv ${rv.pass ? 'pass' : 'flag'}">${rv.pass ? 'Reviewer: OK to send' : 'Reviewer: needs a human · ' + esc(rv.issues.join('; '))}</div>`
      : '<div class="muted">No outreach for this route.</div>'}
      ${['hot', 'sdr'].includes(r.route) ? '<div class="row2"><button class="ghost" id="regen">Regenerate with Claude</button></div><div class="note" id="regen-note"></div>' : ''}
    </div>`;
  const b = $('#regen');
  if (b) b.addEventListener('click', async () => {
    b.disabled = true; $('#regen-note').textContent = 'Asking the agent…';
    try {
      const res = await fetch('/api/agent', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ lead: l }) });
      const j = await res.json();
      if (!res.ok) { $('#regen-note').textContent = j.error || 'Live mode unavailable.'; b.disabled = false; return; }
      live[id] = j; show(id); $('#regen-note').textContent = `Done in ${j.attempts} attempt(s).`;
    } catch (e) { $('#regen-note').textContent = 'Live mode unavailable here.'; b.disabled = false; }
  });
}
show(scored[0].lead.id);

$('#eval').innerHTML = `<p><b>${ev.correct} of ${ev.total}</b> routes match the label a human would choose (${Math.round(ev.accuracy * 100)}%).</p>
  <table><thead><tr><th>Account</th><th>Router</th><th>Human</th></tr></thead><tbody>${ev.rows.filter((x) => !x.ok).map((x) => `<tr><td>${esc(x.company)}</td><td><span class="chip ${x.predicted}">${ROUTES[x.predicted].label}</span></td><td><span class="chip ${x.expected}">${ROUTES[x.expected].label}</span></td></tr>`).join('')}</tbody></table>
  <p class="note">The disagreement is kept on purpose: an intern at a large retailer is excluded by the rules, while a human would still send the newsletter. It is the kind of case the review loop surfaces for a decision instead of hiding it.</p>`;

$('#hs').addEventListener('click', async () => {
  const pre = $('#hsout'); pre.hidden = false; pre.textContent = 'Sending…';
  try {
    const res = await fetch('/api/hubspot', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ leads }) });
    const j = await res.json();
    pre.textContent = res.status === 501 ? `Demo mode (no HubSpot token on the server). Payload that would be sent:\n\n${JSON.stringify(j.preview, null, 2)}` : JSON.stringify(j, null, 2);
  } catch (e) { pre.textContent = 'API unavailable in this preview.'; }
});
