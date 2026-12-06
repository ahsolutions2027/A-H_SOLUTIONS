/* Visual editor: runs inside the admin preview iframe. Click text to edit it, click a photo to replace it.
   Changes are sent to the admin shell, which holds the staff session and saves them. */
(function () {
  'use strict';
  if (window.parent === window) return;
  var d = document, root = d.documentElement, ORIGIN = location.origin;
  root.classList.add('fx-editing');
  function send(msg) { window.parent.postMessage(Object.assign({ fx: 1 }, msg), ORIGIN); }
  function $$(s) { return [].slice.call(d.querySelectorAll(s)); }

  /* ---- Text ---- */
  var active = null, original = '';
  function begin(el) {
    if (active === el) return;
    if (active) end(true);
    active = el; original = el.textContent;
    el.dataset.fxOrig = original;
    try { el.contentEditable = 'plaintext-only'; } catch (e) { el.contentEditable = 'true'; }
    if (el.contentEditable !== 'plaintext-only') el.contentEditable = 'true';
    el.classList.add('fx-live'); el.focus();
  }
  function end(commit) {
    var el = active; if (!el) return; active = null;
    el.contentEditable = 'false'; el.removeAttribute('contenteditable'); el.classList.remove('fx-live');
    var value = el.textContent.replace(/\s+/g, ' ').trim();
    if (!commit || !value) { el.textContent = original; return; }
    if (value !== original.replace(/\s+/g, ' ').trim()) {
      el.textContent = value; el.classList.add('fx-changed');
      send({ type: 'text', key: el.getAttribute('data-fx-k'), value: value });
    } else el.textContent = original;
  }
  d.addEventListener('click', function (e) {
    var slot = e.target.closest && e.target.closest('[data-fx-k]');
    var link = e.target.closest && e.target.closest('a[href]');
    if (link && (e.altKey || e.metaKey || e.ctrlKey) && link.pathname && link.origin === ORIGIN) {
      e.preventDefault(); send({ type: 'navigate', path: link.pathname + link.search.replace(/[?&]fx-edit=1/, '') }); return;
    }
    if (slot) { e.preventDefault(); e.stopPropagation(); if (slot !== active) begin(slot); return; }
    if (active && !(e.target.closest && e.target.closest('.fx-live'))) end(true);
    if (link || e.target.closest('button')) { var b = e.target.closest('button'); if (!(b && b.classList.contains('fx-pick'))) e.preventDefault(); }
  }, true);
  d.addEventListener('keydown', function (e) {
    if (!active) return;
    if (e.key === 'Enter') { e.preventDefault(); end(true); }
    else if (e.key === 'Escape') { e.preventDefault(); end(false); }
  }, true);
  d.addEventListener('focusout', function (e) { if (active && e.target === active) end(true); });
  d.addEventListener('submit', function (e) { e.preventDefault(); }, true);

  /* ---- Photos ---- */
  var pick = d.createElement('button');
  pick.type = 'button'; pick.className = 'fx-pick';
  pick.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="9" cy="9" r="1.6"/><path d="M21 15l-5-5L5 21"/></svg>Replace photo';
  d.body.appendChild(pick);
  var target = null, frame = 0, mouse = { x: 0, y: 0 };
  function scan() {
    frame = 0;
    var hit = null, list = d.elementsFromPoint(mouse.x, mouse.y);
    for (var i = 0; i < list.length; i++) { if (list[i].matches && list[i].matches('img[data-fx-i]')) { hit = list[i]; break; } }
    if (!hit && list.length) { var host = list.find(function (el) { return el.querySelector && el.querySelector('img[data-fx-i]'); }); if (host) hit = host.querySelector('img[data-fx-i]'); }
    if (hit && !active) {
      var r = hit.getBoundingClientRect();
      if (mouse.y >= r.top && mouse.y <= r.bottom) {
        target = hit; pick.style.left = Math.min(Math.max(r.left + r.width / 2, 90), innerWidth - 90) + 'px';
        pick.style.top = Math.min(Math.max(r.top + r.height / 2, 40), innerHeight - 40) + 'px'; pick.classList.add('show'); return;
      }
    }
    if (!pick.matches(':hover')) { pick.classList.remove('show'); target = null; }
  }
  d.addEventListener('mousemove', function (e) { mouse.x = e.clientX; mouse.y = e.clientY; if (!frame) frame = requestAnimationFrame(scan); }, { passive: true });
  d.addEventListener('scroll', function () { pick.classList.remove('show'); }, { passive: true });
  pick.addEventListener('click', function (e) {
    e.preventDefault(); e.stopPropagation();
    if (target) send({ type: 'image', key: target.getAttribute('data-fx-i'), src: target.currentSrc || target.src });
  });

  /* ---- Services and projects are edited as records, not text ---- */
  var entity = d.querySelector('[data-fx-entity]');
  if (entity) {
    var label = entity.getAttribute('data-fx-entity');
    var btn = d.createElement('button'); btn.type = 'button'; btn.className = 'fx-entity';
    btn.textContent = 'Edit this ' + label.split(':')[0];
    btn.addEventListener('click', function () { send({ type: 'entity', entity: label }); });
    d.body.appendChild(btn);
  }

  /* ---- Messages from the admin shell ---- */
  window.addEventListener('message', function (e) {
    if (e.origin !== ORIGIN || !e.data || !e.data.fx) return;
    var m = e.data;
    if (m.type === 'setImage') $$('img[data-fx-i="' + m.key + '"]').forEach(function (img) { img.src = m.url; img.removeAttribute('srcset'); img.classList.add('fx-changed'); });
    if (m.type === 'setText') $$('[data-fx-k="' + m.key + '"]').forEach(function (el) { el.textContent = m.value; el.classList.toggle('fx-changed', Boolean(m.changed)); });
    if (m.type === 'clear') $$('.fx-changed').forEach(function (el) { el.classList.remove('fx-changed'); });
  });
  send({ type: 'ready', path: location.pathname, title: d.title });
})();
