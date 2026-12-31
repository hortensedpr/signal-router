import { route, evaluate, review } from './lib/score.js';
const [leads, labels, sample] = await Promise.all(['data/leads.json', 'data/labels.json', 'data/sample_agent.json'].map((u) => fetch(u).then((r) => r.json())));
const scored = leads.map((l) => ({ lead: l, r: route(l) })).sort((a, b) => b.r.score - a.r.score);
const live = {};
const $ = (s) => document.querySelector(s);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const PORT = 'https://www.hortenseduperray.com/';

const T = {
  en: {
    kick: 'Demo, fictitious companies',
    lead: 'Brief: <em>“route website visitors to sequences by intent”</em>. This tool scores each inbound visitor on ICP fit and buying intent, routes them to the right sequence, lets an AI agent draft the first line, and runs an automatic review before anything reaches the CRM.',
    s1t: '1. Score', s1: 'Fit (size, industry, role) + intent (demo request, pricing, docs, recency), each out of 50.',
    s2t: '2. Route', s2: 'AE call in 24h, SDR sequence, nurture, newsletter or exclude.',
    s3t: '3. Draft + review', s3: 'The agent writes why-now and an opener; a reviewer rejects invented numbers and ungrounded claims.',
    s4t: '4. Eval + sync', s4: 'Routing is checked against human labels in CI, then contacts are upserted to HubSpot.',
    thA: 'Account', thF: 'Fit', thI: 'Intent', thR: 'Route',
    evalT: 'Eval: does the router agree with a human?',
    evalN: 'This eval and the unit tests run on every push with GitHub Actions; the build fails below 85% agreement. Pull requests also get an AI review comment.',
    hsT: 'Sync to HubSpot', hsD: 'Batch upsert of contacts by email, with the lead status set from the route.', hsB: 'Preview / send to HubSpot',
    foot: `Built by <a href="${PORT}?lang=en">Hortense Duperray</a> with AI-assisted coding (Claude). All companies and people are fictitious. Live agent and HubSpot sync turn on when API keys are set on the server; otherwise the page runs in demo mode. <a href="demo.mp4">Watch the 50-second video demo</a>.`,
    k1: 'inbound accounts', k2: 'sent to an AE within 24h', k3: 'routes match human labels', k4: 'agent draft flagged by the reviewer',
    emp: 'employees', seq: 'Sequence:', fit: 'Fit', intent: 'Intent', noFit: 'no ICP signal', noInt: 'no buying signal',
    draft: 'Agent draft', demo: 'demo mode', why: 'Why now:', opener: 'Opener:', ok: 'Reviewer: OK to send', flag: 'Reviewer: needs a human', noOut: 'No outreach for this route.',
    regen: 'Regenerate with Claude', asking: 'Asking the agent…', unavailable: 'Live mode unavailable here.', done: (n) => `Done in ${n} attempt(s).`,
    evalP: (c, t, p) => `<b>${c} of ${t}</b> routes match the label a human would choose (${p}%).`, router: 'Router', human: 'Human',
    evalWhy: 'The disagreement is kept on purpose: an intern at a large retailer is excluded by the rules, while a human would still send the newsletter. It is the kind of case the review loop surfaces for a decision instead of hiding it.',
    sending: 'Sending…', hsDemo: 'Demo mode (no HubSpot token on the server). Payload that would be sent:', apiOff: 'API unavailable in this preview.',
    draftLang: '', liveOff: 'Live mode is off: no API key is configured on the server. The page shows demo outputs.',
    routes: { hot: ['AE call within 24h', 'Hot inbound'], sdr: ['SDR sequence', 'Use-case nurture (5 steps)'], nurture: ['Marketing nurture', 'Case-study drip'], newsletter: ['Newsletter only', 'Monthly newsletter'], exclude: ['Exclude', 'No outreach (job-seeker or non-buyer signal)'] },
  },
  fr: {
    kick: 'Démonstration, entreprises fictives',
    lead: 'Brief : <em>« orienter les visiteurs du site vers des séquences selon leur intention »</em>. L’outil note chaque visiteur entrant sur l’adéquation à la cible (ICP) et l’intention d’achat, l’oriente vers la bonne séquence, fait rédiger la première phrase du message par un agent IA, puis lance une relecture automatique avant que quoi que ce soit n’arrive dans le CRM.',
    s1t: '1. Noter', s1: 'Adéquation (taille, secteur, rôle) + intention (demande de démo, tarifs, documentation, récence), chacune sur 50.',
    s2t: '2. Orienter', s2: 'Appel commercial sous 24 h, séquence SDR, nurturing, newsletter ou exclusion.',
    s3t: '3. Rédiger + relire', s3: 'L’agent écrit le « pourquoi maintenant » et une accroche ; un relecteur rejette les chiffres inventés et les affirmations sans source.',
    s4t: '4. Évaluer + synchroniser', s4: 'L’orientation est comparée à des choix humains dans la CI, puis les contacts sont envoyés dans HubSpot.',
    thA: 'Compte', thF: 'Adéquation', thI: 'Intention', thR: 'Orientation',
    evalT: 'Évaluation : l’outil est-il d’accord avec un humain ?',
    evalN: 'Cette évaluation et les tests tournent à chaque mise à jour du code avec GitHub Actions ; la vérification échoue sous 85 % d’accord. Chaque proposition de modification reçoit aussi une relecture par IA.',
    hsT: 'Synchroniser avec HubSpot', hsD: 'Création ou mise à jour des contacts en lot, par e-mail, avec un statut de lead fixé selon l’orientation.', hsB: 'Aperçu / envoi vers HubSpot',
    foot: `Construit par <a href="${PORT}?lang=fr">Hortense Duperray</a> avec du code assisté par IA (Claude). Toutes les entreprises et personnes sont fictives. L’agent en direct et la synchronisation HubSpot s’activent quand les clés d’API sont configurées sur le serveur ; sinon la page tourne en mode démo. <a href="demo.mp4">Voir la vidéo de démo (50 s)</a>.`,
    k1: 'comptes entrants', k2: 'envoyés à un commercial sous 24 h', k3: 'orientations identiques au choix humain', k4: 'brouillon de l’agent signalé par le relecteur',
    emp: 'salariés', seq: 'Séquence :', fit: 'Adéquation', intent: 'Intention', noFit: 'aucun signal de cible', noInt: 'aucun signal d’achat',
    draft: 'Brouillon de l’agent', demo: 'mode démo', why: 'Pourquoi maintenant :', opener: 'Accroche :', ok: 'Relecteur : OK pour envoi', flag: 'Relecteur : à vérifier par un humain', noOut: 'Pas de prise de contact pour cette orientation.',
    regen: 'Régénérer avec Claude', asking: 'L’agent rédige…', unavailable: 'Mode direct indisponible ici.', done: (n) => `Terminé en ${n} essai(s).`,
    evalP: (c, t, p) => `<b>${c} sur ${t}</b> orientations correspondent au choix qu’aurait fait un humain (${p} %).`, router: 'Outil', human: 'Humain',
    evalWhy: 'Le désaccord est gardé volontairement : une stagiaire d’un grand distributeur est exclue par les règles, alors qu’un humain lui enverrait quand même la newsletter. C’est le type de cas que la boucle de relecture fait remonter pour décision au lieu de le cacher.',
    sending: 'Envoi…', hsDemo: 'Mode démo (pas de jeton HubSpot sur le serveur). Données qui seraient envoyées :', apiOff: 'API indisponible dans cet aperçu.',
    draftLang: ' · rédigé en anglais, comme la prospection', liveOff: 'Mode direct désactivé : aucune clé d’API n’est configurée sur le serveur. La page affiche les sorties de démo.',
    routes: { hot: ['Appel commercial sous 24 h', 'Inbound chaud'], sdr: ['Séquence SDR', 'Nurturing par cas d’usage (5 étapes)'], nurture: ['Nurturing marketing', 'Série d’études de cas'], newsletter: ['Newsletter seulement', 'Newsletter mensuelle'], exclude: ['Exclu', 'Pas de prise de contact (candidat ou non-acheteur)'] },
  },
};

