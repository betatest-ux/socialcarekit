// SocialCareKit: Modern theme behaviour. Light/dark switch, header state, back-to-top, and the
// animations chosen in the editor's theme settings (<html class="motion-rich|motion-subtle|motion-none">).
// Nothing here is sent anywhere: the light/dark choice is kept on this device only (sck_scheme_v1).
(function () {
  'use strict';
  var root = document.documentElement;
  var KEY = 'sck_scheme_v1';
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var rich = root.classList.contains('motion-rich') && !reduce;
  var anyMotion = !root.classList.contains('motion-none') && !reduce;

  // ---- Light / dark switch -------------------------------------------------
  var sysDark = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
  var current = function () {
    var set = root.getAttribute('data-scheme');
    return set || (sysDark && sysDark.matches ? 'dark' : 'light');
  };
  var sync = function () {
    var now = current();
    root.setAttribute('data-scheme-now', now);
    var meta = document.querySelector('meta[name="theme-color"][data-dynamic]');
    if (meta) meta.setAttribute('content', getComputedStyle(root).getPropertyValue('--c-header').trim() || meta.content);
    document.querySelectorAll('[data-scheme-toggle]').forEach(function (b) {
      b.setAttribute('aria-pressed', now === 'dark' ? 'true' : 'false');
      b.setAttribute('title', now === 'dark' ? 'Switch to light mode' : 'Switch to dark mode');
    });
  };
  sync();
  if (sysDark && sysDark.addEventListener) sysDark.addEventListener('change', sync);
  document.querySelectorAll('[data-scheme-toggle]').forEach(function (btn) {
    btn.addEventListener('click', function (ev) {
      var next = current() === 'dark' ? 'light' : 'dark';
      var apply = function () {
        // Back to "follow the device" when the choice matches the device anyway.
        var device = sysDark && sysDark.matches ? 'dark' : 'light';
        try {
          if (next === device) localStorage.removeItem(KEY); else localStorage.setItem(KEY, next);
        } catch (e) { /* storage blocked: still switch for this page */ }
        if (next === device) root.removeAttribute('data-scheme'); else root.setAttribute('data-scheme', next);
        sync();
      };
      if (!anyMotion || !document.startViewTransition) { apply(); return; }
      // A circle of the new colours grows out from the switch.
      var r = btn.getBoundingClientRect();
      var x = r.left + r.width / 2, y = r.top + r.height / 2;
      var end = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
      root.classList.add('is-scheme-switch');
      var t = document.startViewTransition(apply);
      t.ready.then(function () {
        root.animate({ clipPath: ['circle(0px at ' + x + 'px ' + y + 'px)', 'circle(' + end + 'px at ' + x + 'px ' + y + 'px)'] },
          { duration: 650, easing: 'cubic-bezier(.22,.8,.24,1)', pseudoElement: '::view-transition-new(root)' });
      }).catch(function () {});
      t.finished.finally(function () { root.classList.remove('is-scheme-switch'); });
      ev.preventDefault();
    });
  });

  // ---- Header, progress bar, back to top ------------------------------------
  var header = document.querySelector('.site-header');
  var progress = document.querySelector('.scroll-progress');
  var toTop = document.querySelector('[data-to-top]');
  var hero = document.querySelector('.hero');
  var ticking = false;
  var onScroll = function () {
    ticking = false;
    var y = window.scrollY || 0;
    if (header) header.classList.toggle('is-scrolled', y > 8);
    if (toTop) toTop.classList.toggle('show', y > 700);
    if (progress) {
      var max = document.documentElement.scrollHeight - innerHeight;
      progress.style.setProperty('--progress', max > 0 ? Math.min(1, y / max).toFixed(4) : 0);
    }
    if (rich && hero && y < hero.offsetHeight + 200) hero.style.setProperty('--sy', Math.round(y));
  };
  window.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  onScroll();
  if (toTop) toTop.addEventListener('click', function () {
    window.scrollTo({ top: 0, behavior: anyMotion ? 'smooth' : 'auto' });
    var skip = document.getElementById('main');
    if (skip) { skip.setAttribute('tabindex', '-1'); skip.focus({ preventScroll: true }); }
  });

  // Staggered menu items on phones.
  document.querySelectorAll('.site-nav ul > li').forEach(function (li, i) { li.style.setProperty('--i', i); });

  if (!rich) return;

  // ---- Scroll reveal ---------------------------------------------------------
  var SEL = [
    'main .section h2', 'main .grid > *', 'main .tool-panel', 'main .related-block', 'main .faq-item', 'main .summary-box',
    'main .kit-panel', 'main .kit-stat', 'main .search-result', 'main .topic-links > li', 'main .article-body > h2',
    'main .quiz', 'main .notice', 'main .course-modules > li', 'main .card-wrap', '.site-footer .footer-grid > *',
  ].join(',');
  if ('IntersectionObserver' in window) {
    var vh = innerHeight;
    var items = [];
    document.querySelectorAll(SEL).forEach(function (el) {
      if (el.closest('.pref-card, .hero, [data-no-reveal], .rv')) return;
      // Only what starts below the fold animates in; what is already on screen stays put.
      if (el.getBoundingClientRect().top < vh * 0.92) return;
      el.classList.add('rv');
      items.push(el);
    });
    var io = new IntersectionObserver(function (entries) {
      var batch = entries.filter(function (e) { return e.isIntersecting; });
      batch.forEach(function (e, i) {
        e.target.style.setProperty('--rv-d', Math.min(i, 6) * 70 + 'ms');
        e.target.classList.add('rv-in');
        io.unobserve(e.target);
        setTimeout(function () { e.target.classList.remove('rv', 'rv-in'); e.target.style.removeProperty('--rv-d'); }, 1400);
      });
    }, { rootMargin: '0px 0px -6% 0px', threshold: 0.08 });
    items.forEach(function (el) { io.observe(el); });
    // Printing or saving the page shows everything.
    window.addEventListener('beforeprint', function () { items.forEach(function (el) { el.classList.remove('rv'); }); });
  }

  // ---- Count up the numbers in the hero ---------------------------------------
  document.querySelectorAll('[data-count]').forEach(function (el) {
    var target = parseInt(el.getAttribute('data-count'), 10);
    if (!(target > 0)) return;
    var suffix = el.getAttribute('data-suffix') || '';
    var start = null, dur = 1400;
    el.textContent = '0' + suffix;
    var step = function (ts) {
      if (start === null) start = ts;
      var p = Math.min(1, (ts - start) / dur);
      var eased = 1 - Math.pow(1 - p, 4);
      el.textContent = Math.round(target * eased) + suffix;
      if (p < 1) requestAnimationFrame(step);
    };
    setTimeout(function () { requestAnimationFrame(step); }, 350);
  });

  // ---- Card spotlight follows the pointer ---------------------------------------
  document.addEventListener('pointermove', function (ev) {
    if (ev.pointerType !== 'mouse') return;
    var card = ev.target.closest && ev.target.closest('.card');
    if (!card) return;
    var r = card.getBoundingClientRect();
    card.style.setProperty('--mx', (ev.clientX - r.left) + 'px');
    card.style.setProperty('--my', (ev.clientY - r.top) + 'px');
  }, { passive: true });

  // ---- Button ripple -----------------------------------------------------------
  document.addEventListener('pointerdown', function (ev) {
    var btn = ev.target.closest && ev.target.closest('.btn');
    if (!btn || btn.disabled) return;
    var r = btn.getBoundingClientRect();
    var size = Math.max(r.width, r.height) * 2;
    var dot = document.createElement('span');
    dot.className = 'ripple';
    dot.setAttribute('aria-hidden', 'true');
    dot.style.width = dot.style.height = size + 'px';
    dot.style.left = (ev.clientX - r.left - size / 2) + 'px';
    dot.style.top = (ev.clientY - r.top - size / 2) + 'px';
    btn.appendChild(dot);
    setTimeout(function () { dot.remove(); }, 700);
  });
})();
