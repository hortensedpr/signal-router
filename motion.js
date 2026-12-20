/* Signal Router · animations (Web Animations API) : la plaque du titre se pose, les signaux de la voie s'allument
   l'un après l'autre, les compteurs défilent, les leads arrivent en file et leurs barres se remplissent,
   la fiche d'un lead glisse quand on en choisit un autre. Coupé si l'appareil demande moins d'animations. */
(function () {
  'use strict';
  var reduce = matchMedia('(prefers-reduced-motion: reduce)');
  var EASE = 'cubic-bezier(.16,1,.3,1)', SPRING = 'cubic-bezier(.2,1.35,.4,1)';
  if (reduce.matches) return;
  function a(el, k, o) { return el && el.animate(k, o); }
  function countUp(el, delay) {
    var m = (el.textContent || '').match(/^(\d+)(.*)$/); if (!m) return;
    var end = +m[1], rest = m[2]; if (end <= 0) return;
    var t0 = performance.now() + delay; el.textContent = '0' + rest;
    (function step(now) { var p = Math.min(1, Math.max(0, (now - t0) / 900)); el.textContent = Math.round(end * (1 - Math.pow(1 - p, 4))) + rest; if (p < 1) requestAnimationFrame(step); })(performance.now());
  }
  var first = true;
  function intro() {
    if (!first) return; first = false;
    a(document.querySelector('header h1'), [{ opacity: 0, transform: 'translateY(-18px) rotate(-2deg)' }, { opacity: 1, transform: 'none' }], { duration: 800, easing: SPRING, fill: 'backwards' });
    a(document.querySelector('.lead'), [{ opacity: 0 }, { opacity: 1 }], { duration: 700, delay: 200, fill: 'backwards' });
    document.querySelectorAll('.step').forEach(function (s, i) {
      a(s, [{ opacity: .25, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 500, delay: 350 + i * 220, easing: EASE, fill: 'backwards' });
    });
    document.querySelectorAll('.kpi').forEach(function (k, i) { a(k, [{ opacity: 0, transform: 'translateY(12px)' }, { opacity: 1, transform: 'none' }], { duration: 600, delay: 600 + i * 90, easing: EASE, fill: 'backwards' }); var b = k.querySelector('b'); if (b) countUp(b, 650 + i * 90); });
    document.querySelectorAll('#rows tr').forEach(function (r, i) {
      a(r, [{ opacity: 0, transform: 'translateX(-14px)' }, { opacity: 1, transform: 'none' }], { duration: 550, delay: 800 + Math.min(i * 45, 700), easing: EASE, fill: 'backwards' });
      r.querySelectorAll('.bar i').forEach(function (b) { a(b, [{ transform: 'scaleX(0)' }, { transform: 'none' }], { duration: 900, delay: 950 + Math.min(i * 45, 700), easing: EASE, fill: 'backwards' }); });
    });
  }
  var rows = document.getElementById('rows'), panel = document.getElementById('panel');
  if (rows) new MutationObserver(function () { if (rows.children.length) intro(); }).observe(rows, { childList: true });
  if (rows && rows.children.length) intro();
  if (panel) new MutationObserver(function () {
    if (first) return;
    a(panel, [{ opacity: .4, transform: 'translateX(10px)' }, { opacity: 1, transform: 'none' }], { duration: 450, easing: EASE });
  }).observe(panel, { childList: true });
  document.addEventListener('pointerdown', function (e) { var b = e.target.closest && e.target.closest('button, tr.row'); if (b && b.tagName === 'BUTTON') a(b, [{ transform: 'scale(.95)' }, { transform: 'none' }], { duration: 300, easing: SPRING }); });
})();
