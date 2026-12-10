/*! fw-info.js · shared Info and About panel for the Flywheel harness apps (flywheel-app-builder standard).
 * Hosted at https://danjamesrafter-crypto.github.io/home-launcher-harness/fw-info.js and loaded on demand by
 * fw-apps.js when someone clicks Info on the app rail, so every rail app gets the panel without its own release.
 * Apps with their own Info panel (Project Status, Gear Discovery, RECIST Workspace) are skipped by fw-apps.js.
 * Sections follow Gear Discovery 0.5.0 and DME Grader 0.3.6: Context, Application, Method, Data, Libraries,
 * Diagnostics. Contains no data. Makes at most one call: GET api.github.com for the repo's latest commit (build id).
 */
(function () {
  'use strict';
  if (window.FWINFO) return;
  var VERSION = 'fw-info/1.0.0';
  var GH = 'https://github.com/danjamesrafter-crypto/';

  var SDK = ['Flywheel Extension SDK', '0.14.9', 'Flywheel', null];
  var REACT = ['React', '18.3.1', 'MIT', 'https://github.com/facebook/react'];
  var HTM = ['htm', '3.1.1', 'Apache-2.0', 'https://github.com/developit/htm'];
  var VDS = ['Flywheel Vision Design System', 'vision-react bundle', 'Flywheel', null];
  var RAIL = ['fw-apps (shared app rail)', null, 'Flywheel', GH + 'home-launcher-harness'];

  // Per-app content. Method = how the numbers on screen are worked out; Data = where they come from.
  var INFO = {
    home: {
      name: 'Home Launcher',
      method: [
        'Needs Attention lists reader tasks waiting on the signed-in user, newest first; blinded task columns only.',
        'Preview As switches the persona shown. Uploader and Sponsor rows are sample rows and are tagged as such.',
        'Read-only: the app makes no write calls.'
      ],
      data: [['Identity', 'GET /api/users/self'], ['Reader tasks', 'GET /api/tasks/reader (blinded columns)'], ['Sponsor View, Ask Fermi', 'Concept / preview, not connected']],
      libs: [REACT, VDS, SDK, RAIL]
    },
    my: {
      name: 'My Flywheel',
      method: [
        'My Work shows only items assigned to or started by the signed-in user (tasks filtered to assignee = me).',
        'Gear Jobs are the user\'s own recent jobs (up to 50); the tab is hidden if the site refuses the call.',
        'Read-only: the app makes no write calls.'
      ],
      data: [['Identity', 'GET /api/users/self'], ['Reader tasks', 'GET /api/tasks/reader (blinded columns)'], ['Projects', 'GET /api/projects (labels)'], ['Gear jobs', 'GET /api/jobs (origin = me)']],
      libs: [REACT, HTM, VDS, SDK, RAIL]
    },
    reader: {
      name: 'Reader Shell',
      method: [
        'The queue is the signed-in reader\'s own reader tasks; Start Next opens the first read in queue order.',
        'Reads open in the OHIF V3 reader on this site; the shell never shows other readers\' answers (blinded).',
        'Questions from the study team are listed against the read they are about.'
      ],
      data: [['Identity', 'GET /api/users/self'], ['Reads', 'GET /api/tasks/reader'], ['Viewer', 'OHIF V3 reader (/ohif-viewer-v3/…)']],
      libs: [REACT, HTM, VDS, SDK, RAIL]
    },
    tasks: {
      name: 'Task Admin Console',
      method: [
        'The unit is the case (the container the tasks point at). Stages: awaiting reads, some reads in, comparison, adjudicating, final.',
        'Agreement is field agreement % per case and kappa per categorical field across cases.',
        'A case is flagged when one person holds two of its tasks (independence).',
        'Every task is visible only to users with tasks_assign on the project, and to site admins.'
      ],
      data: [['Tasks', 'GET /api/tasks/reader'], ['Reports', 'Core Task Reports Queue (POST …/reports)'], ['Actions', 'Reassign: PUT /api/tasks/reader/{id}/assign']],
      libs: [REACT, HTM, VDS, ['Inter', 'variable', 'OFL-1.1', 'https://github.com/rsms/inter'], SDK, RAIL]
    },
    progress: {
      name: 'Reader Study Dashboard',
      method: [
        'Progress = completed reads against reads expected (readsPerSession per session, app option).',
        'A read is Stalled after stalledAfterDays without change (default 7) and Overdue past its due date.',
        'Reassign skips readers who already hold a read on the same case (independence).'
      ],
      data: [['Tasks', 'GET /api/tasks/reader'], ['Sessions', 'Project sessions (site from info.site_id)'], ['Actions', 'PUT /api/tasks/reader/{id}/assign']],
      libs: [REACT, HTM, VDS, SDK, RAIL]
    },
    trial: {
      name: 'Trial Builder',
      method: [
        'Agent-forward trial setup prototype. All trial content is fictional demo data.',
        'Dry run, sign and apply are simulated: nothing is written to the site.'
      ],
      data: [['Identity', 'GET /api/users/self'], ['Groups', 'GET /api/groups'], ['Trial content', 'Fictional demo data']],
      libs: [['Vanilla JS', 'no framework', null, null], ['Flywheel Vision icons and mark', null, 'Flywheel', null], SDK, RAIL]
    },
    subject: {
      name: 'Subject View',
      method: [
        'One subject across all visits: sessions, acquisitions, files and analyses read through the Extension SDK.',
        'Organ volumes and features come from TotalSegmentator and PyRadiomics outputs; organs cut off by the scan edge are marked and their shape features withheld.',
        'Writes are tags and subject.info.fw_queries only, each logged in Diagnostics.',
        'The full About card and call log are on the Diagnostics tab.'
      ],
      data: [['Containers', 'Subjects, sessions, acquisitions, analyses (GET)'], ['Gear outputs', 'total_statistics.json, *organ_radiomics*.json'], ['Writes', 'Tags, subject.info.fw_queries']],
      libs: [['dicom-parser', '1.8.21', 'MIT', 'https://github.com/cornerstonejs/dicomParser'], ['three.js', '0.128.0', 'MIT', 'https://github.com/mrdoob/three.js'], SDK, RAIL]
    }
  };

  var S = { open: false, el: null, build: null, ctx: null };

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function link(url, text) { return url ? '<a href="' + esc(url) + '" target="_blank" rel="noopener noreferrer">' + esc(text) + '</a>' : esc(text); }
  function dark() {
    var r = document.documentElement, b = document.body || r;
    var s = (r.className + ' ' + b.className + ' ' + (r.getAttribute('data-mode') || '') + ' ' + (b.getAttribute('data-mode') || '') + ' ' + (r.getAttribute('data-theme') || '')).toLowerCase();
    if (/dark/.test(s)) return true;
    if (/light/.test(s)) return false;
    return !!(window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches);
  }

  var CSS = [
    '#fwinfo{position:fixed;z-index:2147482990;top:0;right:0;bottom:0;width:360px;max-width:100vw;display:flex;flex-direction:column;box-sizing:border-box;font:13px/1.45 Inter,system-ui,sans-serif;box-shadow:-8px 0 24px rgba(0,0,0,.18)}',
    '#fwinfo.l{background:#fff;color:#1D1F33;border-left:1px solid #E1E3EB}',
    '#fwinfo.d{background:#141629;color:#E8EAF4;border-left:1px solid rgba(255,255,255,.10)}',
    '#fwinfo .h{display:flex;align-items:center;justify-content:space-between;padding:14px 16px;font-size:16px;font-weight:600;border-bottom:1px solid var(--fwi-line)}',
    '#fwinfo.l{--fwi-line:#E1E3EB;--fwi-mut:#6B6F85;--fwi-a:#2F6BEA;--fwi-chip:#E6F6EC;--fwi-chipc:#1C7C3E;--fwi-warn:#FFF3E0;--fwi-warnc:#A65A00}',
    '#fwinfo.d{--fwi-line:rgba(255,255,255,.10);--fwi-mut:#A8ACC2;--fwi-a:#8FB3FF;--fwi-chip:rgba(46,160,90,.2);--fwi-chipc:#7CDCA0;--fwi-warn:rgba(255,160,40,.18);--fwi-warnc:#FFC27A}',
    '#fwinfo .x{all:unset;cursor:pointer;width:28px;height:28px;border-radius:6px;display:flex;align-items:center;justify-content:center;color:var(--fwi-mut);font-size:18px}',
    '#fwinfo .x:hover{background:rgba(127,127,127,.15)}#fwinfo .x:focus-visible{outline:2px solid #3E7BFA}',
    '#fwinfo .b{flex:1;overflow:auto;padding:4px 16px 24px}',
    '#fwinfo section{padding:12px 0;border-bottom:1px solid var(--fwi-line)}',
    '#fwinfo h3{margin:0 0 8px;font-size:13px;font-weight:600}',
    '#fwinfo dl{display:grid;grid-template-columns:auto minmax(0,1fr);gap:6px 12px;margin:0}',
    '#fwinfo dt{color:var(--fwi-mut)}#fwinfo dd{margin:0;text-align:right;overflow-wrap:anywhere}',
    '#fwinfo .m{font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:12px}',
    '#fwinfo ul{margin:0;padding-left:18px}#fwinfo li{margin:0 0 6px}',
    '#fwinfo a{color:var(--fwi-a);text-decoration:none}#fwinfo a:hover{text-decoration:underline}',
    '#fwinfo .chip{display:inline-block;padding:1px 8px;border-radius:10px;font-size:11px;font-weight:600;background:var(--fwi-chip);color:var(--fwi-chipc)}',
    '#fwinfo .chip.w{background:var(--fwi-warn);color:var(--fwi-warnc)}',
    '#fwinfo summary{cursor:pointer;font-weight:600;list-style-position:inside}',
    '#fwinfo table{width:100%;border-collapse:collapse;margin-top:8px;font-size:11px}',
    '#fwinfo td{padding:3px 4px;border-top:1px solid var(--fwi-line);vertical-align:top}#fwinfo td.r{text-align:right;white-space:nowrap}',
    '#fwinfo .bad{color:#E5484D}',
    '#fwinfo .note{color:var(--fwi-mut);font-size:11px;margin-top:6px}'
  ].join('\n');

  // App version: what the app passed to FWAPPS.attach, else a VERSION constant in its inline scripts.
  function pageVersion(key) {
    var A = window.FWAPPS && FWAPPS.state;
    if (A && A.version) return A.version;
    var re = /VERSION\s*=\s*['"]([a-z0-9-]+\/\d+\.\d+\.\d+[^'"]*)['"]/g, m, list = [];
    var sc = document.scripts;
    for (var i = 0; i < sc.length; i++) { var t = sc[i].text; if (!t || t.length < 20) continue; re.lastIndex = 0; while ((m = re.exec(t))) list.push(m[1]); }
    list = list.filter(function (v) { return !/^fw-(apps|info)\//.test(v); });
    return list[0] || null;
  }
  function repoOf(key) {
    var A = window.FWAPPS, a = A && A.apps && A.apps.filter(function (x) { return x.k === key; })[0];
    return a ? a.repo : (location.pathname.split('/')[1] || null);
  }
  function loadBuild(repo) {
    if (S.build || !repo) return;
    var ck = 'fwinfo.build.' + repo, c = null;
    try { c = JSON.parse(sessionStorage.getItem(ck) || 'null'); } catch (e) {}
    if (c) { S.build = c; return; }
    S.build = { loading: true };
    fetch('https://api.github.com/repos/danjamesrafter-crypto/' + repo + '/commits?per_page=1', { headers: { Accept: 'application/vnd.github+json' } })
      .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then(function (j) {
        var x = j && j[0]; if (!x) throw new Error('no commits');
        S.build = { sha: x.sha.slice(0, 7), at: x.commit && x.commit.committer && x.commit.committer.date };
        try { sessionStorage.setItem(ck, JSON.stringify(S.build)); } catch (e) {}
        if (S.open) render();
      })
      .catch(function (e) { S.build = { err: String(e && e.message || e) }; if (S.open) render(); });
  }

  function kv(rows) { return '<dl>' + rows.filter(Boolean).map(function (r) { return '<dt>' + esc(r[0]) + '</dt><dd' + (r[2] ? ' class="m"' : '') + '>' + (r[3] ? r[1] : esc(r[1])) + '</dd>'; }).join('') + '</dl>'; }
  function sec(t, body) { return '<section><h3>' + esc(t) + '</h3>' + body + '</section>'; }
  function role(u) { if (!u) return '—'; if (u.root === true || (u.roles || []).indexOf('site_admin') >= 0) return 'Site Admin'; return 'Member'; }

  function render() {
    if (!S.el) return;
    var A = (window.FWAPPS && FWAPPS.state) || {}, key = A.app, I = INFO[key] || { name: key || document.title, method: [], data: [], libs: [SDK, RAIL] };
    var ext = A.ext, u = A.user || (ext && ext.user), c = (ext && ext.container) || {};
    var repo = repoOf(key), b = S.build || {};
    var ver = pageVersion(key);
    var live = !!(ext && ext.apiRequest);
    var calls = A.calls || [], failed = calls.filter(function (x) { return !x.ok; }).length;

    var h = '';
    h += sec('Context', kv([
      ['View', c.container_type ? c.container_type.charAt(0).toUpperCase() + c.container_type.slice(1) : (live ? 'Site' : 'Demo')],
      c.label ? ['Container', c.label] : null,
      ['Viewing As', live ? role(u) : 'Demo user'],
      ['User', u ? (u.email || u._id || u.id || '—') : '—'],
      A.origin ? ['Site', A.origin.replace(/^https?:\/\//, '')] : null
    ]));
    h += sec('Application', kv([
      ['App', ver || ((repo || '—') + ' (version not reported)'), true],
      ['Build', b.sha ? b.sha + ' · ' + String(b.at || '').replace(/:\d\d(\.\d+)?Z$/, 'Z') : (b.loading ? 'loading…' : (b.err ? 'unavailable (' + b.err + ')' : '—')), true],
      ['Mode', live ? '<span class="chip">Live</span>' : '<span class="chip w">Demo</span>', false, true],
      ['Tier', 'Research Preview'],
      ['Source', link(GH + repo, 'github.com/…/' + repo), false, true]
    ]));
    if (I.method && I.method.length) h += sec('Method', '<ul>' + I.method.map(function (m) { return '<li>' + esc(m) + '</li>'; }).join('') + '</ul>');
    h += sec('Data', kv((I.data || []).concat([['Loaded', A.attachedAt ? new Date(A.attachedAt).toLocaleTimeString() : '—']])));
    h += sec('Libraries', kv((I.libs || []).map(function (l) { return [l[0], link(l[3], [l[1], l[2]].filter(Boolean).join(' · ') || '—'), false, true]; })));
    var rows = calls.slice(-40).reverse().map(function (x) {
      return '<tr><td class="m">' + esc(x.m) + '</td><td class="m">' + esc(String(x.p).slice(0, 60)) + '</td><td class="r' + (x.ok ? '' : ' bad') + '">' + esc(x.ok ? 'ok' : (x.err || 'failed')) + '</td><td class="r">' + esc(x.ms) + ' ms</td></tr>';
    }).join('');
    h += '<section><details><summary>Diagnostics (' + calls.length + ' calls, ' + failed + ' failed)</summary>' +
      (rows ? '<table>' + rows + '</table>' : '<div class="note">No API calls seen yet.</div>') +
      '<div class="note">Calls through the Extension SDK since the app connected, newest first. ' + esc((window.FWAPPS && FWAPPS.version) || '') + ' · ' + VERSION + '</div></details></section>';

    S.el.className = dark() ? 'd' : 'l';
    S.el.querySelector('.b').innerHTML = h;
  }

  function mount() {
    if (S.el) return;
    if (!document.getElementById('fwinfo-css')) { var st = document.createElement('style'); st.id = 'fwinfo-css'; st.textContent = CSS; document.head.appendChild(st); }
    S.el = document.createElement('aside');
    S.el.id = 'fwinfo'; S.el.setAttribute('role', 'dialog'); S.el.setAttribute('aria-label', 'Info');
    S.el.innerHTML = '<div class="h"><span>Info</span><button type="button" class="x" aria-label="Close Info">×</button></div><div class="b"></div>';
    S.el.querySelector('.x').addEventListener('click', close);
    document.documentElement.appendChild(S.el);
  }
  function open() {
    var A = (window.FWAPPS && FWAPPS.state) || {};
    loadBuild(repoOf(A.app));
    mount(); S.el.style.display = ''; S.open = true; render();
    if (window.FWAPPS && FWAPPS.render) FWAPPS.render();
  }
  function close() { if (S.el) S.el.style.display = 'none'; S.open = false; if (window.FWAPPS && FWAPPS.render) FWAPPS.render(); }
  function toggle() { if (S.open) close(); else open(); }
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && S.open) close(); });

  window.FWINFO = { version: VERSION, open: open, close: close, toggle: toggle, isOpen: function () { return S.open; }, refresh: function () { if (S.open) render(); }, info: INFO };
})();
