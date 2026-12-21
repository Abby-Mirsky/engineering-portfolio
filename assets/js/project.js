/*--------------------------------------------------------------
# Project page components
# - Animated diagrams: start when in view, Pause/Play button,
#   still final frame under prefers-reduced-motion.
# - Section menu: highlights the section being read.
# Plain JavaScript, no dependencies.
--------------------------------------------------------------*/
(function () {
  'use strict';

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  /* ---------- Animation registry ----------
     Each animation: { loop: seconds of motion, hold: seconds to hold the
     final state, init(svg) -> state, render(state, t) } where t runs
     from 0 to loop + hold. render(state, loop) must draw the finished state. */
  var ANIMS = (window.PJ_ANIMS = window.PJ_ANIMS || {});

  function setupAnim(box) {
    var def = ANIMS[box.getAttribute('data-anim')];
    var svg = box.querySelector('svg');
    var btn = box.querySelector('.pj-pause');
    if (!def || !svg) return;

    var state = def.init(svg, box);
    var total = def.loop + (def.hold || 0);
    var t = 0;
    var last = null;
    var raf = null;
    var inView = false;
    var paused = false;

    // lets buttons/sliders on the page redraw the current frame
    box._pjState = state;
    box._pjRedraw = function () {
      def.render(state, reduceMotion.matches ? def.loop : t);
    };

    function frame(now) {
      if (last !== null) t = (t + (now - last) / 1000) % total;
      last = now;
      def.render(state, t);
      raf = requestAnimationFrame(frame);
    }

    function start() {
      if (raf || paused || !inView || reduceMotion.matches) return;
      last = null;
      raf = requestAnimationFrame(frame);
    }

    function stop() {
      if (raf) cancelAnimationFrame(raf);
      raf = null;
    }

    function showStill() {
      stop();
      def.render(state, def.loop);
      if (btn) btn.hidden = true;
    }

    if (btn) {
      btn.addEventListener('click', function () {
        paused = !paused;
        btn.setAttribute('aria-pressed', paused ? 'true' : 'false');
        btn.innerHTML = paused
          ? '<i class="bi bi-play-fill" aria-hidden="true"></i> Play'
          : '<i class="bi bi-pause-fill" aria-hidden="true"></i> Pause';
        if (paused) stop(); else start();
      });
    }

    function applyMotionPref() {
      if (reduceMotion.matches) {
        showStill();
      } else {
        if (btn) btn.hidden = false;
        def.render(state, 0);
        start();
      }
    }

    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        inView = entries[0].isIntersecting;
        if (inView) start(); else stop();
      }, { threshold: 0.25 }).observe(box);
    } else {
      inView = true;
    }

    if (reduceMotion.addEventListener) {
      reduceMotion.addEventListener('change', applyMotionPref);
    }
    applyMotionPref();
  }

  /* ---------- Small helpers for animation code ---------- */
  var PJ = (window.PJ = window.PJ || {});
  PJ.clamp = function (x, a, b) { return Math.min(b, Math.max(a, x)); };
  PJ.easeInOut = function (x) {
    x = PJ.clamp(x, 0, 1);
    return x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2;
  };
  PJ.rot = function (deg, cx, cy) {
    return 'rotate(' + deg.toFixed(3) + ' ' + cx + ' ' + cy + ')';
  };

  /* ---------- Section menu highlighting ---------- */
  function setupMenu(menu) {
    var links = Array.prototype.slice.call(menu.querySelectorAll('a[href^="#"]'));
    var map = {};
    links.forEach(function (a) {
      var el = document.getElementById(a.getAttribute('href').slice(1));
      if (el) map[el.id] = a;
    });
    if (!('IntersectionObserver' in window)) return;
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        links.forEach(function (a) { a.classList.remove('active'); });
        var a = map[e.target.id];
        if (!a) return;
        a.classList.add('active');
        // keep the active link visible in the horizontal menu on phones
        var ul = a.closest('ul');
        if (ul && ul.scrollWidth > ul.clientWidth) {
          ul.scrollTo({ left: a.offsetLeft - 16, behavior: reduceMotion.matches ? 'auto' : 'smooth' });
        }
      });
    }, { rootMargin: '-30% 0px -60% 0px' });
    Object.keys(map).forEach(function (id) { io.observe(document.getElementById(id)); });
  }

  /* ---------- Button groups: one choice at a time ---------- */
  PJ.choice = function (group, onPick) {
    var btns = Array.prototype.slice.call(group.querySelectorAll('button'));
    btns.forEach(function (b) {
      b.addEventListener('click', function () {
        btns.forEach(function (o) { o.setAttribute('aria-pressed', o === b ? 'true' : 'false'); });
        onPick(b.getAttribute('data-value'), b);
      });
    });
  };

  /* ---------- Boot ---------- */
  function boot() {
    document.querySelectorAll('.pj-anim[data-anim]').forEach(setupAnim);
    document.querySelectorAll('.pj-menu').forEach(setupMenu);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
