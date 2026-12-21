/* Bendy Bugz page animations. Requires project.js first. */
(function () {
  'use strict';
  var ANIMS = window.PJ_ANIMS, PJ = window.PJ;
  function q(svg, s) { return svg.querySelector(s); }
  function qa(svg, s) { return Array.prototype.slice.call(svg.querySelectorAll(s)); }

  /* ---------------------------------------------------------------
     Assembly: parts start spread apart, then join in order:
     wheelsets up, snap-on caps up from below, wings down on top,
     head hooks to the front, thorax hooks to the back. Hold 2 s.
     --------------------------------------------------------------- */
  ANIMS['bendy-assembly'] = {
    loop: 6,
    hold: 2,
    init: function (svg) {
      return {
        steps: [
          { el: q(svg, '[data-part="wheels"]'), dx: 0, dy: 60, from: 0.3, to: 1.3, lbl: q(svg, '[data-lbl="wheels"]') },
          { el: q(svg, '[data-part="caps"]'), dx: 0, dy: 110, from: 1.3, to: 2.3, lbl: q(svg, '[data-lbl="caps"]') },
          { el: q(svg, '[data-part="wings"]'), dx: 0, dy: -70, from: 2.3, to: 3.3 },
          { el: q(svg, '[data-part="head"]'), dx: 90, dy: 0, from: 3.3, to: 4.3 },
          { el: q(svg, '[data-part="thorax"]'), dx: -90, dy: 0, from: 4.3, to: 5.3 }
        ],
        root: q(svg, '[data-part="all"]')
      };
    },
    render: function (s, t) {
      s.steps.forEach(function (st) {
        var k = 1 - PJ.easeInOut((t - st.from) / (st.to - st.from));
        st.el.setAttribute('transform', 'translate(' + (st.dx * k).toFixed(2) + ' ' + (st.dy * k).toFixed(2) + ')');
        // part labels for the small under-body parts fade once they land
        if (st.lbl) st.lbl.style.opacity = PJ.clamp(k * 3, 0, 1);
      });
      var op = 1;
      if (t < 0.25) op = t / 0.25;
      if (t > 7.75) op = Math.max(0, (8 - t) / 0.25);
      s.root.style.opacity = op;
    }
  };

  /* ---------------------------------------------------------------
     Rolling (side view): three linked segments roll right, wheels
     turn, each segment pivots a few degrees after the one ahead.
     --------------------------------------------------------------- */
  ANIMS['bendy-roll'] = {
    loop: 6,
    hold: 1.5,
    init: function (svg) {
      return {
        bug: q(svg, '[data-part="bug"]'),
        head: q(svg, '[data-part="head"]'),
        body: q(svg, '[data-part="body"]'),
        thorax: q(svg, '[data-part="thorax"]'),
        wheels: qa(svg, '[data-wheel]'),
        travel: 190,
        r: 14
      };
    },
    render: function (s, t) {
      var loop = 6;
      var moving = Math.min(t, loop);
      var x = PJ.easeInOut(moving / loop) * s.travel;
      var env = Math.sin(Math.PI * PJ.clamp(moving / loop, 0, 1));
      var w = 2 * Math.PI * 1.1 * moving;
      var op = 1;
      if (t < 0.3) op = t / 0.3;
      if (t > loop + 1.2) op = Math.max(0, (loop + 1.5 - t) / 0.3);
      s.bug.setAttribute('transform', 'translate(' + x.toFixed(2) + ' 0)');
      s.bug.style.opacity = op;
      s.thorax.setAttribute('transform', PJ.rot(2 * env * Math.sin(w - 1.8), 110, 200));
      s.body.setAttribute('transform', PJ.rot(1.5 * env * Math.sin(w - 0.9), 220, 200));
      s.head.setAttribute('transform', PJ.rot(4 * env * Math.sin(w), 282, 145));
      var deg = (x / s.r) * (180 / Math.PI);
      s.wheels.forEach(function (g) {
        g.setAttribute('transform', PJ.rot(deg, g.getAttribute('data-cx'), 186));
      });
    }
  };

  /* ---------------------------------------------------------------
     Axle bending: the load arrow grows, the axle bows slightly and
     its center turns red. Diameter buttons change bow and stress.
     Example: 20 N side force, L = 56 mm, sigma = 8FL / (pi d^3).
     --------------------------------------------------------------- */
  var STRESS = { 2: 357, 3: 106, 4: 45, 5: 23 };
  ANIMS['bendy-axle'] = {
    loop: 4,
    hold: 1.5,
    init: function (svg, box) {
      var s = {
        d: 4,
        axle: q(svg, '[data-part="axle"]'),
        hot: q(svg, '[data-part="hot"]'),
        arrow: q(svg, '[data-part="load"]'),
        lblF: q(svg, '[data-part="load-label"]'),
        wheelL: q(svg, '[data-part="wheel-l"]'),
        wheelR: q(svg, '[data-part="wheel-r"]'),
        out: box.querySelector('[data-out="stress"]'),
        verdict: box.querySelector('[data-out="verdict"]')
      };
      var group = box.querySelector('.pj-choice');
      if (group) {
        PJ.choice(group, function (v) { s.d = +v; box._pjRedraw && box._pjRedraw(); });
      }
      return s;
    },
    render: function (s, t) {
      var g = PJ.easeInOut(t / 3);              // load grows over 3 s
      var sigma = STRESS[s.d];
      var bow = g * (3 + 22 * Math.pow(sigma / 357, 0.6)); // exaggerated, simplified
      var y = 110, x0 = 92, x1 = 388, cx = 240;
      var path = 'M' + x0 + ' ' + y + ' Q' + cx + ' ' + (y + 2 * bow).toFixed(2) + ' ' + x1 + ' ' + y;
      var sw = (s.d * 4).toFixed(1);             // drawn thickness follows diameter
      s.axle.setAttribute('d', path);
      s.axle.setAttribute('stroke-width', sw);
      s.hot.setAttribute('d', path);
      s.hot.setAttribute('stroke-width', sw);
      s.hot.style.opacity = (g * PJ.clamp(sigma / 60, 0.25, 1)).toFixed(2);
      // wheels tilt with the axle ends
      var slope = Math.atan2(2 * bow, cx - x0) * 180 / Math.PI;
      s.wheelL.setAttribute('transform', PJ.rot(slope, x0, y));
      s.wheelR.setAttribute('transform', PJ.rot(-slope, x1, y));
      // load arrow grows down toward the axle center
      var tipY = y + bow - s.d * 2 - 4;
      var len = 18 + 52 * g;
      s.arrow.setAttribute('y1', (tipY - len).toFixed(1));
      s.arrow.setAttribute('y2', tipY.toFixed(1));
      s.arrow.style.opacity = g > 0.02 ? 1 : 0;
      s.lblF.setAttribute('y', (tipY - len + 6).toFixed(1));
      s.lblF.style.opacity = g > 0.02 ? 1 : 0;
      if (s.out) s.out.textContent = Math.round(sigma * g) + ' MPa';
      if (s.verdict) {
        s.verdict.textContent = g < 0.999 ? 'Load increasing…'
          : sigma > 60 ? 'Above typical PLA strength (50 to 60 MPa)'
          : 'Below typical PLA strength (50 to 60 MPa)';
      }
    }
  };
})();
