/* Signal Router · l'aiguillage : un visiteur entre à gauche, sa voie s'épaissit et le trafic y bascule.
   Une scène par orientation, avec le visiteur le mieux noté de chacune. Toutes les données viennent d'app.js. */
window.Aiguillage = (() => {
  const { scene, bor, esc } = window.Mouv;
  const ORDRE = ['hot', 'sdr', 'nurture', 'newsletter', 'exclude'], CO = { hot: '#C8452C', sdr: '#2F3E9E', nurture: '#0F766E', newsletter: '#7A4FB5', exclude: '#5B6172' };
  const M = {
    en: { fit: 'Fit', int: 'Intent', suiv: 'Next visitor', lire: 'Read the draft', voir: 'See the account', tout: 'See all accounts', nom: 'Where each visitor goes', c: { hot: 'Call', sdr: 'Sequence', nurture: 'Nurture', newsletter: 'Newsletter', exclude: 'Excluded' } },
    fr: { fit: 'Adéquation', int: 'Intention', suiv: 'Visiteur suivant', lire: 'Lire le message', voir: 'Voir le compte', tout: 'Voir tous les comptes', nom: 'Où part chaque visiteur', c: { hot: 'Appel', sdr: 'Séquence', nurture: 'Contenus', newsletter: 'Lettre', exclude: 'Écarté' } },
  };
  let c = null, SR;
  function maj(sr) {
    SR = sr;
    const m = M[sr.L], L = ORDRE.map((r) => sr.scored.find((x) => x.r.route === r)).filter(Boolean), V = L.map((x) => x.r.route);
    const host = document.getElementById('voies'); if (c) c.fin(); host.style.height = '';
    let g, P, ou, gr, vo;
    const pt = (i, u) => { const [a, b, d, e, f, h, k, l] = P[i], w = 1 - u; return [w * w * w * a + 3 * w * w * u * d + 3 * w * u * u * f + u * u * u * k, w * w * w * b + 3 * w * w * u * e + 3 * w * u * u * h + u * u * u * l]; };
    function tailler(c) {
      const cv = c.q('canvas'), R = Math.min(2, devicePixelRatio || 1), W = c.W, H = c.H; cv.width = W * R; cv.height = H * R; g = cv.getContext('2d'); g.scale(R, R); c.tw = W; c.th = H;
      const b = c.q('.ag-c').getBoundingClientRect(), o = c.st.getBoundingClientRect(), n = V.length;
      P = V.map((_, i) => {
        if (c.D) { const x0 = b.right - o.left - 30, y0 = b.top - o.top + b.height / 2, x3 = W - Math.max(300, W * .24) - 14, y3 = H * (.13 + .74 * i / (n - 1)); return [x0, y0, x0 + (x3 - x0) * .52, y0, x3 - (x3 - x0) * .52, y3, x3, y3]; }
        const x0 = W / 2, y0 = b.bottom - o.top - 20, x3 = W * (i + .5) / n, y3 = H - 58; return [x0, y0, x0, y0 + (y3 - y0) * .55, x3, y3 - (y3 - y0) * .55, x3, y3];
      });
      vo.forEach((v, i) => { const p = P[i]; if (c.D) { v.style.left = p[6] + 16 + 'px'; v.style.top = p[7] + 'px'; } else { v.style.left = p[6] + 'px'; v.style.top = p[7] + 12 + 'px'; } });
    }
    c = scene(host, {
      axe: 'y', n: L.length, nom: m.nom, pas: (c) => Math.max(360, c.H * .55),
      html: () => `<canvas class="ag-v" aria-hidden="true"></canvas>
<ul class="ag-l">${V.map((r) => `<li><span class="ag-long">${esc(sr.rl(r)[0])}</span><span class="ag-court">${esc(m.c[r])}</span></li>`).join('')}</ul>
<div class="ag-c mv-sur"><div class="ag-f">${L.map(({ lead: l, r }) => `<div class="ag-i"><h2>${esc(l.company)}</h2><p class="ag-r">${esc(l.contact)}, ${esc(l.role)}</p>
<div class="ag-j"><div>${m.fit}<b>${r.fit.score}<small> / 50</small></b><i><s style="transform:scaleX(${r.fit.score / 50})"></s></i></div><div>${m.int}<b>${r.intent.score}<small> / 50</small></b><i><s style="transform:scaleX(${r.intent.score / 50})"></s></i></div></div>
<p class="ag-w">${esc(phrase(sr, r))}</p></div>`).join('')}</div>
<div class="ag-b"><button type="button" data-mv="boucle">${m.suiv}</button><button type="button" class="ghost" data-lire></button></div></div>
<a class="ag-t mv-sur" href="#comptes">${m.tout}</a>`,
      init(c) {
        vo = c.qa('.ag-l li'); c.it = c.qa('.ag-i'); c.bl = c.q('[data-lire]'); ou = V.map(() => 0);
        gr = Array.from({ length: c.D ? 150 : 90 }, (_, i) => ({ u: (i * .618) % 1, v: i % V.length, e: ((i * 37) % 21 - 10) / 10, w: .75 + (i % 5) * .11 }));
        c.bl.onclick = () => { SR.show(L[Math.max(0, c.k)].lead.id); document.getElementById('panel').scrollIntoView({ behavior: c.calme ? 'auto' : 'smooth', block: 'start' }); };
        tailler(c);
      },
      surK(c, k) { c.it.forEach((e, i) => { e.classList.toggle('on', i === k); e.inert = i !== k; }); c.bl.textContent = SR.brouillon(L[k].lead.id) ? m.lire : m.voir; vo.forEach((v, i) => { v.classList.toggle('on', i === k); v.style.color = i === k ? CO[V[i]] : ''; }); },
      frame(c, s, v, dt) {
        if (c.tw !== c.W || c.th !== c.H) tailler(c);
        const k = Math.max(0, c.k); g.clearRect(0, 0, c.W, c.H);
        ou.forEach((x, i) => {
          ou[i] += ((i === k ? 1 : 0) - x) * (c.calme ? 1 : 1 - Math.exp(-dt * 6));
          g.beginPath(); for (let u = 0; u <= 1.001; u += .03) { const [a, b] = pt(i, u); u ? g.lineTo(a, b) : g.moveTo(a, b); }
          g.lineWidth = 3 + ou[i] * (c.D ? 62 : 34); g.strokeStyle = ou[i] > .02 ? CO[V[i]] : '#AEB6DE'; g.globalAlpha = .4 + ou[i] * .6; g.stroke(); g.globalAlpha = 1;
        });
        gr.forEach((p) => {
          if (!c.calme) p.u += dt * .22 * p.w * (1 + Math.abs(v)); if (p.u > 1) { p.u -= 1; p.v = Math.random() < .62 ? k : Math.floor(Math.random() * V.length); }
          const [x, y] = pt(p.v, p.u), [x2, y2] = pt(p.v, Math.min(1, p.u + .01)), l = Math.hypot(x2 - x, y2 - y) || 1, ec = p.e * (ou[p.v] * (c.D ? 23 : 12) + 1);
          g.fillStyle = ou[p.v] > .5 ? '#fff' : '#14172B'; g.globalAlpha = bor(p.u * 9) * bor((1 - p.u) * 9); g.beginPath(); g.arc(x - (y2 - y) / l * ec, y + (x2 - x) / l * ec, c.D ? 4 : 3, 0, 7); g.fill();
        }); g.globalAlpha = 1;
      },
    });
  }
  // Une phrase courte, faite des vrais motifs de la note.
  function phrase(sr, r) {
    const a = r.intent.reasons.slice(0, 2).map(sr.tr), b = a.length ? a : r.fit.reasons.slice(0, 1).map(sr.tr);
    const p = b.length ? b.join(', ') : sr.t('noInt'); return p.charAt(0).toUpperCase() + p.slice(1) + '.';
  }
  return { maj };
})();
