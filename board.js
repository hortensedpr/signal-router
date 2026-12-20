/* Signal Router · le tableau des départs : chaque lead part vers sa voie, lettres à palettes qui tournent comme en gare.
   Lit le tableau rendu par app.js (aucune donnée en double) ; se met en pause si l'onglet est caché ; mouvement réduit respecté. */
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const CH = ' ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789·-&.';
  const board = document.getElementById('board'); if (!board) return;
  const W = { co: 18, to: 16 };
  let sets = [], k = 0, timer;
  const pad = (s, n) => (s.toUpperCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^A-Z0-9·&.\- ]/g, ' ') + ' '.repeat(n)).slice(0, n);
  function cells(n) { return Array.from({ length: n }, () => '<i class="fl"><b> </b></i>').join(''); }
  function build() {
    const head = '<span data-h>' + title() + '</span>';
    board.innerHTML = `<div class="bd-top"><span class="bd-title">${head}</span><span class="bd-clock" id="bdclock"></span></div>` +
      Array.from({ length: 6 }, (_, i) => `<div class="bd-row" data-r="${i}"><span class="bd-t">${String(9 + i).padStart(2, '0')}:${['04', '17', '22', '38', '45', '51'][i]}</span><span class="bd-co">${cells(W.co)}</span><span class="bd-to">${cells(W.to)}</span><span class="bd-sig"></span></div>`).join('');
  }
  function title() { return (document.documentElement.lang || 'en').startsWith('fr') ? 'DÉPARTS' : 'DEPARTURES'; }
  document.addEventListener('click', e => { if (e.target.closest('.lg')) setTimeout(() => { const h = board.querySelector('[data-h]'); if (h) h.textContent = title(); }, 50); });
  function flipTo(cell, ch, delay) {
    const b = cell.firstChild; if (b.textContent === ch) return;
    if (reduce) { b.textContent = ch; return; }
    let i = CH.indexOf(b.textContent), steps = 0; const target = CH.indexOf(ch) < 0 ? 0 : CH.indexOf(ch);
    setTimeout(function tick() {
      i = (i + 1) % CH.length; steps++;
      b.textContent = steps > 14 ? ch : CH[i]; cell.classList.remove('go'); void cell.offsetWidth; cell.classList.add('go');
      if (b.textContent !== ch) setTimeout(tick, 38);
    }, delay);
  }
  function show(set) {
    board.querySelectorAll('.bd-row').forEach((row, r) => {
      const d = set[r] || { co: '', to: '', cls: '' };
      [...row.querySelectorAll('.bd-co .fl')].forEach((c, j) => flipTo(c, pad(d.co, W.co)[j], r * 90 + j * 22));
      [...row.querySelectorAll('.bd-to .fl')].forEach((c, j) => flipTo(c, pad(d.to, W.to)[j], r * 90 + 300 + j * 22));
      row.querySelector('.bd-sig').className = 'bd-sig ' + d.cls;
    });
  }
  function read() {
    const rows = [...document.querySelectorAll('#rows tr.row')];
    const all = rows.map(tr => ({ co: tr.querySelector('.co b')?.textContent || '', to: tr.querySelector('.chip')?.textContent || '', cls: (tr.querySelector('.chip')?.className || '').replace('chip', '').trim() }));
    sets = []; for (let i = 0; i < all.length; i += 6) sets.push(all.slice(i, i + 6));
  }
  function cycle() { if (!sets.length) return; show(sets[k % sets.length]); k++; }
  function clock() { const c = document.getElementById('bdclock'); if (c) c.textContent = new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Paris' }); }
  build(); clock(); setInterval(clock, 15000);
  const rowsEl = document.getElementById('rows');
  const start = () => { read(); if (!sets.length) return; k = 0; cycle(); clearInterval(timer); if (!reduce) timer = setInterval(() => { if (!document.hidden) cycle(); }, 7000); };
  new MutationObserver(start).observe(rowsEl, { childList: true });
  if (rowsEl.children.length) start();
  board.addEventListener('click', () => cycle());
})();
