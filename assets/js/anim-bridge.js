/* Bridge page: cable tension slider. Requires project.js first.
   T = W / (2 sin θ). Simplified, example. */
(function () {
  'use strict';
  var PJ = window.PJ;
  function setup(fig) {
    var svg = fig.querySelector('svg');
    var range = fig.querySelector('input[type="range"]');
    var out = fig.querySelector('[data-out="cable"]');
    function el(n) { return svg.querySelector('[data-part="' + n + '"]'); }
    var cable = el('cable'), w = el('w'), wl = el('wl'), tl = el('tl'), tr = el('tr'), tlL = el('tl-l'), trL = el('tr-l'), ang = el('ang');
    var L = [130, 70], R = [350, 70], HALF = 110;
    function draw() {
      var th = +range.value, r = th * Math.PI / 180;
      var sag = HALF * Math.tan(r), mid = [240, 70 + sag];
      cable.setAttribute('points', L.join(',') + ' ' + mid[0] + ',' + mid[1].toFixed(1) + ' ' + R.join(','));
      w.setAttribute('y1', mid[1].toFixed(1)); w.setAttribute('y2', (mid[1] + 60).toFixed(1));
      wl.setAttribute('y', (mid[1] + 54).toFixed(1));
      var T = 1 / (2 * Math.sin(r)), len = 18 * T;
      // tension at each end pulls along the cable, up and outward
      tl.setAttribute('x2', (L[0] - len * Math.cos(r)).toFixed(1)); tl.setAttribute('y2', (L[1] - len * Math.sin(r)).toFixed(1));
      tr.setAttribute('x2', (R[0] + len * Math.cos(r)).toFixed(1)); tr.setAttribute('y2', (R[1] - len * Math.sin(r)).toFixed(1));
      tlL.setAttribute('x', (L[0] - len * Math.cos(r) - 4).toFixed(1)); tlL.setAttribute('y', Math.max(22, L[1] - len * Math.sin(r) - 10).toFixed(1));
      trL.setAttribute('x', (R[0] + len * Math.cos(r) + 4).toFixed(1)); trL.setAttribute('y', Math.max(22, R[1] - len * Math.sin(r) - 10).toFixed(1));
      ang.textContent = 'θ = ' + th + '°';
      out.innerHTML = 'End angle <b>' + th + '°</b> → tension at each end <b>' + T.toFixed(1) + ' × W</b>';
    }
    range.addEventListener('input', draw);
    draw();
  }
  document.addEventListener('DOMContentLoaded', function () {
    Array.prototype.forEach.call(document.querySelectorAll('[data-interactive="bridge-cable"]'), setup);
  });
})();
