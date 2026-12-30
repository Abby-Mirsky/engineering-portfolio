/**
 * My Adventures: shuffled photo strip (homepage), slideshow and collage (adventures page).
 * Every visit shows the photos in a new random order.
 */
(function () {
  "use strict";

  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function shuffleChildren(el) {
    var kids = Array.prototype.slice.call(el.children);
    for (var i = kids.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var tmp = kids[i]; kids[i] = kids[j]; kids[j] = tmp;
    }
    kids.forEach(function (k) { el.appendChild(k); });
    return kids;
  }

  /* ---------- Homepage: endless sliding strip ---------- */
  document.querySelectorAll('.adv-track').forEach(function (track) {
    var kids = shuffleChildren(track);
    if (reduceMotion) return;
    // Duplicate the row so the loop is seamless; copies are hidden from screen readers.
    kids.forEach(function (k) {
      var copy = k.cloneNode(true);
      copy.alt = '';
      copy.setAttribute('aria-hidden', 'true');
      track.appendChild(copy);
    });
    track.classList.add('is-moving');
  });

  /* ---------- Adventures page: collage ---------- */
  document.querySelectorAll('.adv-wall').forEach(function (wall) {
    var tiles = shuffleChildren(wall);
    if (reduceMotion || !('IntersectionObserver' in window)) return;
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
      });
    }, { rootMargin: '0px 0px -40px 0px' });
    tiles.forEach(function (t, i) {
      t.classList.add('adv-reveal');
      t.style.transitionDelay = (i % 3) * 90 + 'ms';
      io.observe(t);
    });
  });

  /* ---------- Adventures page: slideshow ---------- */
  document.querySelectorAll('.adv-show').forEach(function (show) {
    var stage = show.querySelector('.adv-stage');
    var slides = shuffleChildren(stage);
    var n = slides.length;
    var counter = show.querySelector('.adv-count');
    var bar = show.querySelector('.adv-bar span');
    var pauseBtn = show.querySelector('.adv-pause');
    var DURATION = 5000;
    var current = 0;
    var timer = null;
    var paused = reduceMotion;

    function load(slide) {
      slide.querySelectorAll('img[data-src]').forEach(function (img) {
        img.src = img.getAttribute('data-src');
        img.removeAttribute('data-src');
      });
    }

    function schedule() {
      clearTimeout(timer);
      bar.classList.remove('run');
      void bar.offsetWidth; // restart the progress animation
      if (paused) return;
      bar.classList.add('run');
      timer = setTimeout(function () { go(current + 1); }, DURATION);
    }

    function go(k) {
      slides[current].classList.remove('on');
      slides[current].setAttribute('aria-hidden', 'true');
      current = (k + n) % n;
      load(slides[current]);
      load(slides[(current + 1) % n]); // preload the next one
      slides[current].classList.add('on');
      slides[current].removeAttribute('aria-hidden');
      counter.textContent = (current + 1) + ' / ' + n;
      schedule();
    }

    function setPaused(p) {
      paused = p;
      pauseBtn.innerHTML = p ? '<i class="bi bi-play-fill"></i>' : '<i class="bi bi-pause-fill"></i>';
      pauseBtn.setAttribute('aria-label', p ? 'Play slideshow' : 'Pause slideshow');
      schedule();
    }

    show.querySelector('.adv-prev').addEventListener('click', function () { go(current - 1); });
    show.querySelector('.adv-next').addEventListener('click', function () { go(current + 1); });
    pauseBtn.addEventListener('click', function () { setPaused(!paused); });

    show.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft') { go(current - 1); e.preventDefault(); }
      if (e.key === 'ArrowRight') { go(current + 1); e.preventDefault(); }
    });

    var startX = null;
    show.addEventListener('touchstart', function (e) { startX = e.touches[0].clientX; }, { passive: true });
    show.addEventListener('touchend', function (e) {
      if (startX === null) return;
      var dx = e.changedTouches[0].clientX - startX;
      if (Math.abs(dx) > 40) go(dx < 0 ? current + 1 : current - 1);
      startX = null;
    });

    document.addEventListener('visibilitychange', function () {
      if (document.hidden) { clearTimeout(timer); bar.classList.remove('run'); }
      else schedule();
    });

    if (reduceMotion) setPaused(true);
    go(0);
  });
})();
