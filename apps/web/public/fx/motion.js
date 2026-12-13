/* A&H Solutions motion layer. Progressive enhancement only: the pages are complete and readable without it.
   GSAP (ScrollTrigger, SplitText), Lenis smooth scroll, a hero network canvas, counters, magnetic CTAs and card spotlights. */
(function () {
  'use strict';
  var d = document, root = d.documentElement;
  var header = d.querySelector('header');
  var menu = d.getElementById('v6-mobile-menu');
  var menuButton = d.getElementById('v6-menu-btn');
  var hero = Array.from(d.querySelectorAll('section')).find(function (section) {
    return !header || (header.compareDocumentPosition(section) & 4);
  });
  var main = d.querySelector('main') || hero;

  if (main) {
    if (!main.id) main.id = 'fx-main';
    if (!main.hasAttribute('tabindex')) main.tabIndex = -1;
    var skip = d.createElement('a');
    skip.className = 'fx-skip';
    skip.href = '#' + main.id;
    skip.textContent = 'Skip to content';
    skip.addEventListener('click', function () { main.focus({ preventScroll: true }); });
    d.body.insertBefore(skip, d.body.firstChild);
  }

  if (menu && menuButton) {
    var menuIcon = menuButton.querySelector('svg');
    if (menuIcon) {
      menuIcon.classList.add('fx-menu-icon');
      menuIcon.setAttribute('aria-hidden', 'true');
      menuIcon.setAttribute('stroke-linecap', 'round');
      menuIcon.replaceChildren(...[7, 12, 17].map(function (y) {
        var path = d.createElementNS(menuIcon.namespaceURI, 'path');
        path.setAttribute('d', 'M4 ' + y + 'h16');
        return path;
      }));
    }
    function syncMenu() {
      var open = !menu.classList.contains('hidden');
      menuButton.setAttribute('aria-expanded', String(open));
      root.classList.toggle('fx-menu-open', open);
    }
    menuButton.setAttribute('aria-controls', menu.id);
    menu.setAttribute('role', 'navigation');
    menu.setAttribute('aria-label', 'Mobile');
    syncMenu();
    new MutationObserver(syncMenu).observe(menu, { attributes: true, attributeFilter: ['class'] });
    d.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && !menu.classList.contains('hidden')) {
        menu.classList.add('hidden');
        menuButton.focus();
      }
    });
    d.addEventListener('focusin', function (event) {
      if (!menu.classList.contains('hidden') && !menu.contains(event.target) && !menuButton.contains(event.target)) {
        menu.classList.add('hidden');
      }
    });
    d.addEventListener('click', function (event) {
      if (!menu.classList.contains('hidden') && !menu.contains(event.target) && !menuButton.contains(event.target)) {
        menu.classList.add('hidden');
      }
    });
    var desktop = matchMedia('(min-width: 1024px)');
    desktop.addEventListener('change', function (event) {
      if (event.matches) menu.classList.add('hidden');
    });
    menu.querySelectorAll('a').forEach(function (link) {
      if (link.pathname === location.pathname) link.setAttribute('aria-current', 'page');
      link.addEventListener('click', function () { menu.classList.add('hidden'); });
    });
  }

  /* ---------- Announcement ticker (phones) ---------- */
  var banner = d.getElementById('top-banner');
  if (banner && banner.firstElementChild) {
    var bannerContent = banner.firstElementChild;
    var tickerMedia = matchMedia('(max-width: 767px) and (prefers-reduced-motion: no-preference)');
    var tickerRow = d.createElement('div');
    tickerRow.className = 'fx-row';

    function syncTicker() {
      if (tickerMedia.matches) {
        tickerRow.append(...bannerContent.childNodes);
        var copy = tickerRow.cloneNode(true);
        copy.setAttribute('aria-hidden', 'true');
        copy.querySelectorAll('a').forEach(function (link) { link.tabIndex = -1; });
        var track = d.createElement('div');
        track.className = 'fx-track';
        track.append(tickerRow, copy);
        bannerContent.appendChild(track);
      } else if (banner.classList.contains('fx-ticker-on')) {
        bannerContent.replaceChildren(...tickerRow.childNodes);
      }
      banner.classList.toggle('fx-ticker-on', tickerMedia.matches);
    }

    syncTicker();
    tickerMedia.addEventListener('change', syncTicker);
  }

  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce || !window.gsap || !window.ScrollTrigger) return;

  var gsap = window.gsap, ScrollTrigger = window.ScrollTrigger, SplitText = window.SplitText;
  gsap.registerPlugin(ScrollTrigger);
  if (SplitText) gsap.registerPlugin(SplitText);

  var nav = navigator;
  var fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  var small = matchMedia('(max-width: 767px)').matches;
  var weak = (nav.deviceMemory && nav.deviceMemory < 4) || (nav.hardwareConcurrency && nav.hardwareConcurrency < 4) || (nav.connection && nav.connection.saveData);
  root.classList.add('fx-on');

  function safe(fn) { try { fn(); } catch (e) { if (window.console) console.warn('[fx]', e); } }
  function $$(sel, ctx) { return [].slice.call((ctx || d).querySelectorAll(sel)); }
  function hidden(el) { return !!el.closest('.hidden'); }

  var sections = $$('section');
  var claimed = typeof WeakSet === 'function' ? new WeakSet() : { has: function () { return false; }, add: function () {} };

  /* ---------- Smooth scroll (desktop pointers only; touch keeps native momentum) ---------- */
  var lenis = null;
  safe(function () {
    if (!window.Lenis || weak || !fine) return;
    lenis = new window.Lenis({ lerp: 0.1, smoothWheel: true });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(function (t) { lenis.raf(t * 1000); });
    gsap.ticker.lagSmoothing(0);
    d.addEventListener('click', function (e) {
      var link = e.target.closest && e.target.closest('a[href^="#"]');
      if (!link || link.getAttribute('href') === '#') return;
      var target = d.querySelector(link.getAttribute('href'));
      if (target) { e.preventDefault(); lenis.scrollTo(target, { offset: -90, duration: 1.2 }); }
    });
  });

  /* ---------- Scroll progress + header behaviour ---------- */
  safe(function () {
    var bar = d.createElement('div');
    bar.className = 'fx-progress'; bar.setAttribute('aria-hidden', 'true');
    d.body.appendChild(bar);
    gsap.fromTo(bar, { scaleX: 0 }, { scaleX: 1, ease: 'none', scrollTrigger: { start: 0, end: 'max', scrub: 0.2 } });
    if (!header) return;
    header.classList.add('fx-header');
    ScrollTrigger.create({
      start: 8, end: 'max',
      onToggle: function (self) { header.classList.toggle('fx-scrolled', self.isActive); },
      onUpdate: function (self) {
        var open = menu && !menu.classList.contains('hidden');
        header.classList.toggle('fx-hide', self.direction === 1 && self.scroll() > 240 && !open && innerWidth < 1024);
      }
    });
  });

  /* ---------- Hero network canvas ---------- */
  function lum(color) {
    var m = /(\d+)[, ]+(\d+)[, ]+(\d+)/.exec(color || '');
    return m ? 0.299 * m[1] + 0.587 * m[2] + 0.114 * m[3] : 255;
  }
  function constellation(host) {
    var canvas = d.createElement('canvas');
    canvas.className = 'fx-canvas'; canvas.setAttribute('aria-hidden', 'true');
    host.style.isolation = 'isolate';
    host.insertBefore(canvas, host.firstChild);
    var ctx = canvas.getContext('2d');
    if (!ctx) return;
    var dark = lum(getComputedStyle(host).backgroundColor) < 110;
    var ink = dark ? '255,255,255' : '14,34,53';
    var w = 0, h = 0, dpr = 1, nodes = [], pulses = [], running = false, last = 0, mouse = { x: -999, y: -999 };
    var reach = small ? 105 : 150;

    function resize() {
      var r = host.getBoundingClientRect();
      w = Math.max(1, r.width); h = Math.max(1, r.height);
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = w * dpr; canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      var count = Math.max(16, Math.min(small ? 26 : 62, Math.round(w * h / 17000)));
      nodes = [];
      for (var i = 0; i < count; i++) {
        nodes.push({ x: Math.random() * w, y: Math.random() * h, vx: (Math.random() - 0.5) * 0.28, vy: (Math.random() - 0.5) * 0.28, gold: i % 7 === 0 });
      }
    }
    function frame(time) {
      if (!running) return;
      var dt = Math.min(2, (time - last) / 16.7 || 1); last = time;
      ctx.clearRect(0, 0, w, h);
      var i, j, a, b, dx, dy, dist;
      for (i = 0; i < nodes.length; i++) {
        a = nodes[i];
        dx = a.x - mouse.x; dy = a.y - mouse.y; dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < 120 && dist > 0.1) { a.x += dx / dist * (120 - dist) * 0.012 * dt; a.y += dy / dist * (120 - dist) * 0.012 * dt; }
        a.x += a.vx * dt; a.y += a.vy * dt;
        if (a.x < -20) a.x = w + 20; else if (a.x > w + 20) a.x = -20;
        if (a.y < -20) a.y = h + 20; else if (a.y > h + 20) a.y = -20;
      }
      ctx.lineWidth = 1;
      for (i = 0; i < nodes.length; i++) {
        a = nodes[i];
        for (j = i + 1; j < nodes.length; j++) {
          b = nodes[j]; dx = a.x - b.x; dy = a.y - b.y;
          if (dx > reach || dx < -reach || dy > reach || dy < -reach) continue;
          dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < reach) {
            ctx.strokeStyle = 'rgba(' + ink + ',' + ((1 - dist / reach) * 0.15).toFixed(3) + ')';
            ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
            if (pulses.length < 5 && Math.random() < 0.0009 * dt) pulses.push({ a: a, b: b, t: 0 });
          }
        }
      }
      for (i = 0; i < nodes.length; i++) {
        a = nodes[i];
        ctx.fillStyle = a.gold ? 'rgba(217,164,38,.85)' : 'rgba(' + ink + ',.28)';
        ctx.beginPath(); ctx.arc(a.x, a.y, a.gold ? 2.4 : 1.6, 0, 6.2832); ctx.fill();
      }
      for (i = pulses.length - 1; i >= 0; i--) {
        var p = pulses[i]; p.t += 0.012 * dt;
        if (p.t >= 1) { pulses.splice(i, 1); continue; }
        var px = p.a.x + (p.b.x - p.a.x) * p.t, py = p.a.y + (p.b.y - p.a.y) * p.t;
        var g = ctx.createRadialGradient(px, py, 0, px, py, 9);
        g.addColorStop(0, 'rgba(217,164,38,.95)'); g.addColorStop(1, 'rgba(217,164,38,0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(px, py, 9, 0, 6.2832); ctx.fill();
      }
      requestAnimationFrame(frame);
    }
    function start() { if (running) return; running = true; last = performance.now(); requestAnimationFrame(frame); }
    function stop() { running = false; }
    resize();
    if (fine) {
      host.addEventListener('pointermove', function (e) { var r = host.getBoundingClientRect(); mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top; }, { passive: true });
      host.addEventListener('pointerleave', function () { mouse.x = mouse.y = -999; });
    }
    var resizeTimer;
    window.addEventListener('resize', function () { clearTimeout(resizeTimer); resizeTimer = setTimeout(resize, 200); });
    new IntersectionObserver(function (entries) { entries[0].isIntersecting && !d.hidden ? start() : stop(); }, { threshold: 0.01 }).observe(host);
    d.addEventListener('visibilitychange', function () { d.hidden ? stop() : start(); });
    gsap.fromTo(canvas, { opacity: 0 }, { opacity: 1, duration: 1.6, delay: 0.4, ease: 'power2.out' });
    gsap.to(canvas, { yPercent: 8, ease: 'none', scrollTrigger: { trigger: host, start: 'top top', end: 'bottom top', scrub: true } });
  }
  safe(function () { if (hero && !weak) constellation(hero); });

  /* ---------- Intro timeline ---------- */
  function splitLines(el, vars) {
    if (!SplitText) { return gsap.from(el, { y: 24, opacity: 0, duration: 0.9, ease: 'power3.out' }); }
    var out = null;
    SplitText.create(el, {
      type: 'lines', mask: 'lines', autoSplit: true,
      onSplit: function (self) {
        out = gsap.from(self.lines, Object.assign({ yPercent: 112, duration: 1.1, stagger: 0.09, ease: 'expo.out' }, vars || {}));
        return out;
      }
    });
    return out;
  }
  safe(function () {
    root.classList.add('fx-intro');
    var tl = gsap.timeline({ defaults: { ease: 'power3.out' }, onComplete: function () { root.classList.remove('fx-intro'); } });
    if (banner) tl.from(banner, { yPercent: -100, duration: 0.6, clearProps: 'transform' }, 0);
    if (header) tl.from(header, { y: -22, opacity: 0, duration: 0.75, clearProps: 'transform,opacity' }, 0.05);
    if (!hero) return;
    var h1 = hero.querySelector('h1');
    var wrap = hero.querySelector(':scope > .grid') || hero.querySelector(':scope > div > .grid') || hero.querySelector(':scope > div:not([class*="absolute"])') || hero;
    var cols = [].slice.call(wrap.children);
    cols.forEach(function (col, i) {
      var holdsTitle = h1 && (col === h1 || col.contains(h1));
      if (!holdsTitle) {
        if (!col.offsetParent) return;
        tl.from(col, { clipPath: 'inset(100% 0% 0% 0% round 999px)', y: 70, duration: 1.4, ease: 'expo.out', clearProps: 'clipPath,transform' }, 0.15 + i * 0.1);
        return;
      }
      var kids = col === h1 ? [h1] : [].slice.call(col.children);
      kids.forEach(function (el, j) {
        if (el === h1 || el.contains(h1)) {
          var split = el === h1 ? el : h1;
          tl.add(function () { splitLines(split, { delay: 0 }); }, 0.28);
        } else {
          tl.from(el, { y: 28, opacity: 0, duration: 0.85, clearProps: 'transform,opacity' }, 0.2 + j * 0.11);
        }
      });
    });
  });

  /* ---------- Scroll reveals ---------- */
  function batchIn(els, opts) {
    opts = opts || {};
    els = els.filter(function (el) { return el && !claimed.has(el) && !hidden(el) && !(hero && hero.contains(el)); });
    els.forEach(function (el) { claimed.add(el); });
    if (!els.length) return;
    gsap.set(els, { opacity: 0, y: opts.y || 34, scale: opts.scale || 1 });
    ScrollTrigger.batch(els, {
      start: opts.start || 'top 90%', once: true, interval: 0.08, batchMax: 8,
      onEnter: function (batch) {
        batch.forEach(function (el) { el.classList.add('fx-busy'); });
        gsap.to(batch, {
          opacity: 1, y: 0, scale: 1, duration: opts.duration || 0.95, ease: 'power3.out', stagger: opts.stagger || 0.09, overwrite: 'auto',
          clearProps: 'transform,opacity',
          onComplete: function () { batch.forEach(function (el) { el.classList.remove('fx-busy'); }); }
        });
      }
    });
  }
  safe(function () {
    sections.forEach(function (sec) {
      if (sec === hero || (small && sec.hasAttribute('data-fx-static-small'))) return;
      $$('h2', sec).forEach(function (h) {
        if (hidden(h) || claimed.has(h)) return;
        claimed.add(h);
        if (!SplitText) { batchIn([h]); return; }
        SplitText.create(h, {
          type: 'lines', mask: 'lines', autoSplit: true,
          onSplit: function (self) {
            return gsap.from(self.lines, { yPercent: 112, duration: 1.05, stagger: 0.09, ease: 'expo.out', scrollTrigger: { trigger: h, start: 'top 88%', once: true } });
          }
        });
      });
      batchIn($$('span.font-mono.uppercase', sec).filter(function (s) { return !s.closest('button,a,.grid > *') && !s.querySelector('*'); }), { y: 14, duration: 0.7 });
      $$('.grid,.fx-features,.fx-steps,.fx-others,.fx-faqs', sec).forEach(function (grid) {
        if (hidden(grid) || grid.closest('[data-fx-in]') || grid.children.length < 2 || grid.children.length > 24) return;
        var kids = [].slice.call(grid.children).filter(function (k) { return !/(^|\s)(absolute|hidden)(\s|$)/.test(k.className); });
        kids.forEach(function (k) { k.setAttribute('data-fx-in', ''); });
        batchIn(kids, { y: 44, scale: 0.97 });
      });
      batchIn($$('p', sec).filter(function (p) { return !p.closest('[data-fx-in],button,a,li,details,summary,.faq-toggle') && !p.closest('table'); }), { y: 22, duration: 0.85, stagger: 0.06 });
      batchIn($$('.card-3d,.card-3d-dark,table', sec).filter(function (c) { return !c.closest('[data-fx-in]') && c.tagName !== 'IMG'; }), { y: 38, scale: 0.98 });
      batchIn($$('a.rounded-full', sec).filter(function (a) { return !a.closest('[data-fx-in],header,#v6-mobile-menu'); }), { y: 18, duration: 0.7 });
      $$('img', sec).forEach(function (img) {
        if (hidden(img) || claimed.has(img) || (hero && hero.contains(img))) return;
        var host = img.parentElement;
        var clipped = host && getComputedStyle(host).overflow === 'hidden' && host.getBoundingClientRect().height > 80;
        if (clipped && !weak) {
          gsap.fromTo(img, { yPercent: -7, scale: 1.14 }, { yPercent: 7, scale: 1.14, ease: 'none', scrollTrigger: { trigger: host, start: 'top bottom', end: 'bottom top', scrub: true } });
        } else if (!clipped && !img.closest('[data-fx-in]')) {
          claimed.add(img);
          gsap.from(img, {
            clipPath: 'inset(14% 14% 14% 14% round 28px)', scale: 0.94, opacity: 0, duration: 1.2, ease: 'expo.out', clearProps: 'clipPath,transform,opacity',
            onStart: function () { img.classList.add('fx-busy'); }, onComplete: function () { img.classList.remove('fx-busy'); },
            scrollTrigger: { trigger: img, start: 'top 90%', once: true }
          });
        }
      });
    });
    var foot = d.querySelector('footer');
    if (foot) { var fg = foot.querySelector('.grid'); if (fg) batchIn([].slice.call(fg.children), { y: 30, start: 'top 98%' }); }
  });

  /* ---------- Count-up numbers ---------- */
  safe(function () {
    var re = /^([+\-−–]?)(\d[\d,]*)(\.\d+)?(\s?)(%|×|x|d|h|K|M|k|\+)?$/;
    $$('section *').forEach(function (el) {
      if (el.children.length || hidden(el) || el.closest('header,footer,button,a')) return;
      var text = (el.textContent || '').trim();
      if (!text || text.length > 9) return;
      var m = re.exec(text);
      if (!m) return;
      var raw = parseFloat(m[2].replace(/,/g, '') + (m[3] || ''));
      var plain = !m[3] && !m[5] && m[2].indexOf(',') < 0;
      if (plain && (raw < 10 || (raw >= 1900 && raw <= 2100))) return;
      var decimals = m[3] ? m[3].length - 1 : 0, comma = m[2].indexOf(',') > -1;
      var counter = { v: 0 };
      function fmt(v) {
        var s = v.toFixed(decimals);
        if (comma) { var p = s.split('.'); p[0] = p[0].replace(/\B(?=(\d{3})+(?!\d))/g, ','); s = p.join('.'); }
        return m[1] + s + m[4] + (m[5] || '');
      }
      ScrollTrigger.create({
        trigger: el, start: 'top 92%', once: true,
        onEnter: function () {
          el.textContent = fmt(0);
          gsap.to(counter, { v: raw, duration: 1.8, ease: 'power2.out', onUpdate: function () { el.textContent = fmt(counter.v); }, onComplete: function () { el.textContent = text; } });
        }
      });
    });
  });

  /* ---------- Interactive state changes (tabs, FAQ, filters, menu) ---------- */
  safe(function () {
    var swaps = {
      '.dash-tab': ['#dash-title', '#dash-summary'],
      '.v6-st-btn': ['#v6-st-badge', '#v6-st-title', '#v6-st-kpi', '#v6-st-desc', '#v6-st-deliv', '#v6-st-owner'],
      '.v6-cap-btn': ['#v6-cap-hrs', '#v6-cap-qa', '#v6-cap-lead'],
      '.leg-tab': ['#leg-content'],
      '.role-filter': []
    };
    d.addEventListener('click', function (e) {
      Object.keys(swaps).forEach(function (sel) {
        if (!e.target.closest || !e.target.closest(sel) || !swaps[sel].length) return;
        var targets = swaps[sel].map(function (s) { return d.querySelector(s); }).filter(Boolean);
        if (targets.length) gsap.fromTo(targets, { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.5, stagger: 0.05, ease: 'power3.out', overwrite: true, clearProps: 'transform,opacity' });
      });
    });
    $$('.fx-faq').forEach(function (el) {
      el.addEventListener('toggle', function () {
        var p = el.querySelector('p');
        if (el.open && p) gsap.from(p, { height: 0, opacity: 0, duration: 0.4, ease: 'power2.out', clearProps: 'height,opacity' });
      });
    });
    function shown(el) {
      if (el.classList.contains('role-card')) {
        gsap.from(el, { y: 16, opacity: 0, duration: 0.5, ease: 'power3.out', clearProps: 'transform,opacity' });
      } else {
        el.style.overflow = 'hidden';
        gsap.from(el, { height: 0, opacity: 0, duration: 0.4, ease: 'power2.out', clearProps: 'height,opacity,overflow' });
      }
    }
    var observer = new MutationObserver(function (list) {
      list.forEach(function (m) {
        var el = m.target, was = (m.oldValue || '').split(/\s+/).indexOf('hidden') > -1, is = el.classList.contains('hidden');
        if (was && !is && el !== menu) shown(el);
        if (el === menu && lenis) { if (is) lenis.start(); else lenis.stop(); }
      });
    });
    $$('.faq-toggle').forEach(function (t) { if (t.nextElementSibling) observer.observe(t.nextElementSibling, { attributes: true, attributeOldValue: true, attributeFilter: ['class'] }); });
    $$('.role-card').forEach(function (c) { observer.observe(c, { attributes: true, attributeOldValue: true, attributeFilter: ['class'] }); });
    if (menu) observer.observe(menu, { attributes: true, attributeOldValue: true, attributeFilter: ['class'] });
  });

  /* ---------- Pointer effects (fine pointers) ---------- */
  safe(function () {
    $$('a.rounded-full,button.rounded-full').forEach(function (el) {
      if (/bg-light-secondary-container|bg-light-primary/.test(el.className) && !/role-filter|dash-tab|leg-tab|v6-/.test(el.className)) el.classList.add('fx-shine');
    });
    $$('.live,span').forEach(function (el) { if (!el.children.length && /^LIVE\b/.test((el.textContent || '').trim())) el.classList.add('fx-live'); });
    if (!fine || weak) return;
    var spots = $$('.card-3d,.card-3d-dark').filter(function (c) { return c.tagName !== 'IMG'; });
    spots.forEach(function (c) { c.classList.add('fx-spot'); });
    var frameId = 0, pending = null;
    d.addEventListener('pointermove', function (e) {
      var card = e.target.closest && e.target.closest('.fx-spot');
      if (!card) return;
      pending = { card: card, x: e.clientX, y: e.clientY };
      if (frameId) return;
      frameId = requestAnimationFrame(function () {
        frameId = 0;
        var r = pending.card.getBoundingClientRect();
        pending.card.style.setProperty('--mx', (pending.x - r.left) + 'px');
        pending.card.style.setProperty('--my', (pending.y - r.top) + 'px');
      });
    }, { passive: true });
    $$('.fx-shine').forEach(function (el) {
      if (el.tagName !== 'A') return;
      var qx = gsap.quickTo(el, 'x', { duration: 0.5, ease: 'power3.out' }), qy = gsap.quickTo(el, 'y', { duration: 0.5, ease: 'power3.out' });
      el.addEventListener('pointermove', function (e) { var r = el.getBoundingClientRect(); qx((e.clientX - r.left - r.width / 2) * 0.22); qy((e.clientY - r.top - r.height / 2) * 0.3); });
      el.addEventListener('pointerleave', function () { qx(0); qy(0); });
    });
  });

  /* ---------- Faster navigation: prefetch pages on intent ---------- */
  safe(function () {
    var seen = {};
    function warm(e) {
      var a = e.target.closest && e.target.closest('a[href^="/"]');
      if (!a || seen[a.pathname] || a.pathname === location.pathname || /\.[a-z0-9]{2,5}$/i.test(a.pathname)) return;
      seen[a.pathname] = 1;
      var l = d.createElement('link'); l.rel = 'prefetch'; l.href = a.pathname; d.head.appendChild(l);
    }
    d.addEventListener('pointerover', warm, { passive: true });
    d.addEventListener('touchstart', warm, { passive: true });
  });

  /* ---------- Layout settling ---------- */
  function refresh() { ScrollTrigger.refresh(); }
  window.addEventListener('load', refresh);
  if (d.fonts && d.fonts.ready) d.fonts.ready.then(refresh);
})();