const FR_REASONS = [
  [/^(\d+) employees, in ICP range$/, '$1 salariés, dans la cible'],
  [/^(\d+) employees, near ICP range$/, '$1 salariés, proche de la cible'],
  [/^(.+) is an ICP industry$/, '$1 : secteur cible'],
  [/^(.+) is a buyer role$/, '$1 : rôle décideur'],
  [/^(.+) can influence$/, '$1 : rôle prescripteur'],
  [/^requested a demo$/, 'a demandé une démo'],
  [/^viewed pricing$/, 'a consulté les tarifs'],
  [/^read docs or integrations$/, 'a lu la documentation ou les intégrations'],
  [/^read case studies$/, 'a lu des études de cas'],
  [/^(\d+) visits in 7 days$/, '$1 visites en 7 jours'],
  [/^seen today$/, 'vu aujourd’hui'],
  [/^seen (\d+)d ago$/, 'vu il y a $1 j'],
  [/^too long \((\d+) words, max 35\)$/, 'trop long ($1 mots, 35 max)'],
  [/^does not reference a real signal from the data$/, 'ne cite aucun signal réel des données'],
  [/^number "(.+)" is not in the data$/, 'le chiffre « $1 » n’est pas dans les données'],
  [/^overclaiming language$/, 'promesse exagérée'],
];
let L = 'en';
try { const q = new URLSearchParams(location.search).get('lang'); const st = localStorage.getItem('sr-lang'); L = q === 'fr' || q === 'en' ? q : st === 'fr' ? 'fr' : 'en'; } catch (e) {}
const t = (k) => T[L][k];
const tr = (s) => { if (L === 'en') return s; for (const [re, out] of FR_REASONS) if (re.test(s)) return s.replace(re, out); return s; };
const rl = (r) => t('routes')[r];
let current = scored[0].lead.id;

