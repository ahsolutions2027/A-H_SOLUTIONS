/* Job page behaviour: application form (validation, upload, submit states, success), share, sticky mobile bar. Works without GSAP. */
(function () {
  'use strict';
  var d = document;
  function $(s, c) { return (c || d).querySelector(s); }
  var MAX = 600 * 1024;

  /* Share */
  var share = $('#fx-share');
  function toast(msg) {
    var t = d.createElement('div'); t.className = 'fx-toast'; t.setAttribute('role', 'status'); t.textContent = msg; d.body.appendChild(t);
    requestAnimationFrame(function () { t.classList.add('show'); });
    setTimeout(function () { t.classList.remove('show'); setTimeout(function () { t.remove(); }, 400); }, 2200);
  }
  if (share) share.addEventListener('click', function () {
    var data = { title: share.getAttribute('data-title') + ' · A&H Solutions', url: location.href.split('#')[0] };
    if (navigator.share) { navigator.share(data).catch(function () {}); return; }
    if (navigator.clipboard) navigator.clipboard.writeText(data.url).then(function () { toast('Link copied'); }, function () { toast('Copy the address from your browser bar'); });
  });

  /* Sticky mobile apply bar: visible once the hero buttons scroll away, hidden while the form is on screen */
  var sticky = $('#fx-sticky'), heroBtn = $('#fx-hero-apply'), card = $('#apply');
  if (sticky && heroBtn && 'IntersectionObserver' in window) {
    var heroGone = false, formSeen = false;
    var update = function () { var on = heroGone && !formSeen; sticky.classList.toggle('show', on); sticky.setAttribute('aria-hidden', String(!on)); var a = $('a', sticky); if (a) a.tabIndex = on ? 0 : -1; };
    new IntersectionObserver(function (e) { heroGone = !e[0].isIntersecting && e[0].boundingClientRect.top < 0; update(); }).observe(heroBtn);
    if (card) new IntersectionObserver(function (e) { formSeen = e[0].isIntersecting; update(); }, { threshold: 0.15 }).observe(card);
  }

  var form = $('#fx-apply');
  if (!form) return;
  var t0 = Date.now();
  var status = $('#fx-status'), submit = $('#fx-submit'), file = $('#fx-resume'), drop = $('#fx-drop');
  var name = $('#fx-file-name'), hint = $('#fx-file-hint'), clear = $('#fx-file-clear');
  var msg = $('#fx-message'), count = $('#fx-count');

  function setError(id, text) {
    var box = $('#' + id + '-error'), field = box && box.closest('.fx-field');
    if (box) box.textContent = text || '';
    if (field) field.classList.toggle('invalid', Boolean(text));
    return Boolean(text);
  }
  function shake(el) { if (!el) return; el.classList.remove('fx-shake'); void el.offsetWidth; el.classList.add('fx-shake'); }
  var rules = {
    'fx-name': function (v) { return v.trim().length < 2 ? 'Please enter your full name.' : ''; },
    'fx-email': function (v) { return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()) ? '' : 'Enter a valid email address.'; },
    'fx-phone': function (v) { return /^[+0-9()\s-]{7,25}$/.test(v.trim()) ? '' : 'Enter a phone number with 7 to 25 digits.'; }
  };
  Object.keys(rules).forEach(function (id) {
    var el = $('#' + id);
    el.addEventListener('blur', function () { setError(id, rules[id](el.value)); });
    el.addEventListener('input', function () { if ($('#' + id + '-error').textContent) setError(id, rules[id](el.value)); });
  });
  if (msg) msg.addEventListener('input', function () { count.textContent = msg.value.length; });

  function fileError(f) {
    if (!f) return '';
    if (f.size > MAX) return 'That file is ' + Math.round(f.size / 1024) + ' KB. Please upload a PDF under 600 KB.';
    if (!/\.pdf$/i.test(f.name) && f.type !== 'application/pdf') return 'Please upload a PDF file.';
    return '';
  }
  function showFile() {
    var f = file.files && file.files[0], problem = fileError(f);
    setError('fx-resume', problem);
    if (problem) { file.value = ''; f = null; shake(drop); }
    drop.classList.toggle('has', Boolean(f)); clear.hidden = !f;
    name.textContent = f ? f.name : 'Choose a PDF';
    hint.textContent = f ? Math.max(1, Math.round(f.size / 1024)) + ' KB · ready to upload' : 'or drag it here';
  }
  file.addEventListener('change', showFile);
  clear.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); file.value = ''; showFile(); });
  ['dragenter', 'dragover'].forEach(function (ev) { drop.addEventListener(ev, function (e) { e.preventDefault(); drop.classList.add('over'); }); });
  ['dragleave', 'drop'].forEach(function (ev) { drop.addEventListener(ev, function () { drop.classList.remove('over'); }); });

  function validate() {
    var first = null;
    Object.keys(rules).forEach(function (id) { var bad = setError(id, rules[id]($('#' + id).value)); if (bad && !first) first = $('#' + id); });
    var consent = $('#fx-consent');
    var bad = setError('fx-consent', consent.checked ? '' : 'Please tick the box to continue.');
    if (bad && !first) first = consent;
    var f = file.files && file.files[0];
    if (setError('fx-resume', fileError(f)) && !first) first = file;
    return first;
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    status.textContent = '';
    var bad = validate();
    if (bad) {
      shake(form.querySelector('.invalid') || submit);
      var target = bad.closest('.fx-field') || bad;
      target.scrollIntoView({ behavior: 'smooth', block: 'center' });
      setTimeout(function () { if (bad.focus) bad.focus({ preventScroll: true }); }, 300);
      status.textContent = 'Please fix the highlighted fields.';
      return;
    }
    var data = new FormData(form);
    data.set('role', form.getAttribute('data-role'));
    data.set('elapsed', String(Date.now() - t0));
    var label = $('.fx-submit-label', submit);
    form.classList.add('busy'); submit.disabled = true; label.textContent = 'Sending your application…';
    var started = Date.now();
    fetch('/api/apply', { method: 'POST', body: data }).then(function (res) {
      return res.json().catch(function () { return {}; }).then(function (body) { return { ok: res.ok, body: body }; });
    }).then(function (r) {
      // Keep the sending state visible long enough to read, so the result never flashes.
      var wait = Math.max(0, 900 - (Date.now() - started));
      setTimeout(function () {
        if (!r.ok || !r.body.reference) throw new Error((r.body && r.body.error) || 'Something went wrong. Please try again.');
        $('#fx-s-name').textContent = $('#fx-name').value.trim().split(/\s+/)[0];
        $('#fx-s-ref').textContent = r.body.reference;
        form.classList.add('leaving');
        setTimeout(function () {
          form.hidden = true;
          var ok = $('#fx-success'); ok.hidden = false;
          var c = $('#fx-apply-card'); c.scrollIntoView({ behavior: 'smooth', block: 'start' });
          ok.focus({ preventScroll: true });
        }, 430);
      }, wait);
    }).catch(function (err) {
      setTimeout(function () {
        form.classList.remove('busy'); submit.disabled = false; label.textContent = 'Submit application';
        status.textContent = err.message || 'Network error. Please check your connection and try again.';
        shake(submit);
      }, Math.max(0, 600 - (Date.now() - started)));
    });
  });
})();
