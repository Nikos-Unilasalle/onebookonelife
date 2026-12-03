/* One Book One Life — site interactions (no dependencies) */
(function () {
  'use strict';
  document.documentElement.classList.add('js');

  // Header shadow on scroll
  var header = document.querySelector('[data-header]');
  if (header) {
    var onScroll = function () { header.classList.toggle('is-scrolled', window.scrollY > 8); };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
  }

  // Mobile navigation
  var toggle = document.querySelector('[data-nav-toggle]');
  var nav = document.getElementById('site-nav');
  if (toggle && nav) {
    var setOpen = function (open) {
      toggle.setAttribute('aria-expanded', String(open));
      nav.classList.toggle('is-open', open);
    };
    toggle.addEventListener('click', function () { setOpen(toggle.getAttribute('aria-expanded') !== 'true'); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') setOpen(false); });
    nav.addEventListener('click', function (e) { if (e.target.closest('a')) setOpen(false); });
  }

  // Reveal on scroll
  var reveals = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window && reveals.length) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) { entry.target.classList.add('is-visible'); io.unobserve(entry.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    reveals.forEach(function (el) { io.observe(el); });
  } else {
    reveals.forEach(function (el) { el.classList.add('is-visible'); });
  }

  // YouTube: load the player only when asked (privacy-enhanced domain)
  document.addEventListener('click', function (e) {
    var btn = e.target.closest('[data-youtube]');
    if (!btn || btn.classList.contains('is-playing')) return;
    var id = btn.getAttribute('data-youtube');
    var iframe = document.createElement('iframe');
    iframe.src = 'https://www.youtube-nocookie.com/embed/' + encodeURIComponent(id) + '?autoplay=1&rel=0&modestbranding=1';
    iframe.title = btn.getAttribute('aria-label') || 'YouTube video';
    iframe.allow = 'accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture; fullscreen';
    iframe.allowFullscreen = true;
    btn.classList.add('is-playing');
    btn.innerHTML = '';
    btn.appendChild(iframe);
  });

  // Testimonies: filter by continent
  var filters = document.querySelector('[data-filters]');
  if (filters) {
    var cards = document.querySelectorAll('[data-testimonies] .testimony');
    filters.addEventListener('click', function (e) {
      var chip = e.target.closest('[data-filter]');
      if (!chip) return;
      var value = chip.getAttribute('data-filter');
      filters.querySelectorAll('[data-filter]').forEach(function (c) {
        var on = c === chip;
        c.classList.toggle('is-active', on);
        c.setAttribute('aria-pressed', String(on));
      });
      cards.forEach(function (card) {
        card.hidden = value !== 'all' && card.getAttribute('data-continent') !== value;
      });
    });
  }
})();

/* Calaméo reader (books without a PDF): loaded only on click */
(function () {
  'use strict';
  var root = document.querySelector('[data-calameo]');
  if (!root) return;
  var stage = root.querySelector('[data-calameo-stage]');
  var tabs = root.querySelectorAll('[data-bkcode]');
  var current = tabs.length ? tabs[0].getAttribute('data-bkcode') : null;
  var started = false;

  function show(code) {
    var iframe = stage.querySelector('iframe');
    if (!iframe) {
      stage.innerHTML = '';
      iframe = document.createElement('iframe');
      iframe.setAttribute('allowfullscreen', '');
      iframe.setAttribute('allow', 'fullscreen');
      iframe.title = 'Book reader';
      stage.appendChild(iframe);
      stage.classList.add('is-playing');
    }
    iframe.src = 'https://v.calameo.com/?bkcode=' + encodeURIComponent(code) + '&mode=viewer&showsharemenu=false';
  }

  root.addEventListener('click', function (e) {
    if (e.target.closest('[data-calameo-open]')) { started = true; show(current); return; }
    var tab = e.target.closest('[data-bkcode]');
    if (!tab || tab.classList.contains('is-static') || tab.classList.contains('is-active')) return;
    tabs.forEach(function (t) {
      var on = t === tab;
      t.classList.toggle('is-active', on);
      t.setAttribute('aria-selected', String(on));
    });
    current = tab.getAttribute('data-bkcode');
    if (started) show(current);
  });
})();