const ev = evaluate(leads, labels);
const flagged = leads.filter((l) => sample[l.id] && !review(l, sample[l.id].opener).pass).length;
const counts = scored.reduce((a, x) => ((a[x.r.route] = (a[x.r.route] || 0) + 1), a), {});
const bar = (v) => `<span class="bar"><i style="width:${v * 2}%"></i></span>${v}`;

function render() {
  document.documentElement.lang = L;
  const gb = document.querySelector('.top .gd-btn'); if (gb && window.GUIDE_CONF) gb.textContent = window.GUIDE_CONF.label[L];
  document.querySelectorAll('[data-i]').forEach((n) => { n.innerHTML = t(n.dataset.i); });
  document.querySelectorAll('.lg').forEach((b) => b.classList.toggle('on', b.dataset.l === L));
  $('#kpis').innerHTML = [[leads.length, t('k1')], [counts.hot || 0, t('k2')], [`${ev.correct}/${ev.total}`, t('k3')], [flagged, t('k4')]]
    .map(([v, s]) => `<div class="kpi"><b>${v}</b><span>${s}</span></div>`).join('');
  $('#rows').innerHTML = scored.map(({ lead: l, r }) => `<tr class="row" data-id="${l.id}"><td class="co"><b>${esc(l.company)}</b><span>${esc(l.contact)} · ${esc(l.role)}</span></td><td class="hide-s">${bar(r.fit.score)}</td><td class="hide-s">${bar(r.intent.score)}</td><td><b>${r.score}</b></td><td><span class="chip ${r.route}">${esc(rl(r.route)[0])}</span></td></tr>`).join('');
  document.querySelectorAll('tr.row').forEach((tr2) => tr2.addEventListener('click', () => show(tr2.dataset.id)));
  $('#eval').innerHTML = `<p>${t('evalP')(ev.correct, ev.total, Math.round(ev.accuracy * 100))}</p>
    <table><thead><tr><th>${t('thA')}</th><th>${t('router')}</th><th>${t('human')}</th></tr></thead><tbody>${ev.rows.filter((x) => !x.ok).map((x) => `<tr><td>${esc(x.company)}</td><td><span class="chip ${x.predicted}">${rl(x.predicted)[0]}</span></td><td><span class="chip ${x.expected}">${rl(x.expected)[0]}</span></td></tr>`).join('')}</tbody></table>
    <p class="note">${t('evalWhy')}</p>`;
  show(current);
  window.Aiguillage.maj({ L, scored, t, tr, rl, show, brouillon: (id) => !!(live[id] || sample[id]) });
}

