/*
 * One Book One Life — PDF flipbook
 * pdf.js (Mozilla, Apache-2.0) renders each PDF page to an image,
 * StPageFlip (page-flip, MIT) turns them into a realistic page-turning book.
 */
import * as pdfjsLib from '../vendor/pdf.min.mjs';

const root = document.querySelector('[data-flipbook]');
if (root) init(root);

function waitForPageFlip() {
  return new Promise((resolve) => {
    if (window.St && window.St.PageFlip) return resolve(window.St);
    const t = setInterval(() => {
      if (window.St && window.St.PageFlip) { clearInterval(t); resolve(window.St); }
    }, 30);
  });
}

function init(rootEl) {
  pdfjsLib.GlobalWorkerOptions.workerSrc = rootEl.dataset.worker;

  const stage = rootEl.querySelector('[data-stage]');
  const loading = rootEl.querySelector('[data-loading]');
  const progress = rootEl.querySelector('[data-progress]');
  const elCurrent = rootEl.querySelector('[data-current]');
  const elTotal = rootEl.querySelector('[data-total]');
  const btnPrev = rootEl.querySelector('[data-prev]');
  const btnNext = rootEl.querySelector('[data-next]');
  const btnFull = rootEl.querySelector('[data-fullscreen]');
  const download = rootEl.querySelector('[data-download]');
  const langs = rootEl.querySelector('.flipbook__langs');

  let flip = null;
  let pdf = null;
  let ratio = 1.414;
  let token = 0;
  let total = 0;
  let rtl = false; // right-to-left books (e.g. Arabic): pages are reversed and read from the end
  const objectUrls = [];

  const dpr = Math.min(window.devicePixelRatio || 1, 2);

  function sizeStage() {
    // Keep the whole spread visible: limit width by the available height.
    const fs = document.fullscreenElement === rootEl;
    const availH = (fs ? window.innerHeight - 170 : window.innerHeight * 0.78);
    const portrait = singleMode();
    const maxW = (availH / ratio) * (portrait ? 1 : 2);
    stage.style.maxWidth = fs ? Math.floor(maxW) + 'px' : Math.min(1120, Math.floor(maxW)) + 'px';
  }

  // One page at a time on narrow screens, and for landscape books
  // (two landscape pages side by side would be far too small to read).
  function singleMode() { return stage.clientWidth < 720 || ratio < 0.85; }

  function updateCount() {
    if (!flip) return;
    const i = flip.getCurrentPageIndex();
    const orientation = flip.getOrientation();
    let shown = [i];
    if (orientation === 'landscape' && i > 0 && i < total - 1) {
      const left = i % 2 === 1 ? i : i - 1;
      shown = [left, Math.min(left + 1, total - 1)];
    }
    // Page numbers in reading order (reversed for right-to-left books)
    const nums = [...new Set(shown.map((k) => (rtl ? total - k : k + 1)))].sort((a, b) => a - b);
    elCurrent.textContent = nums.join('–');
    btnPrev.disabled = i <= 0;
    btnNext.disabled = i >= total - 1 || (orientation === 'landscape' && i >= total - 2 && total % 2 === 0 && i !== 0);
  }

  // A "virtual page" is either a whole PDF page, or one half of a double-page spread.
  async function renderPage(vpage, img, targetWidth, myToken) {
    const page = await pdf.getPage(vpage.num);
    if (myToken !== token) return;
    const base = page.getViewport({ scale: 1 });
    const pageWidth = vpage.half ? base.width / 2 : base.width;
    const scale = (targetWidth * dpr) / pageWidth;
    const viewport = page.getViewport({ scale });
    const canvas = document.createElement('canvas');
    canvas.width = Math.ceil(vpage.half ? viewport.width / 2 : viewport.width);
    canvas.height = Math.ceil(viewport.height);
    const ctx = canvas.getContext('2d', { alpha: false });
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    const shift = vpage.half === 'right' ? -viewport.width / 2 : 0;
    await page.render({ canvasContext: ctx, viewport, transform: [1, 0, 0, 1, shift, 0] }).promise;
    if (myToken !== token) return;
    // Show the canvas itself (no re-encoding: much faster for big books)
    canvas.setAttribute('role', 'img');
    canvas.setAttribute('aria-label', img.alt);
    canvas.className = 'page__render';
    img.replaceWith(canvas);
    // Then, off the critical path, swap it for a compressed image to free memory
    // (dozens of full-size canvases would exceed mobile browsers' limits).
    canvas.toBlob((blob) => {
      if (!blob || myToken !== token) return;
      const url = URL.createObjectURL(blob);
      objectUrls.push(url);
      const im = new Image();
      im.alt = img.alt;
      im.src = url;
      im.decode().then(() => {
        if (!canvas.isConnected) return;
        canvas.replaceWith(im);
        canvas.width = canvas.height = 0;
      }).catch(() => {});
    }, 'image/jpeg', 0.9);
  }

  // Detect double-page spreads (pages about twice as wide as the single pages) and split them.
  async function buildPages() {
    const sizes = [];
    for (let n = 1; n <= pdf.numPages; n++) {
      const v = (await pdf.getPage(n)).getViewport({ scale: 1 });
      sizes.push({ n, w: v.width, h: v.height, a: v.width / v.height });
    }
    const minAspect = Math.min(...sizes.map((s) => s.a));
    const maxAspect = Math.max(...sizes.map((s) => s.a));
    // If every page is a spread (no single page to compare with), wide landscape pages are spreads.
    const single = maxAspect / minAspect > 1.6 ? minAspect : (minAspect > 1.6 ? minAspect / 2 : minAspect);
    const list = [];
    sizes.forEach((s) => {
      // In a right-to-left book the right half of a spread is read first.
      if (s.a > single * 1.6) {
        if (rtl) list.push({ num: s.n, half: 'right' }, { num: s.n, half: 'left' });
        else list.push({ num: s.n, half: 'left' }, { num: s.n, half: 'right' });
      }
      else list.push({ num: s.n, half: null });
    });
    return { list, ratio: 1 / single };
  }

  function cleanup() {
    if (flip) { try { flip.destroy(); } catch (e) { /* ignore */ } flip = null; }
    objectUrls.splice(0).forEach((u) => URL.revokeObjectURL(u));
    if (pdf) { pdf.destroy(); pdf = null; }
    const old = stage.querySelector('[data-book]');
    const fresh = document.createElement('div');
    fresh.className = 'flipbook__book';
    fresh.setAttribute('data-book', '');
    fresh.dir = 'ltr';
    if (old) old.replaceWith(fresh); else stage.appendChild(fresh);
    return fresh;
  }

  async function load(url, isRtl) {
    const myToken = ++token;
    rtl = !!isRtl;
    btnPrev.setAttribute('aria-label', rtl ? 'Next page' : 'Previous page');
    btnNext.setAttribute('aria-label', rtl ? 'Previous page' : 'Next page');
    rootEl.classList.remove('is-ready', 'is-error');
    progress.textContent = '';
    const bookEl = cleanup();

    try {
      const task = pdfjsLib.getDocument({ url, isEvalSupported: false });
      task.onProgress = ({ loaded, total: t }) => {
        if (t) progress.textContent = Math.round((loaded / t) * 100) + '%';
      };
      pdf = await task.promise;
      if (myToken !== token) return;

      const built = await buildPages();
      if (myToken !== token) return;
      const vpages = rtl ? built.list.slice().reverse() : built.list;
      total = vpages.length;
      elTotal.textContent = total;
      ratio = built.ratio;
      sizeStage();

      const narrow = singleMode();
      const pageW = Math.round(Math.min(stage.clientWidth / (narrow ? 1 : 2), 700));
      const pageH = Math.round(pageW * ratio);

      const imgs = [];
      for (let i = 1; i <= total; i++) {
        const div = document.createElement('div');
        div.className = 'page';
        if (i === 1 || i === total) div.dataset.density = 'hard';
        const img = document.createElement('img');
        img.alt = rootEl.dataset.title + ' — page ' + (rtl ? total - i + 1 : i);
        img.decoding = 'async';
        img.src = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 ' + Math.round(10 * ratio) + '"><rect width="100%" height="100%" fill="#fffdf7"/></svg>');
        div.appendChild(img);
        bookEl.appendChild(div);
        imgs.push(img);
      }

      const renderWidth = Math.min(pageW, 900);
      // First spread right away (the end of the array for right-to-left books), then the rest in the background.
      const firstIdx = (rtl ? [total - 1, total - 2, total - 3] : [0, 1, 2]).filter((k) => k >= 0 && k < total);
      await Promise.all(firstIdx.map((k) => renderPage(vpages[k], imgs[k], renderWidth, myToken)));
      if (myToken !== token) return;

      const St = await waitForPageFlip();
      flip = new St.PageFlip(bookEl, {
        width: pageW,
        height: pageH,
        size: 'stretch',
        // On narrow screens, a two-page spread is impossible: one page at a time.
        minWidth: narrow ? Math.ceil(stage.clientWidth / 2) + 1 : 140,
        maxWidth: 1400,
        minHeight: Math.round((narrow ? Math.ceil(stage.clientWidth / 2) + 1 : 140) * ratio),
        maxHeight: Math.round(1400 * ratio),
        showCover: true,
        drawShadow: true,
        maxShadowOpacity: 0.45,
        flippingTime: 850,
        usePortrait: true,
        mobileScrollSupport: false,
        autoSize: true,
      });
      flip.loadFromHTML(bookEl.querySelectorAll('.page'));
      if (rtl) flip.turnToPage(total - 1);
      flip.on('flip', updateCount);
      flip.on('changeOrientation', updateCount);
      updateCount();
      rootEl.classList.add('is-ready');

      // Render the remaining pages in the background, always starting with the
      // pages around the one being read (so fast readers never meet blank pages).
      const done = new Set(firstIdx);
      const nextIndex = () => {
        const cur = flip ? flip.getCurrentPageIndex() : 0;
        for (let d = 0; d <= 5; d++) {
          for (const i of [cur + d, cur - d]) {
            if (i >= 0 && i < total && !done.has(i)) return i;
          }
        }
        for (let i = 0; i < total; i++) if (!done.has(i)) return i;
        return -1;
      };
      const worker = async () => {
        for (;;) {
          if (myToken !== token) return;
          const i = nextIndex();
          if (i < 0) return;
          done.add(i);
          await renderPage(vpages[i], imgs[i], renderWidth, myToken);
        }
      };
      await Promise.all([worker(), worker()]);
    } catch (err) {
      if (myToken !== token) return;
      console.error(err);
      rootEl.classList.add('is-error');
      loading.querySelector('p').innerHTML = 'Sorry, this book could not be opened here. <a href="' + url + '">Open the PDF</a>';
    }
  }

  btnPrev.addEventListener('click', () => flip && flip.flipPrev());
  btnNext.addEventListener('click', () => flip && flip.flipNext());

  document.addEventListener('keydown', (e) => {
    if (!flip || /input|textarea|select/i.test(e.target.tagName)) return;
    const r = rootEl.getBoundingClientRect();
    const visible = r.top < window.innerHeight * 0.6 && r.bottom > window.innerHeight * 0.4;
    if (!visible && document.fullscreenElement !== rootEl) return;
    if (e.key === 'ArrowRight') { flip.flipNext(); e.preventDefault(); }
    if (e.key === 'ArrowLeft') { flip.flipPrev(); e.preventDefault(); }
  });

  if (btnFull) {
    if (!document.fullscreenEnabled) btnFull.hidden = true;
    btnFull.addEventListener('click', () => {
      if (document.fullscreenElement) document.exitFullscreen();
      else rootEl.requestFullscreen().catch(() => {});
    });
    document.addEventListener('fullscreenchange', () => {
      sizeStage();
      requestAnimationFrame(() => { if (flip) flip.update(); updateCount(); });
    });
  }

  let resizeT;
  window.addEventListener('resize', () => {
    clearTimeout(resizeT);
    resizeT = setTimeout(() => { sizeStage(); if (flip) flip.update(); }, 150);
  });

  if (langs) {
    langs.addEventListener('click', (e) => {
      const tab = e.target.closest('[data-pdf]');
      if (!tab || tab.classList.contains('is-active')) return;
      langs.querySelectorAll('[data-pdf]').forEach((b) => {
        const on = b === tab;
        b.classList.toggle('is-active', on);
        b.setAttribute('aria-selected', String(on));
      });
      download.href = tab.dataset.pdf;
      load(tab.dataset.pdf, tab.hasAttribute('data-rtl'));
    });
  }

  document.querySelectorAll('[data-scroll-reader]').forEach((a) => {
    a.addEventListener('click', (e) => {
      e.preventDefault();
      document.getElementById('reader').scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  });

  // Start loading when the reader approaches the viewport
  const start = () => load(stage.dataset.pdf, stage.hasAttribute('data-rtl'));
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      if (entries.some((en) => en.isIntersecting)) { io.disconnect(); start(); }
    }, { rootMargin: '600px 0px' });
    io.observe(rootEl);
  } else {
    start();
  }
}
