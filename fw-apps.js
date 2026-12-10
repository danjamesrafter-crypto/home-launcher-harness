/*! fw-apps.js · shared app rail for the Flywheel harness apps (X2, X4, X6, X7 workaround).
 * Hosted once at https://danjamesrafter-crypto.github.io/home-launcher-harness/fw-apps.js and loaded by every
 * harness app, so a change here reaches all ten apps without a release of each.
 * Contains no data. One read call (GET /api/site/settings, for app registration ids); no writes.
 * 1.2.0: Info button on the rail opens the shared Info and About panel (fw-info.js, loaded on first click) for
 * apps without their own (own: true marks apps that have one). The rail logs Extension SDK apiRequest calls
 * from attach() on, for the panel's Diagnostics section. Apps may pass { version: 'name/x.y.z' } to attach().
 *
 * App side (one line after the Extension SDK connects):
 *   window.FWAPPS && FWAPPS.attach(ext, { app: 'status', onIntent: function (i) { ... } });
 * Open another app at a given view (deep link, X4):
 *   FWAPPS.open('subject', { view: 'subject', subject: '<subject id>' });
 */
(function () {
  'use strict';
  if (window.FWAPPS) return;
  var VERSION = 'fw-apps/1.2.1';
  var BASE = 'https://danjamesrafter-crypto.github.io/';

  // name = label in the Core ⋮ menu (Launch In <name> (harness)); site = site-wide app (X6).
  var APPS = [
    { k: 'home',     name: 'Home Launcher',          short: 'Home',     group: 'Home',      repo: 'home-launcher-harness',          icon: 'home' },
    { k: 'my',       name: 'My Flywheel',            short: 'My work',  group: 'Home',      repo: 'my-flywheel-harness',            icon: 'inbox', site: true },
    { k: 'reader',   name: 'Reader Shell',           short: 'Reads',    group: 'My work',   repo: 'reader-shell-harness',           icon: 'eye' },
    { k: 'tasks',    name: 'Task Admin Console',     short: 'Tasks',    group: 'Study ops', repo: 'task-admin-harness',             icon: 'tasks', admin: true },
    { k: 'progress', name: 'Reader Study Dashboard', short: 'Progress', group: 'Study ops', repo: 'reader-study-dashboard-harness', icon: 'chart', admin: true },
    { k: 'trial',    name: 'Trial Builder',          short: 'Setup',    group: 'Study ops', repo: 'flywheel-trial-builder',         icon: 'build', admin: true },
    { k: 'subject',  name: 'Subject View',           short: 'Subjects', group: 'Data',      repo: 'subject-view-harness',           icon: 'person' },
    { k: 'recist',   name: 'RECIST Workspace',       short: 'RECIST',   group: 'Data',      repo: 'recist-workspace-harness',       icon: 'target', own: true },
    { k: 'status',   name: 'Project Status',         short: 'Status',   group: 'Data',      repo: 'project-status-harness',         icon: 'pulse', site: true, own: true },
    { k: 'gears',    name: 'Gear Discovery',         short: 'Gears',    group: 'Gears',     repo: 'gear-discovery-harness',         icon: 'gear', site: true, admin: true, own: true }
  ];
  var BY = {}; APPS.forEach(function (a) { BY[a.k] = a; });

  var P = 'M0 0'; // svg paths, 20x20 viewBox, stroke icons
  var ICONS = {
    home: 'M3 9.5 10 4l7 5.5V16a1 1 0 0 1-1 1h-3.5v-4.5h-5V17H4a1 1 0 0 1-1-1z',
    inbox: 'M3 11h4l1 2h4l1-2h4M4.5 4h11L17 11v5a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1v-5z',
    eye: 'M2 10s3-5.5 8-5.5S18 10 18 10s-3 5.5-8 5.5S2 10 2 10zM10 12.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z',
    tasks: 'M8 5h9M8 10h9M8 15h9M3 5l1 1 2-2M3 10l1 1 2-2M3 15l1 1 2-2',
    chart: 'M3 17h14M5 14V9M9 14V5M13 14v-3M17 14V7',
    build: 'M4 4h12v4H4zM4 11h5v5H4zM12 11h4v5h-4z',
    person: 'M10 10a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM4 17c0-3 2.7-5 6-5s6 2 6 5',
    target: 'M10 17a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM10 13a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM10 10h.01',
    pulse: 'M2 10h4l2-5 4 10 2-5h4',
    gear: 'M10 12.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5zM10 2.5v2M10 15.5v2M2.5 10h2M15.5 10h2M4.7 4.7l1.4 1.4M13.9 13.9l1.4 1.4M4.7 15.3l1.4-1.4M13.9 6.1l1.4-1.4',
    core: 'M3 6h5l1.5 2H17v8H3z',
    info: 'M10 17.5a7.5 7.5 0 1 0 0-15 7.5 7.5 0 0 0 0 15zM10 9v5M10 6.2h.01',
    hide: 'M12 5l-5 5 5 5',
    show: 'M8 5l5 5-5 5'
  };
  function svg(name) {
    return '<svg viewBox="0 0 20 20" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + (ICONS[name] || P) + '"/></svg>';
  }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function ls(k, v) { try { if (arguments.length > 1) { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); } else return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } }

  // Which app is this page? From the attach() call, else from the GitHub Pages path.
  function guessApp() {
    var seg = (location.pathname.split('/')[1] || '');
    for (var i = 0; i < APPS.length; i++) if (APPS[i].repo === seg) return APPS[i].k;
    return null;
  }

  var S = { app: guessApp(), ext: null, origin: null, projectId: null, user: null, version: null, calls: [], attachedAt: null, hidden: !!ls('fwapps.railHidden'), embedded: window.top !== window };
  if (/[?&#]fwrail=0/.test(location.href)) S.off = true;

  function isAdmin() { var u = S.user || {}; return u.root === true || (u.roles || []).indexOf('site_admin') >= 0; }
  function visibleApps() { if (!S.user || isAdmin()) return APPS; return APPS.filter(function (a) { return !a.admin; }); }

  function coreOrigin() {
    if (S.origin) return S.origin;
    try { if (document.referrer) { var o = new URL(document.referrer).origin; if (/\.flywheel\.io$/.test(o)) return o; } } catch (e) {}
    try { var ao = location.ancestorOrigins; if (ao && ao.length) return ao[ao.length - 1]; } catch (e) {}
    return null;
  }

  // Core launch address for a project-type app (format confirmed by Dan, 2026-12-10):
  //   <origin>/#/projects/<pid>/description?viewerParams=app%3D<registration id>;container%3D<pid>;
  // Registration ids are read once per session from GET /api/site/settings (viewer_apps), matched on the repo URL.
  var IDS = null;
  function findIds(settings) {
    var out = {}, seen = 0;
    (function walk(v, d) {
      if (!v || d > 4 || typeof v !== 'object') return;
      if (Array.isArray(v)) { v.forEach(function (x) { walk(x, d + 1); }); return; }
      var url = v.url || v.app_url || v.href, id = v._id || v.id;
      if (typeof url === 'string' && id) APPS.forEach(function (a) { if (url.indexOf('/' + a.repo + '/') >= 0) { out[a.k] = String(id); seen++; } });
      for (var k in v) if (v[k] && typeof v[k] === 'object') walk(v[k], d + 1);
    })(settings, 0);
    return seen ? out : null;
  }
  function loadIds() {
    if (IDS || !S.ext || !S.ext.apiRequest) return;
    var cached = null; try { cached = JSON.parse(sessionStorage.getItem('fwapps.ids') || 'null'); } catch (e) {}
    if (cached) { IDS = cached; return; }
    S.ext.apiRequest('GET', '/api/site/settings').then(function (r) {
      IDS = findIds(r && r.data !== undefined && !r.viewer_apps ? r.data : r) || {};
      try { sessionStorage.setItem('fwapps.ids', JSON.stringify(IDS)); } catch (e) {}
      render();
    }).catch(function (e) { IDS = {}; console.warn('[fw-apps] site settings', e); });
  }
  function launchUrl(a, pid) {
    var o = coreOrigin(); if (!o) return null;
    pid = pid || S.projectId;
    if (!pid) return o + '/#/projects';
    var id = IDS && IDS[a.k];
    if (id) return o + '/#/projects/' + pid + '/description?viewerParams=' + encodeURIComponent('app=' + id) + ';' + encodeURIComponent('container=' + pid) + ';';
    return o + '/#/projects/' + pid + '/description';
  }

  // X4: hand a deep link to the next app through localStorage. All harness apps share the github.io origin
  // (and, inside Core, the same storage partition), so the next app reads it on connect.
  function open(k, intent, opts) {
    var a = BY[k]; if (!a) return;
    opts = opts || {};
    if (k === S.app && intent) { deliver(intent); return; }
    ls('fwapps.intent', { to: k, from: S.app, at: Date.now(), pid: opts.projectId || S.projectId, intent: intent || null });
    var url = launchUrl(a, opts.projectId);
    if (!url) { toast('Open ' + a.name + ' from the project menu in Flywheel.'); return; }
    if (!(IDS && IDS[k])) toast('Opening the project in Flywheel: choose ⋮ › Launch In ' + a.name + '. The view you picked opens when the app starts.');
    if (opts.newTab || !S.embedded) { window.open(url, '_blank', 'noopener'); return; }
    try { window.top.location.href = url; } catch (e) { window.open(url, '_blank', 'noopener'); }
  }
  var intentHandler = null, pendingIntent = null;
  function deliver(i) { if (intentHandler) { try { intentHandler(i); } catch (e) { console.warn('[fw-apps] intent', e); } } else pendingIntent = i; }
  function takeIntent() {
    var x = ls('fwapps.intent');
    if (!x || x.to !== S.app || Date.now() - x.at > 10 * 60 * 1000) return null;
    ls('fwapps.intent', null);
    return x;
  }

  // ---------- rail (X2) ----------
  var CSS = [
    ':root{--fwapps-w:52px}',
    'html.fwapps-on body{margin-left:var(--fwapps-w)!important;transform:translateZ(0);min-height:100vh;box-sizing:border-box}',
    'html.fwapps-on.fwapps-hidden{--fwapps-w:14px}',
    '#fwapps-rail{position:fixed;z-index:2147483000;left:0;top:0;bottom:0;width:var(--fwapps-w);background:#0B0C1A;border-right:1px solid rgba(255,255,255,.08);display:flex;flex-direction:column;align-items:center;padding:8px 0;gap:2px;font:12px/1.2 Inter,system-ui,sans-serif;box-sizing:border-box;overflow:hidden}',
    '#fwapps-rail .g{width:28px;height:1px;background:rgba(255,255,255,.10);margin:5px 0}',
    '#fwapps-rail button{all:unset;box-sizing:border-box;width:40px;height:40px;border-radius:8px;display:flex;align-items:center;justify-content:center;color:#A8ACC2;cursor:pointer;position:relative}',
    '#fwapps-rail button:hover{background:rgba(255,255,255,.07);color:#fff}',
    '#fwapps-rail button:focus-visible{outline:2px solid #3E7BFA;outline-offset:1px}',
    '#fwapps-rail button[aria-current="page"]{background:rgba(62,123,250,.18);color:#8FB3FF}',
    '#fwapps-rail button[aria-current="page"]::before{content:"";position:absolute;left:-6px;top:10px;bottom:10px;width:3px;border-radius:2px;background:#3E7BFA}',
    '#fwapps-rail button[aria-pressed="true"]{background:rgba(62,123,250,.18);color:#8FB3FF}',
    '#fwapps-rail .sp{flex:1}',
    '#fwapps-rail .mk{width:28px;height:28px;display:flex;align-items:center;justify-content:center;margin-bottom:6px}',
    'html.fwapps-hidden #fwapps-rail>*:not(.tg){display:none}',
    'html.fwapps-hidden #fwapps-rail .tg{width:14px;height:48px;border-radius:0 6px 6px 0;margin-top:40vh}',
    '#fwapps-tip{position:fixed;z-index:2147483001;left:58px;padding:6px 9px;border-radius:6px;background:#1D1F33;color:#fff;font:12px/1.3 Inter,system-ui,sans-serif;box-shadow:0 4px 14px rgba(0,0,0,.35);pointer-events:none;white-space:nowrap}',
    '#fwapps-tip small{display:block;color:#A8ACC2;margin-top:2px}',
    '#fwapps-toast{position:fixed;z-index:2147483001;left:64px;bottom:16px;max-width:420px;padding:10px 12px;border-radius:8px;background:#1D1F33;color:#fff;font:13px/1.4 Inter,system-ui,sans-serif;box-shadow:0 6px 20px rgba(0,0,0,.4)}'
  ].join('\n');

  function el(tag, attrs, html) { var e = document.createElement(tag); for (var k in attrs || {}) e.setAttribute(k, attrs[k]); if (html != null) e.innerHTML = html; return e; }
  var rail, tip;
  function render() {
    if (S.off || !document.body) return;
    var root = document.documentElement;
    if (!document.getElementById('fwapps-css')) { var st = el('style', { id: 'fwapps-css' }); st.textContent = CSS; document.head.appendChild(st); }
    root.classList.add('fwapps-on');
    root.classList.toggle('fwapps-hidden', S.hidden);
    if (!rail) { rail = el('nav', { id: 'fwapps-rail', 'aria-label': 'Flywheel apps' }); root.appendChild(rail); }
    var h = '<div class="mk" title="Flywheel apps"><svg viewBox="0 0.96 32.99 46.56" width="18" height="26" aria-hidden="true" focusable="false"><defs><linearGradient id="fwapps-mk-g" x1="-7.4693" y1="57.9118" x2="30.0091" y2="-3.85681" gradientUnits="userSpaceOnUse"><stop stop-color="#093AF6"/><stop offset="0.5" stop-color="#1B68FA"/><stop offset="0.92" stop-color="#B080FC"/></linearGradient></defs><path fill="url(#fwapps-mk-g)" d="M32.9225 1.91002C32.8498 1.72615 32.7415 1.55848 32.6038 1.41666C32.4661 1.27483 32.3017 1.16166 32.12 1.08365C31.9384 1.00564 31.7431 0.96434 31.5454 0.96213C31.3477 0.95992 31.1516 0.996841 30.9682 1.07077L0.94715 13.12C0.668216 13.2303 0.428831 13.4219 0.259971 13.6699C0.0911111 13.9178 0.000547914 14.2107 5.80593e-09 14.5107L5.80592e-09 23.7424C-1.68405e-05 23.9315 0.0366271 24.1188 0.107903 24.2939C0.257207 24.6632 0.546314 24.9586 0.912307 25.1157C1.2783 25.2729 1.69156 25.2792 2.06215 25.1332L32.0353 13.1439C32.3142 13.0335 32.5536 12.842 32.7224 12.594C32.8913 12.3461 32.9819 12.0532 32.9824 11.7532V2.46152C32.999 2.27553 32.9786 2.08809 32.9225 1.91002ZM26.772 18.599L0.94715 28.8618C0.668216 28.9722 0.428831 29.1638 0.259971 29.4117C0.0911111 29.6597 0.000547914 29.9526 5.80592e-09 30.2526V42.3257C0.00152663 42.6192 0.0885133 42.9059 0.25033 43.1508C0.412147 43.3956 0.641785 43.588 0.911182 43.7045L9.59139 47.3972C9.77652 47.4783 9.97676 47.5192 10.1789 47.5171C10.3767 47.5187 10.5728 47.4811 10.7561 47.4065C10.9393 47.3319 11.1059 47.2217 11.2463 47.0824C11.3868 46.9431 11.4982 46.7773 11.5743 46.5947C11.6504 46.4121 11.6895 46.2163 11.6895 46.0184V37.9856C11.6901 37.6857 11.7806 37.3927 11.9495 37.1448C12.1183 36.8968 12.3577 36.7053 12.6367 36.5949L27.863 30.6003C28.139 30.4827 28.3735 30.2851 28.5359 30.0329C28.6983 29.7806 28.7814 29.4855 28.7742 29.1855V20.0018C28.7742 19.8088 28.7376 19.6176 28.6663 19.4383C28.5194 19.0814 28.2404 18.7949 27.8875 18.6386C27.5346 18.4823 27.135 18.4681 26.772 18.599Z"/></svg></div>', last = null;
    visibleApps().forEach(function (a) {
      if (last && a.group !== last) h += '<div class="g" role="separator"></div>';
      last = a.group;
      h += '<button type="button" data-k="' + a.k + '" aria-label="' + esc(a.name) + '"' + (a.k === S.app ? ' aria-current="page"' : '') + ' data-tip="' + esc(a.name) + '" data-sub="' + esc(a.group + (a.site ? ' · site-wide' : '')) + '">' + svg(a.icon) + '</button>';
    });
    h += '<div class="sp"></div>';
    var cur = BY[S.app];
    if (cur && !cur.own) { var io = !!(window.FWINFO && FWINFO.isOpen()); h += '<button type="button" data-info="1" aria-label="Info" aria-pressed="' + io + '" data-tip="Info" data-sub="Context, method, data, libraries, diagnostics">' + svg('info') + '</button>'; }
    h += '<button type="button" data-core="1" aria-label="Flywheel Core" data-tip="Flywheel Core" data-sub="Projects, data and admin">' + svg('core') + '</button>';
    h += '<button type="button" class="tg" aria-label="' + (S.hidden ? 'Show app rail' : 'Hide app rail') + '" data-tip="' + (S.hidden ? 'Show app rail' : 'Hide app rail') + '">' + svg(S.hidden ? 'show' : 'hide') + '</button>';
    rail.innerHTML = h;
  }
  function showTip(b) {
    hideTip(); if (!b.dataset.tip) return;
    tip = el('div', { id: 'fwapps-tip', role: 'tooltip' }, esc(b.dataset.tip) + (b.dataset.sub ? '<small>' + esc(b.dataset.sub) + '</small>' : ''));
    var r = b.getBoundingClientRect(); tip.style.top = (r.top + 4) + 'px';
    document.documentElement.appendChild(tip);
  }
  function hideTip() { if (tip) { tip.remove(); tip = null; } }
  var toastT;
  function toast(msg) {
    var t = document.getElementById('fwapps-toast'); if (t) t.remove();
    t = el('div', { id: 'fwapps-toast', role: 'status' }); t.textContent = msg; document.documentElement.appendChild(t);
    clearTimeout(toastT); toastT = setTimeout(function () { t.remove(); }, 6000);
  }
  document.addEventListener('mouseover', function (e) { var b = e.target.closest && e.target.closest('#fwapps-rail button'); if (b) showTip(b); else hideTip(); });
  document.addEventListener('focusin', function (e) { var b = e.target.closest && e.target.closest('#fwapps-rail button'); if (b) showTip(b); });
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('#fwapps-rail button'); if (!b) return;
    hideTip();
    if (b.classList.contains('tg')) { S.hidden = !S.hidden; ls('fwapps.railHidden', S.hidden || null); render(); window.dispatchEvent(new Event('resize')); return; }
    if (b.dataset.info) { loadInfo(function () { FWINFO.toggle(); }); return; }
    if (b.dataset.core) { var o = coreOrigin(); if (!o) return; var u = o + (S.projectId ? '/#/projects/' + S.projectId + '/description' : '/#/projects'); try { window.top.location.href = u; } catch (x) { window.open(u, '_blank', 'noopener'); } return; }
    var k = b.dataset.k; if (k === S.app) return;
    open(k, null);
  });

  // Info panel (1.2.0): fw-info.js is loaded on first click, from the same folder as this file.
  var infoCbs = null;
  function loadInfo(cb) {
    if (window.FWINFO) { cb(); return; }
    if (infoCbs) { infoCbs.push(cb); return; }
    infoCbs = [cb];
    var src = BASE + 'home-launcher-harness/fw-info.js';
    try { var me = document.querySelector('script[src*="fw-apps.js"]'); if (me) src = me.src.replace(/fw-apps\.js(\?.*)?$/, 'fw-info.js'); } catch (e) {}
    var s = document.createElement('script'); s.src = src;
    s.onload = function () { var l = infoCbs; infoCbs = null; l.forEach(function (f) { try { f(); } catch (e) { console.warn('[fw-apps] info', e); } }); };
    s.onerror = function () { infoCbs = null; toast('Info panel could not be loaded.'); };
    document.head.appendChild(s);
  }
  // Log apiRequest calls for the Info panel's Diagnostics (method, path, ok, ms). Wraps once per ext object.
  function watch(ext) {
    if (!ext || typeof ext.apiRequest !== 'function' || ext.__fwappsWatched) return;
    var orig = ext.apiRequest;
    try {
      ext.apiRequest = function (m, p) {
        var t0 = Date.now(), rec = { m: String(m || '').toUpperCase(), p: String(p || ''), ok: true, ms: 0 };
        S.calls.push(rec); if (S.calls.length > 500) S.calls.shift();
        var r;
        try { r = orig.apply(ext, arguments); } catch (e) { rec.ok = false; rec.err = String(e && e.message || e).slice(0, 80); throw e; }
        if (r && typeof r.then === 'function') r.then(function () { rec.ms = Date.now() - t0; }, function (e) { rec.ms = Date.now() - t0; rec.ok = false; rec.err = String(e && (e.status || e.message) || e).slice(0, 80); });
        return r;
      };
      ext.__fwappsWatched = true;
    } catch (e) { /* frozen SDK object: no diagnostics */ }
  }

  function attach(ext, opts) {
    opts = opts || {};
    if (opts.app) S.app = opts.app;
    if (opts.version) S.version = opts.version;
    S.ext = ext || null;
    S.attachedAt = Date.now();
    watch(ext);
    if (ext) {
      S.user = ext.user || S.user;
      var c = ext.container || {};
      S.projectId = c.container_type === 'project' ? c._id : (c.parents && c.parents.project) || (c.parents && c.parents.project_id) || S.projectId;
      if (ext.origin) S.origin = ext.origin;
    }
    if (opts.origin) S.origin = opts.origin;
    if (opts.projectId) S.projectId = opts.projectId;
    if (opts.onIntent) { intentHandler = opts.onIntent; if (pendingIntent) { var p = pendingIntent; pendingIntent = null; deliver(p); } }
    var prev = ls('fwapps.last');
    if (prev && prev.app && prev.app !== S.app) ls('fwapps.prev', prev);
    ls('fwapps.last', { app: S.app, at: Date.now() });
    loadIds();
    var x = takeIntent();
    if (x && x.intent) {
      // Apps with hash routes need no handler: an intent with a hash is applied as the route.
      if (!intentHandler && x.intent.hash) { try { if (location.hash !== x.intent.hash) location.hash = x.intent.hash; } catch (e) {} }
      else deliver(x.intent);
    }
    render();
  }

  var FWAPPS = window.FWAPPS = {
    version: VERSION, apps: APPS, attach: attach, open: open, toast: toast, launchUrl: function (k, pid) { return launchUrl(BY[k], pid); },
    ids: function () { return IDS; }, state: S, last: function () { var l = ls('fwapps.last'); return l && l.app === S.app ? ls('fwapps.prev') : l; }, render: render
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', render); else render();
})();