function show(id) {
  current = id;
  document.querySelectorAll('tr.row').forEach((x) => x.classList.toggle('on', x.dataset.id === id));
  const { lead: l, r } = scored.find((x) => x.lead.id === id);
  const out = live[id] || sample[id];
  const rv = out ? (out.review || review(l, out.opener)) : null;
  const list = (arr, empty) => arr.map((x) => `<li>${esc(tr(x))}</li>`).join('') || `<li>${empty}</li>`;
  $('#panel').innerHTML = `
    <div class="muted">${esc(l.industry)} · ${l.employees} ${t('emp')} · ${esc(l.country)}</div>
    <h3>${esc(l.company)}</h3>
    <div class="row2"><span class="chip ${r.route}">${esc(rl(r.route)[0])}</span><span class="muted">${t('seq')} ${esc(rl(r.route)[1])}</span></div>
    <div class="sec"><h4>${t('fit')} ${r.fit.score}/50</h4><ul class="r">${list(r.fit.reasons, t('noFit'))}</ul></div>
    <div class="sec"><h4>${t('intent')} ${r.intent.score}/50</h4><ul class="r">${list(r.intent.reasons, t('noInt'))}</ul></div>
    <div class="sec"><h4>${t('draft')} (${live[id] ? 'live, ' + esc(live[id].model) : t('demo')}${t('draftLang')})</h4>
      ${out ? `<div class="out"><b>${t('why')}</b> ${esc(out.why)}<br><b>${t('opener')}</b> ${esc(out.opener)}</div>
      <div class="rv ${rv.pass ? 'pass' : 'flag'}">${rv.pass ? t('ok') : t('flag') + ' · ' + esc(rv.issues.map(tr).join('; '))}</div>` : `<div class="muted">${t('noOut')}</div>`}
      ${['hot', 'sdr'].includes(r.route) ? `<div class="row2"><button class="ghost" id="regen">${t('regen')}</button></div><div class="note" id="regen-note"></div>` : ''}
    </div>`;
  const b = $('#regen');
  if (b) b.addEventListener('click', async () => {
    b.disabled = true; $('#regen-note').textContent = t('asking');
    try {
      const res = await fetch('/api/agent', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ lead: l }) });
      const j = await res.json();
      if (!res.ok) { $('#regen-note').textContent = res.status === 501 ? t('liveOff') : (j.error || t('unavailable')); b.disabled = false; return; }
      live[id] = j; show(id); $('#regen-note').textContent = t('done')(j.attempts);
    } catch (e) { $('#regen-note').textContent = t('unavailable'); b.disabled = false; }
  });
}

document.querySelectorAll('.lg').forEach((b) => b.addEventListener('click', () => {
  L = b.dataset.l; try { localStorage.setItem('sr-lang', L); } catch (e) {}
  const u = new URL(location.href); u.searchParams.set('lang', L); history.replaceState(null, '', u);
  render();
}));

$('#hs').addEventListener('click', async () => {
  const pre = $('#hsout'); pre.hidden = false; pre.textContent = t('sending');
  try {
    const res = await fetch('/api/hubspot', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ leads }) });
    const j = await res.json();
    pre.textContent = res.status === 501 ? `${t('hsDemo')}\n\n${JSON.stringify(j.preview, null, 2)}` : JSON.stringify(j, null, 2);
  } catch (e) { pre.textContent = t('apiOff'); }
});

render();
