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

/* Video lightbox (testimonies): the video opens large, centred, over the page */
(function () {
  'use strict';
  var dialog = null;
  var lastTrigger = null;

  function build() {
    dialog = document.createElement('dialog');
    dialog.className = 'lightbox';
    dialog.setAttribute('aria-label', 'Video');
    dialog.innerHTML =
      '<div class="lightbox__inner">' +
        '<button type="button" class="lightbox__close" aria-label="Close">' +
          '<svg viewBox="0 0 24 24" class="icon" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></svg>' +
        '</button>' +
        '<div class="lightbox__frame"></div>' +
        '<div class="lightbox__meta"><p class="lightbox__title display-type"></p><p class="lightbox__caption"></p></div>' +
      '</div>';
    document.body.appendChild(dialog);
    dialog.querySelector('.lightbox__close').addEventListener('click', close);
    // click on the dark backdrop (outside the inner box) closes
    dialog.addEventListener('click', function (e) { if (e.target === dialog) close(); });
    dialog.addEventListener('close', function () {
      dialog.querySelector('.lightbox__frame').innerHTML = '';
      document.documentElement.classList.remove('has-lightbox');
      if (lastTrigger) lastTrigger.focus();
    });
  }

  function open(btn) {
    if (!dialog) build();
    lastTrigger = btn;
    var id = btn.getAttribute('data-lightbox');
    var frame = dialog.querySelector('.lightbox__frame');
    frame.classList.toggle('is-vertical', btn.hasAttribute('data-vertical'));
    var iframe = document.createElement('iframe');
    iframe.src = 'https://www.youtube-nocookie.com/embed/' + encodeURIComponent(id) + '?autoplay=1&rel=0&modestbranding=1';
    iframe.title = btn.getAttribute('aria-label') || 'Video';
    iframe.allow = 'accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture; fullscreen';
    iframe.allowFullscreen = true;
    frame.innerHTML = '';
    frame.appendChild(iframe);
    dialog.querySelector('.lightbox__title').textContent = btn.getAttribute('data-title') || '';
    dialog.querySelector('.lightbox__caption').textContent = btn.getAttribute('data-caption') || '';
    document.documentElement.classList.add('has-lightbox');
    if (typeof dialog.showModal === 'function') dialog.showModal(); else dialog.setAttribute('open', '');
    dialog.querySelector('.lightbox__close').focus();
  }

  function close() {
    if (!dialog) return;
    if (typeof dialog.close === 'function') dialog.close(); else { dialog.removeAttribute('open'); dialog.dispatchEvent(new Event('close')); }
  }

  document.addEventListener('click', function (e) {
    var btn = e.target.closest('[data-lightbox]');
    if (!btn) return;
    e.preventDefault();
    open(btn);
  });
})();
