/* Underwater robot page animations. Requires project.js first. */
(function () {
  'use strict';
  var ANIMS = window.PJ_ANIMS, PJ = window.PJ;
  function q(r, s) { return r.querySelector(s); }
  function qa(r, s) { return Array.prototype.slice.call(r.querySelectorAll(s)); }
  function seg(t, a, b) { return PJ.easeInOut((t - a) / (b - a)); }
  function fade(t, loop, hold) {
    if (t < 0.25) return t / 0.25;
    if (t > loop + hold - 0.3) return Math.max(0, (loop + hold - t) / 0.3);
    return 1;
  }

  /* ---------------------------------------------------------------
     Mission (side view): boat crosses, module lowers, sensor lights
     up on a target, module lifts it, boat returns.
     --------------------------------------------------------------- */
  ANIMS['robot-mission'] = {
    loop: 8,
    hold: 1.5,
    init: function (svg) {
      return {
        root: q(svg, '[data-part="all"]'),
        boat: q(svg, '[data-part="boat"]'),
        mod: q(svg, '[data-part="module"]'),
        glow: q(svg, '[data-part="glow"]'),
        target: q(svg, '[data-part="target"]'),
        l1: q(svg, '[data-part="line1"]'),
        l2: q(svg, '[data-part="line2"]')
      };
    },
    render: function (s, t) {
      var HOME = 90, AWAY = 440, UP = 84, DOWN = 240;
      var x = HOME + (AWAY - HOME) * seg(t, 0, 2) - (AWAY - HOME) * seg(t, 6, 8);
      var y = UP + (DOWN - UP) * seg(t, 2, 3.6) - (DOWN - UP) * seg(t, 4.4, 6);
      s.boat.setAttribute('transform', 'translate(' + x.toFixed(1) + ' 0)');
      s.mod.setAttribute('transform', 'translate(' + x.toFixed(1) + ' ' + y.toFixed(1) + ')');
      s.l1.setAttribute('x1', x - 8); s.l1.setAttribute('x2', x - 16); s.l1.setAttribute('y2', y);
      s.l2.setAttribute('x1', x + 8); s.l2.setAttribute('x2', x + 16); s.l2.setAttribute('y2', y);
      // target rides with the module once it has been picked up
      var picked = t >= 4.4;
      s.target.setAttribute('transform', picked ? 'translate(' + (x - AWAY).toFixed(1) + ' ' + (y - DOWN).toFixed(1) + ')' : '');
      s.glow.style.opacity = (t >= 3.6 && t < 4.6) ? (0.5 + 0.5 * Math.sin((t - 3.6) * 12)).toFixed(2) : (picked ? 0.9 : 0);
      s.root.style.opacity = fade(t, 8, 1.5);
    }
  };

  /* ---------------------------------------------------------------
     Drivetrain (top view): two motors turn two belts and shafts,
     four spools rotate, the module icon lowers level.
     --------------------------------------------------------------- */
  ANIMS['robot-drive'] = {
    loop: 6,
    hold: 1.5,
    init: function (svg) {
      return {
        belts: qa(svg, '[data-belt]'),
        spokes: qa(svg, '[data-spoke]'),
        stripes: qa(svg, '[data-stripes]'),
        mod: q(svg, '[data-part="gauge-module"]'),
        lines: qa(svg, '[data-gauge-line]')
      };
    },
    render: function (s, t) {
      var run = Math.min(t, 6);
      // speed ramps up and down so the end state is still
      var p = PJ.easeInOut(run / 6);
      var turn = p * 6 * 360;   // degrees of motor rotation over the loop
      s.spokes.forEach(function (g) {
        g.setAttribute('transform', PJ.rot(turn, g.getAttribute('data-cx'), g.getAttribute('data-cy')));
      });
      s.belts.forEach(function (b) { b.style.strokeDashoffset = (-p * 240).toFixed(1); });
      s.stripes.forEach(function (g) {
        g.setAttribute('transform', 'translate(0 ' + ((p * 120) % 12).toFixed(2) + ')');
      });
      var y = 70 + p * 180;
      s.mod.setAttribute('transform', 'translate(0 ' + y.toFixed(1) + ')');
      s.lines.forEach(function (l) { l.setAttribute('y2', y.toFixed(1)); });
    }
  };

  /* ---------------------------------------------------------------
     Tangling: shaft A turns 5% faster, so its two lines pay out more.
     That edge drops, the module tilts and the lines cross.
     "After" (slower motors, wider spools, thicker line): steadier,
     nearly level. Tilt is exaggerated so it is visible.
     --------------------------------------------------------------- */
  ANIMS['robot-tangle'] = {
    loop: 7,
    hold: 1.5,
    init: function (svg, box) {
      var s = {
        mode: 'before',
        mod: q(svg, '[data-part="module"]'),
        af: q(svg, '[data-line="af"]'), ab: q(svg, '[data-line="ab"]'),
        bf: q(svg, '[data-line="bf"]'), bb: q(svg, '[data-line="bb"]'),
        spokeA: q(svg, '[data-spoke="a"]'), spokeB: q(svg, '[data-spoke="b"]'),
        note: q(svg, '[data-part="note"]'),
        out: box.querySelector('[data-out="mode"]')
      };
      var g = box.querySelector('.pj-choice');
      if (g) PJ.choice(g, function (v) { s.mode = v; box._pjRedraw && box._pjRedraw(); });
      return s;
    },
    render: function (s, t) {
      var before = s.mode === 'before';
      var p = PJ.easeInOut(Math.min(t, 7) / 7);
      var cx = 280, w = 150, h = 34;
      var depth = 70 + p * 150;                         // module center height
      var tilt = (before ? 14 : 2) * p;                 // degrees, A side (left) lower
      var twist = before ? p * 200 : p * 15;            // degrees about the vertical axis
      var swing = before ? 10 * Math.sin(p * Math.PI * 3) * p : 0;
      var mx = cx + swing;
      s.mod.setAttribute('transform', 'translate(' + mx.toFixed(1) + ' ' + depth.toFixed(1) + ') rotate(' + (-tilt).toFixed(2) + ')');
      // top corners of the tilted module
      var th = -tilt * Math.PI / 180, c = Math.cos(th), sn = Math.sin(th);
      function corner(x, y) { return [mx + x * c - y * sn, depth + x * sn + y * c]; }
      var A = corner(-w / 2, -h / 2), B = corner(w / 2, -h / 2);
      // front/back attachment offsets swap sign as the module twists -> lines cross
      var off = 12 * Math.cos(twist * Math.PI / 180);
      function set(l, x1, x2, y2) { l.setAttribute('x1', x1); l.setAttribute('x2', x2.toFixed(1)); l.setAttribute('y2', y2.toFixed(1)); }
      set(s.af, 150, A[0] - off, A[1]); set(s.ab, 174, A[0] + off, A[1]);
      set(s.bf, 386, B[0] - off, B[1]); set(s.bb, 410, B[0] + off, B[1]);
      var turnB = p * 7 * 360, turnA = turnB * (before ? 1.05 : 1.05);
      s.spokeA.setAttribute('transform', PJ.rot(turnA, 162, 40));
      s.spokeB.setAttribute('transform', PJ.rot(turnB, 398, 40));
      s.note.textContent = before
        ? (p > 0.6 ? 'Lines cross' : 'Shaft A pays out faster')
        : 'Steadier, nearly level';
      if (s.out) s.out.textContent = before
        ? 'Before: shaft A 5% faster, module swings and twists.'
        : 'After: slower motors, wider spools, thicker line. The mismatch is still there, but smaller in effect.';
    }
  };

  /* ---------------------------------------------------------------
     Module balance (interactive, not looping): slide the back weight
     and watch the module level out. Simplified, example values.
     --------------------------------------------------------------- */
  function setupBalance(fig) {
    var svg = fig.querySelector('svg');
    var range = fig.querySelector('input[type="range"]');
    var mod = q(svg, '[data-part="bal-module"]');
    var wt = q(svg, '[data-part="bal-weight"]');
    var lf = q(svg, '[data-part="bal-lf"]'), lb = q(svg, '[data-part="bal-lb"]');
    var out = fig.querySelector('[data-out="balance"]');
    var A = 10, WT = 2, WA = 2; // example: 2 N target at 10 cm; 2 N back weight
    function draw() {
      var b = +range.value;                       // cm
      var diff = WT * A - WA * b;                 // N·cm, positive tips forward
      var tilt = PJ.clamp(diff * 0.6, -14, 14);   // degrees, simplified
      var cx = 240, cy = 150, scale = 9;          // 9 px per cm
      mod.setAttribute('transform', 'rotate(' + tilt.toFixed(2) + ' ' + cx + ' ' + cy + ')');
      wt.setAttribute('transform', 'translate(' + (-(b - 10) * scale).toFixed(1) + ' 0)');
      var th = tilt * Math.PI / 180;
      function pt(x, y) { return [cx + x * Math.cos(th) - y * Math.sin(th), cy + x * Math.sin(th) + y * Math.cos(th)]; }
      var F = pt(60, -30), Bk = pt(-60, -30);
      lf.setAttribute('x2', F[0].toFixed(1)); lf.setAttribute('y2', F[1].toFixed(1));
      lb.setAttribute('x2', Bk[0].toFixed(1)); lb.setAttribute('y2', Bk[1].toFixed(1));
      var verdict = Math.abs(diff) < 0.5 ? 'level' : diff > 0 ? 'tips forward' : 'tips back';
      out.innerHTML = 'Front: 2 N × 10 cm = <b>20 N·cm</b> · Back: 2 N × ' + b + ' cm = <b>' + (WA * b) + ' N·cm</b> · Module <b>' + verdict + '</b>';
    }
    range.addEventListener('input', draw);
    draw();
  }

  document.addEventListener('DOMContentLoaded', function () {
    qa(document, '[data-interactive="robot-balance"]').forEach(setupBalance);
  });
})();
