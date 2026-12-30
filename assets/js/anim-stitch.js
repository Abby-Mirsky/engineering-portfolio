/* Stitch animatronic page animations. Plain shapes only. Requires project.js first. */
(function () {
  'use strict';
  var ANIMS = window.PJ_ANIMS, PJ = window.PJ;
  function q(r, s) { return r.querySelector(s); }
  function seg(t, a, b) { return PJ.easeInOut((t - a) / (b - a)); }

  /* ---------------------------------------------------------------
     Face tracking: the face moves; the head turns part of the way each
     step; the error arrow shrinks until it is inside the deadzone.
     Uses the real settings: deadzone 20 px, gain 0.06 deg/px,
     angle smoothing 0.35. Pixels per degree is a simplified value.
     --------------------------------------------------------------- */
  var PX_PER_DEG = 8, DEAD = 20, GAIN = 0.06, SMOOTH = 0.35, STEP = 0.1;
  function faceWorld(t) { return -100 + 200 * seg(t, 0.3, 1.8); } // px, as seen from straight ahead
  ANIMS['stitch-track'] = {
    loop: 6,
    hold: 1.5,
    init: function (svg) {
      return {
        dot: q(svg, '[data-part="face"]'),
        err: q(svg, '[data-part="err"]'),
        errLbl: q(svg, '[data-part="err-label"]'),
        head: q(svg, '[data-part="head"]'),
        worldDot: q(svg, '[data-part="world-face"]')
      };
    },
    render: function (s, t) {
      var th = 0;
      for (var k = STEP; k <= t + 1e-9; k += STEP) {
        var e = faceWorld(k) - PX_PER_DEG * th;
        if (Math.abs(e) > DEAD) th += SMOOTH * (GAIN * e);
      }
      var err = faceWorld(t) - PX_PER_DEG * th;
      var cx = 120, ex = PJ.clamp(err, -96, 96) * 0.9;
      s.dot.setAttribute('cx', (cx + ex).toFixed(1));
      s.err.setAttribute('x2', (cx + ex - Math.sign(ex) * 9).toFixed(1));
      s.err.style.opacity = Math.abs(ex) > 12 ? 1 : 0;
      s.errLbl.setAttribute('x', (cx + ex / 2).toFixed(1));
      s.errLbl.style.opacity = Math.abs(ex) > 30 ? 1 : 0;
      // top view: head turns by th (scaled up so it is visible)
      s.head.setAttribute('transform', PJ.rot(th * 3, 360, 170));
      var fa = faceWorld(t) / PX_PER_DEG * 3 * Math.PI / 180;
      s.worldDot.setAttribute('cx', (360 + 110 * Math.sin(fa)).toFixed(1));
      s.worldDot.setAttribute('cy', (170 - 110 * Math.cos(fa)).toFixed(1));
    }
  };

  /* ---------------------------------------------------------------
     Head: pan (side to side about a vertical axis), then tilt (nod
     about a horizontal axis through the head's center, where the
     tilt servo sits). The head circle rotates in place.
     --------------------------------------------------------------- */
  ANIMS['stitch-neck'] = {
    loop: 6,
    hold: 1.5,
    init: function (svg) {
      return {
        upper: q(svg, '[data-part="upper"]'),
        tilt: q(svg, '[data-part="tilt"]'),
        mark: q(svg, '[data-part="pan-mark"]'),
        face: q(svg, '[data-part="facing"]'),
        state: q(svg, '[data-part="state"]')
      };
    },
    render: function (s, t) {
      var pan = 0, tilt = 0;
      if (t < 3) pan = 45 * Math.sin(Math.PI * 2 * seg(t, 0, 3));
      else if (t < 6) tilt = -20 * Math.sin(Math.PI * seg(t, 3, 6));
      var pr = pan * Math.PI / 180;
      // a marker on the pan disc travels around it (top view shown as an ellipse)
      s.mark.setAttribute('cx', (170 + 40 * Math.sin(pr)).toFixed(1));
      s.mark.setAttribute('cy', (262 + 8 * Math.cos(pr)).toFixed(1));
      // facing pointer shortens as the head turns away from the viewer's side
      s.face.setAttribute('x2', (250 + 46 * Math.cos(pr)).toFixed(1));
      // tilt axis = center of the head circle
      s.tilt.setAttribute('transform', PJ.rot(tilt, 170, 165));
      s.state.textContent = t < 3 ? 'Pan: turns side to side' : t < 6 ? 'Tilt: nods' : '';
    }
  };

  /* ---------------------------------------------------------------
     Arm: shoulder raises 50 degrees, wrist swings back and forth,
     arm lowers.
     --------------------------------------------------------------- */
  ANIMS['stitch-arm'] = {
    loop: 6,
    hold: 1.5,
    init: function (svg) {
      return { arm: q(svg, '[data-part="arm"]'), hand: q(svg, '[data-part="hand"]') };
    },
    render: function (s, t) {
      var up = 50 * (seg(t, 0, 1.3) - seg(t, 4.6, 6));
      var wave = (t > 1.3 && t < 4.6) ? 30 * Math.sin((t - 1.3) / 3.3 * Math.PI * 6) * Math.sin((t - 1.3) / 3.3 * Math.PI) : 0;
      s.arm.setAttribute('transform', PJ.rot(-up, 300, 150));
      s.hand.setAttribute('transform', PJ.rot(wave, 300, 262));
    }
  };

  /* ---------------------------------------------------------------
     Gain demo (simplified simulation): the face dot jumps; the
     crosshair follows. Low gain lags, high gain overshoots.
     --------------------------------------------------------------- */
  ANIMS['stitch-gain'] = {
    loop: 6,
    hold: 1,
    init: function (svg, box) {
      var s = {
        g: 0.06,
        dot: q(svg, '[data-part="g-face"]'),
        ch: q(svg, '[data-part="g-cross"]'),
        trace: q(svg, '[data-part="g-trace"]'),
        out: box.querySelector('[data-out="gain"]')
      };
      var r = box.querySelector('input[type="range"]');
      if (r) r.addEventListener('input', function () { s.g = +r.value; box._pjRedraw && box._pjRedraw(); });
      return s;
    },
    render: function (s, t) {
      function target(tt) { return tt < 0.5 ? -120 : tt < 3.25 ? 120 : -120; }
      var x = -120, v = 0, dt = 0.02, K = 200, C = 6, pts = [];
      for (var k = 0; k <= t + 1e-9; k += dt) {
        var a = s.g * K * (target(k) - x) - C * v;
        v += a * dt; x += v * dt;
        if (Math.round(k / dt) % 5 === 0) pts.push([30 + k * 70, 150 - x * 0.45]);
      }
      s.dot.setAttribute('cx', (240 + target(t)).toFixed(1));
      s.ch.setAttribute('transform', 'translate(' + (240 + x).toFixed(1) + ' 0)');
      s.trace.setAttribute('points', pts.map(function (p) { return p[0].toFixed(1) + ',' + p[1].toFixed(1); }).join(' '));
      if (s.out) {
        var word = s.g < 0.04 ? 'lags behind' : s.g > 0.12 ? 'overshoots' : 'settles smoothly';
        s.out.innerHTML = 'Gain <b>' + s.g.toFixed(2) + '° per px</b>: the head ' + word + '.';
      }
    }
  };

  /* ---------------------------------------------------------------
     Head torque (interactive): nod angle and how far the head's
     center of mass sits from the tilt pivot at the head's center.
     The head circle stays in place; only the center-of-mass dot,
     weight arrow, lever arm and facing line move.
     Example value: head mass 500 g.
     Head faces right; x in mm, r = theta in radians:
       dx = x cos r, dy = x sin r (positive is down; it nods forward)
       Torque (kg·cm) = 0.5 × (x / 10) × cos r
     --------------------------------------------------------------- */
  function setupTorque(fig) {
    var svg = fig.querySelector('svg');
    var rTh = fig.querySelector('[data-in="theta"]'), rX = fig.querySelector('[data-in="x"]');
    var cg = q(svg, '[data-part="t-cg"]'), face = q(svg, '[data-part="t-face"]');
    var w = q(svg, '[data-part="t-w"]'), wl = q(svg, '[data-part="t-wl"]');
    var lever = q(svg, '[data-part="t-lever"]'), ll = q(svg, '[data-part="t-ll"]');
    var bar = q(svg, '[data-part="t-bar"]'), num = q(svg, '[data-part="t-num"]');
    var out = fig.querySelector('[data-out="torque"]');
    // 1.6 px per mm; at x = 40 mm the dot is 64 px out, inside the 84 px head
    var PX = 1.6, PIV = [150, 130], R = 84, ARROW = 60;
    function draw() {
      var th = +rTh.value, x = +rX.value, r = th * Math.PI / 180;
      var dx = x * Math.cos(r), dy = x * Math.sin(r);
      var cx = PIV[0] + dx * PX, cy = PIV[1] + dy * PX;
      cg.setAttribute('cx', cx.toFixed(1)); cg.setAttribute('cy', cy.toFixed(1));
      w.setAttribute('x1', cx.toFixed(1)); w.setAttribute('x2', cx.toFixed(1));
      w.setAttribute('y1', cy.toFixed(1)); w.setAttribute('y2', (cy + ARROW).toFixed(1));
      wl.setAttribute('x', (cx + 14).toFixed(1)); wl.setAttribute('y', (cy + ARROW - 14).toFixed(1));
      lever.setAttribute('x2', cx.toFixed(1));
      ll.style.opacity = x === 0 ? 0 : 1;
      // facing line nods with the head
      face.setAttribute('x1', (PIV[0] + R * Math.cos(r)).toFixed(1));
      face.setAttribute('y1', (PIV[1] + R * Math.sin(r)).toFixed(1));
      face.setAttribute('x2', (PIV[0] + (R + 40) * Math.cos(r)).toFixed(1));
      face.setAttribute('y2', (PIV[1] + (R + 40) * Math.sin(r)).toFixed(1));
      var tq = 0.5 * (x / 10) * Math.cos(r);
      bar.setAttribute('width', Math.max(0, tq / 11 * 160).toFixed(1));
      num.textContent = tq.toFixed(1) + ' kg·cm';
      out.innerHTML = 'Nod <b>' + th + '°</b> · weight off-center <b>' + x + ' mm</b> → torque about <b>' + tq.toFixed(1) + ' kg·cm</b> of the 11 kg·cm stall limit';
    }
    rTh.addEventListener('input', draw); rX.addEventListener('input', draw);
    draw();
  }

  document.addEventListener('DOMContentLoaded', function () {
    Array.prototype.forEach.call(document.querySelectorAll('[data-interactive="stitch-torque"]'), setupTorque);
  });
})();
