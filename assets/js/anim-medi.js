/* Medication dispenser page animations. Requires project.js first. */
(function () {
  'use strict';
  var ANIMS = window.PJ_ANIMS, PJ = window.PJ;
  function q(r, s) { return r.querySelector(s); }
  function seg(t, a, b) { return PJ.easeInOut((t - a) / (b - a)); }

  /* ---------------------------------------------------------------
     Dose cycle: light blinks, the hand takes the bottom cup through
     the front opening, the stack drops at once (gravity, no gate),
     the button press stops the alarm and adds a check to the log.
     The button does NOT release a cup.
     --------------------------------------------------------------- */
  ANIMS['medi-dose'] = {
    loop: 8,
    hold: 1.5,
    init: function (svg) {
      return {
        light: q(svg, '[data-part="light"]'),
        alarm: q(svg, '[data-part="alarm"]'),
        hand: q(svg, '[data-part="hand"]'),
        cup: q(svg, '[data-part="cup1"]'),
        stack: q(svg, '[data-part="stack"]'),
        btn: q(svg, '[data-part="btn"]'),
        check: q(svg, '[data-part="check"]')
      };
    },
    render: function (s, t) {
      var ringing = t < 5.8;
      var blink = ringing ? (Math.sin(t * 9) > 0 ? 1 : 0.25) : 0.12;
      s.light.style.opacity = blink;
      s.alarm.style.opacity = ringing ? blink : 0;
      // hand: in to the cup, out with it, up to the button, then away
      var hx = 240 * (1 - seg(t, 2, 3)) + 160 * seg(t, 3, 4) - 60 * seg(t, 4.8, 5.4) + 220 * seg(t, 6, 7.5);
      var hy = -110 * seg(t, 4.8, 5.4) + 110 * seg(t, 6, 7.5);
      var press = (t > 5.4 && t < 5.9) ? 6 * Math.sin((t - 5.4) / 0.5 * Math.PI) : 0;
      s.hand.setAttribute('transform', 'translate(' + hx.toFixed(1) + ' ' + (hy + press).toFixed(1) + ')');
      s.hand.style.opacity = t > 7.4 ? Math.max(0, (7.8 - t) / 0.4) : 1;
      // the bottom cup leaves with the hand
      var cx = t < 3 ? 0 : hx + 0, cy = t < 3 ? 0 : hy + press;
      s.cup.setAttribute('transform', 'translate(' + cx.toFixed(1) + ' ' + cy.toFixed(1) + ')');
      s.cup.style.opacity = t > 7.4 ? Math.max(0, (7.8 - t) / 0.4) : 1;
      // the rest of the stack falls by one cup straight away (ease-in, like gravity)
      var f = PJ.clamp((t - 4) / 0.35, 0, 1);
      s.stack.setAttribute('transform', 'translate(0 ' + (48 * f * f).toFixed(1) + ')');
      s.btn.setAttribute('transform', 'translate(0 ' + (press > 0 ? press * 0.6 : 0).toFixed(1) + ')');
      s.check.style.opacity = t >= 5.8 ? 1 : 0;
    }
  };

  /* ---------------------------------------------------------------
     Jamming (interactive): slide the gap from tight to loose.
     Tight: wall forces + friction hold the cup (stuck).
     Just right: weight only; the cup drops straight.
     Loose: the cup tilts, touches two opposite corners and wedges.
     Not to scale.
     --------------------------------------------------------------- */
  function setupJam(fig) {
    var svg = fig.querySelector('svg');
    var range = fig.querySelector('input[type="range"]');
    var out = fig.querySelector('[data-out="jam"]');
    function el(n) { return q(svg, '[data-part="' + n + '"]'); }
    var wallL = el('wall-l'), wallR = el('wall-r'), cup = el('jam-cup');
    var A = { w: el('a-w'), nl: el('a-nl'), nr: el('a-nr'), fl: el('a-fl'), fr: el('a-fr') };
    var L = { w: el('l-w'), nl: el('l-nl'), nr: el('l-nr'), fl: el('l-fl'), fr: el('l-fr'), st: el('l-state') };
    var HW = 40, HH = 25, CX = 240;           // cup half width / half height (px)
    function line(e, x1, y1, x2, y2) { e.setAttribute('x1', x1.toFixed(1)); e.setAttribute('y1', y1.toFixed(1)); e.setAttribute('x2', x2.toFixed(1)); e.setAttribute('y2', y2.toFixed(1)); e.style.display = ''; }
    function txt(e, x, y) { e.setAttribute('x', x.toFixed(1)); e.setAttribute('y', y.toFixed(1)); e.style.display = ''; }
    function hide(o) { Object.keys(o).forEach(function (k) { if (k !== 'st') o[k].style.display = 'none'; }); }
    function draw() {
      var v = +range.value, st, gap;
      if (v < 30) { st = 'tight'; gap = 0.5 + v / 29 * 1; }
      else if (v <= 70) { st = 'ok'; gap = 2 + (v - 30) / 40 * 2; }
      else { st = 'loose'; gap = 4.5 + (v - 71) / 29 * 2.5; }
      var half = HW + gap;
      wallL.setAttribute('x', (CX - half - 10).toFixed(1));
      wallR.setAttribute('x', (CX + half).toFixed(1));
      var cy = st === 'tight' ? 120 : st === 'ok' ? 205 : 150, th = 0;
      if (st === 'loose') {          // tilt until opposite corners touch the walls
        var lo = 0, hi = Math.atan2(HH, HW) + Math.PI / 2 - 0.01;
        hi = Math.min(hi, Math.atan2(HH, HW));
        for (var i = 0; i < 40; i++) { var m = (lo + hi) / 2; if (HW * Math.cos(m) + HH * Math.sin(m) < half) lo = m; else hi = m; }
        th = (lo + hi) / 2;
      }
      cup.setAttribute('transform', 'translate(' + CX + ' ' + cy + ') rotate(' + (th * 180 / Math.PI).toFixed(2) + ')');
      hide(A); hide(L);
      line(A.w, CX, cy, CX, cy + 70); txt(L.w, CX + 10, cy + 64);
      if (st === 'tight') {
        line(A.nl, CX - half - 56, cy, CX - HW - 3, cy); txt(L.nl, CX - half - 50, cy - 10);
        line(A.nr, CX + half + 56, cy, CX + HW + 3, cy); txt(L.nr, CX + half + 34, cy - 10);
        line(A.fl, CX - HW + 8, cy + 22, CX - HW + 8, cy - 20); txt(L.fl, CX - HW + 14, cy - 18);
        line(A.fr, CX + HW - 8, cy + 22, CX + HW - 8, cy - 20); txt(L.fr, CX + HW - 26, cy - 18);
      } else if (st === 'loose') {
        var c = Math.cos(th), sn = Math.sin(th);
        var bl = [CX + (-HW) * c - HH * sn, cy + (-HW) * sn + HH * c];   // bottom-left corner
        var tr = [CX + HW * c - (-HH) * sn, cy + HW * sn + (-HH) * c];   // top-right corner
        line(A.nl, bl[0] - 60, bl[1], bl[0] - 3, bl[1]); txt(L.nl, bl[0] - 56, bl[1] - 10);
        line(A.nr, tr[0] + 60, tr[1], tr[0] + 3, tr[1]); txt(L.nr, tr[0] + 38, tr[1] - 10);
        line(A.fl, bl[0] + 6, bl[1] + 2, bl[0] + 6, bl[1] - 44); txt(L.fl, bl[0] + 12, bl[1] - 30);
        line(A.fr, tr[0] - 6, tr[1] + 44, tr[0] - 6, tr[1] - 2); txt(L.fr, tr[0] - 24, tr[1] + 40);
      }
      L.st.textContent = st === 'tight' ? 'Stuck' : st === 'ok' ? 'Drops straight' : 'Wedged';
      out.innerHTML = st === 'tight' ? '<b>Too tight:</b> friction from both walls holds the cup. Stuck when 2μN ≥ W.'
        : st === 'ok' ? '<b>Just right:</b> a small, even gap. Only the weight acts, so the cup drops straight.'
        : '<b>Too loose:</b> the cup tilts, touches two opposite corners and wedges like a crooked drawer.';
    }
    range.addEventListener('input', draw);
    draw();
  }

  document.addEventListener('DOMContentLoaded', function () {
    Array.prototype.forEach.call(document.querySelectorAll('[data-interactive="medi-jam"]'), setupJam);
  });
})();
