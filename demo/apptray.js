// apptray, in the browser (demo/apptray.html).
//
// A stand-in for https://github.com/WilliamPring/apptray, built from its own demo
// (internal/ui/demo_test.go): the same apps, windows, quick settings and power
// actions, the same fuzzy matcher (internal/search/fuzzy.go, ported below), the
// same tabs, keys and wording. Nothing is ever run: where apptray would open an
// app or run a command, the window "closes" and says what it would have done.
(() => {
  'use strict';

  // ── Data: apptray's demoModel ─────────────────────────────────────────────────
  const FRIENDLY = {
    Audio: 'Media', AudioVideo: 'Media', Video: 'Media', Development: 'Development', IDE: 'Development',
    TextEditor: 'Development', Education: 'Education', Game: 'Games', Graphics: 'Graphics', Email: 'Internet',
    Network: 'Internet', WebBrowser: 'Internet', Office: 'Office', Science: 'Science', System: 'System',
    TerminalEmulator: 'System', Utility: 'Utilities',
  };
  const APPS = [
    { id: 'alacritty', name: 'Alacritty', cats: ['System', 'TerminalEmulator'] },
    { id: 'brave-browser', name: 'Brave', cats: ['Network', 'WebBrowser'] },
    { id: 'chromium', name: 'Chromium', cats: ['Network', 'WebBrowser'] },
    { id: 'code', name: 'Code', cats: ['TextEditor', 'Development'] },
    { id: 'firefox', name: 'Firefox', cats: ['Network', 'WebBrowser'] },
    { id: 'gimp', name: 'GIMP', cats: ['Graphics'] },
    { id: 'inkscape', name: 'Inkscape', cats: ['Graphics'] },
    { id: 'libreoffice-writer', name: 'LibreOffice Writer', cats: ['Office'] },
    { id: 'org.rncbc.qpwgraph', name: 'qpwgraph', generic: 'PipeWire Graph', keywords: ['Audio', 'PipeWire', 'Patchbay'], cats: ['AudioVideo'] },
    { id: 'slack', name: 'Slack', cats: ['Network'] },
    { id: 'steam', name: 'Steam', cats: ['Game'] },
    { id: 'thunderbird', name: 'Thunderbird', cats: ['Network', 'Email'] },
    { id: 'vlc', name: 'VLC', cats: ['AudioVideo'] },
  ];
  for (const a of APPS) a.category = a.cats.map((c) => FRIENDLY[c]).find(Boolean) || '';

  // Most recent first, the one you came from last (as wm.List gives them).
  const WINDOWS = [
    { id: 1, title: 'Release notes - Mozilla Firefox', cls: 'firefox', ws: '3' },
    { id: 2, title: 'nvim notes.md', cls: 'Alacritty', ws: '2' },
    { id: 3, title: 'Friends List', cls: 'steam', ws: '8', urgent: true },
    { id: 4, title: 'README.md - apptray - Code', cls: 'Code', ws: '1' },
    { id: 5, title: 'Dota 2', cls: 'steam_app_570', ws: '9' },
    { id: 6, title: 'Lo-fi beats to code to - Brave', cls: 'Brave-browser', ws: '3' },
    { id: 7, title: '~/repos/apptray - Alacritty', cls: 'Alacritty', ws: '1', focused: true },
  ];
  const CLASSES = {
    firefox: ['Firefox', '#d9541e'], Alacritty: ['Alacritty', '#2e8b57'], steam: ['Steam', '#2a6f97'],
    Code: ['Code', '#2e8b57'], 'Brave-browser': ['Brave', '#2a6f97'],
  };
  const PROGRAMS = ['btop', 'git', 'htop', 'nvim', 'ssh', 'top', 'vim'];
  const ACTIONS = [
    { name: 'Night light', command: 'nightlight toggle', state: 'on' },
    { name: 'Do not disturb', command: 'dunstctl set-paused toggle', state: 'off' },
    { name: 'Screenshot', command: 'flameshot gui' },
  ];
  // A typical i3 machine: systemd, i3lock, swap on disk.
  const POWER = [
    { name: 'Lock screen', command: 'i3lock', words: ['lock'] },
    { name: 'Suspend', command: 'systemctl suspend', words: ['sleep'] },
    { name: 'Hibernate', command: 'systemctl hibernate', words: ['sleep'] },
    { name: 'Log out', command: 'i3-msg exit', careful: true, words: ['logout', 'exit'] },
    { name: 'Reboot', command: 'systemctl reboot', careful: true, words: ['restart'] },
    { name: 'Shut down', command: 'systemctl poweroff', careful: true, words: ['shutdown', 'poweroff'] },
  ];
  // apptray's built-in themes (internal/config/theme.go). "dark" and "light" are
  // Fyne's own look, approximated here.
  const THEMES = {
    dark: ['#1c1c1c', '#2f2f2f', '#e6e6e6', '#8f8f8f', '#3d7ef0'],
    light: ['#f2f2f2', '#dcdcdc', '#1f1f1f', '#6f6f6f', '#2f6fe0'],
    black: ['#000000', '#161616', '#e6e6e6', '#7a7a7a', '#e86a33'],
    'catppuccin-latte': ['#eff1f5', '#ccd0da', '#4c4f69', '#8c8fa1', '#8839ef'],
    'catppuccin-mocha': ['#1e1e2e', '#313244', '#cdd6f4', '#7f849c', '#cba6f7'],
    dracula: ['#282a36', '#44475a', '#f8f8f2', '#6272a4', '#bd93f9'],
    gruvbox: ['#282828', '#3c3836', '#ebdbb2', '#928374', '#fabd2f'],
    nord: ['#2e3440', '#3b4252', '#eceff4', '#7b88a1', '#88c0d0'],
    'one-dark': ['#282c34', '#353b45', '#abb2bf', '#5c6370', '#61afef'],
    'rose-pine': ['#191724', '#26233a', '#e0def4', '#6e6a86', '#c4a7e7'],
    'solarized-dark': ['#002b36', '#073642', '#93a1a1', '#586e75', '#268bd2'],
    'solarized-light': ['#fdf6e3', '#eee8d5', '#586e75', '#93a1a1', '#268bd2'],
    'tokyo-night': ['#1a1b26', '#24283b', '#c0caf5', '#565f89', '#7aa2f7'],
  };
  const TABS = ['Search', 'Windows', 'Browse', 'System'];
  const MAC = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
  const PIN_KEY = 'Ctrl+S';
  const TAG_KEY = MAC ? 'Ctrl+T' : 'Alt+T'; // Ctrl+T is the browser's on Windows and Linux

  // ── Fuzzy matching: a port of internal/search/fuzzy.go ───────────────────────
  const WORD_START = 10, CONSECUTIVE = 5, GAP = 1, NEG = -1e9;
  const boundary = (c) => ' -_./:'.includes(c);

  function fuzzy(query, target) {
    const q = query.trim().toLowerCase(), hay = target.toLowerCase();
    if (!q) return { score: 0, pos: [] };
    let at = 0;
    for (const c of q) { const i = hay.indexOf(c, at); if (i < 0) return null; at = i + 1; }
    const n = hay.length, k = q.length;
    const ws = (j) => (j === 0 || boundary(hay[j - 1]) ? WORD_START : 0);
    let prev = new Array(n).fill(NEG), cur = new Array(n).fill(NEG);
    const from = [new Array(n).fill(-1)];
    for (let j = 0; j < n; j++) cur[j] = hay[j] === q[0] ? ws(j) - j * GAP : NEG;
    for (let i = 1; i < k; i++) {
      [prev, cur] = [cur, prev];
      const f = new Array(n).fill(-1);
      let best = NEG, bestAt = -1; // max of prev[p]+p for p < j-1
      for (let j = 0; j < n; j++) {
        if (j >= 2 && prev[j - 2] !== NEG && prev[j - 2] + (j - 2) > best) { best = prev[j - 2] + (j - 2); bestAt = j - 2; }
        cur[j] = NEG;
        if (hay[j] !== q[i]) continue;
        if (j >= 1 && prev[j - 1] !== NEG) { cur[j] = prev[j - 1] + CONSECUTIVE; f[j] = j - 1; }
        if (bestAt >= 0) { const s = best - (j - 1) * GAP + ws(j); if (s > cur[j]) { cur[j] = s; f[j] = bestAt; } }
      }
      from.push(f);
    }
    let score = NEG, end = -1;
    for (let j = 0; j < n; j++) if (cur[j] > score) { score = cur[j]; end = j; }
    if (end < 0 || score === NEG) return null;
    const pos = new Array(k);
    for (let i = k - 1; i >= 0; i--) { pos[i] = end; if (i > 0) end = from[i][end]; }
    return { score, pos };
  }

  // A word of the name (or an alias) starts with what you typed: "night", "reboot".
  const wordMatch = (q, name, words = []) => {
    q = q.trim().toLowerCase();
    return !!q && [...name.toLowerCase().split(/\s+/), ...words].some((w) => w.startsWith(q));
  };

  // ── State ─────────────────────────────────────────────────────────────────────
  let S;
  function fresh() {
    S = {
      tab: 0, query: '', sel: 0, folder: '', tagging: null, closed: false,
      pins: new Set(), groups: new Map(), usage: new Map(), recent: [],
      windows: WINDOWS.map((w) => ({ ...w })), actions: ACTIONS.map((a) => ({ ...a })),
      status: '', statusKind: '', confirm: null, items: [],
    };
  }

  const appByID = (id) => APPS.find((a) => a.id === id);
  const groupsOf = (id) => [...S.groups].filter(([, ids]) => ids.has(id)).map(([g]) => g).sort();

  function winInfo(w) {
    if (w.cls.startsWith('steam_app_')) return { app: w.title, detail: 'Steam game', color: '#b7791f', careful: true };
    const [app, color] = CLASSES[w.cls] || [w.cls, '#666'];
    // "README.md - apptray - Code" -> "README.md - apptray"
    const cut = w.title.lastIndexOf(' - ');
    const detail = cut > 0 && w.title.slice(cut + 3).toLowerCase().includes(app.toLowerCase()) ? w.title.slice(0, cut) : w.title;
    return { app, detail, color };
  }

  function usageRank(a, b) {
    const ua = S.usage.get(a.id) || { n: 0, t: 0 }, ub = S.usage.get(b.id) || { n: 0, t: 0 };
    return ub.n - ua.n || ub.t - ua.t || a.name.toLowerCase().localeCompare(b.name.toLowerCase());
  }

  const appItem = (a, m, detail) => ({
    kind: 'app', id: a.id, title: a.name, pos: m ? m.pos : [], right: a.category,
    detail: detail || groupsOf(a.id).join(', '), pinned: S.pins.has(a.id),
  });
  const windowItem = (w, i) => {
    const info = winInfo(w);
    return { kind: 'window', w, num: i + 1, title: info.app, detail: info.detail, color: info.color, careful: info.careful };
  };
  const actionItem = (a) => ({ kind: 'action', a, title: a.name });
  const powerItem = (p) => ({ kind: 'power', p, title: p.name, careful: p.careful });

  // ── Building the list for the current tab ─────────────────────────────────────
  function build() {
    const q = S.query;
    if (S.tagging) return tagItems(q);
    switch (TABS[S.tab]) {
      case 'Windows': return S.windows.map(windowItem)
        .filter((it) => !q.trim() || fuzzy(q, it.title) || fuzzy(q, it.detail));
      case 'Browse': return browseItems(q);
      case 'System': return systemItems(q);
      default: return searchItems(q);
    }
  }

  function searchItems(q) {
    if (q.startsWith('>')) return runItems(q.slice(1).trim());
    if (!q.trim()) {
      const pinned = APPS.filter((a) => S.pins.has(a.id)).sort(usageRank);
      const rest = APPS.filter((a) => !S.pins.has(a.id)).sort(usageRank);
      return [...pinned, ...rest].map((a) => appItem(a));
    }
    const items = [];
    // 1. Windows you already have open, for the apps that match.
    S.windows.forEach((w, i) => { if (fuzzy(q, winInfo(w).app)) items.push(windowItem(w, i)); });
    // 2. Apps by name, best match first; usage settles close calls.
    const named = APPS.map((a) => ({ a, m: fuzzy(q, a.name) })).filter((x) => x.m)
      .sort((x, y) => (y.m.score - x.m.score) || usageRank(x.a, y.a));
    named.forEach((x) => items.push(appItem(x.a, x.m)));
    // 3. Apps by description: generic name, keywords, categories, the program it runs.
    const ql = q.trim().toLowerCase();
    for (const a of APPS) {
      if (named.some((x) => x.a === a)) continue;
      const field = [a.generic, ...(a.keywords || []), ...a.cats, a.id].find((f) => f && f.toLowerCase().includes(ql));
      if (field) items.push(appItem(a, null, 'matches ' + field));
    }
    // 4. Quick settings and power actions, by a word of their name.
    S.actions.forEach((a) => { if (wordMatch(q, a.name)) items.push(actionItem(a)); });
    POWER.forEach((p) => { if (wordMatch(q, p.name, [...p.words, 'power'])) items.push(powerItem(p)); });
    // 5. Run: what you typed, always last.
    items.push({ kind: 'run', title: 'Run: ' + q.trim(), cmd: q.trim(), right: 'Shift+Enter in a terminal' });
    return items;
  }

  function runItems(cmd) {
    const all = [...S.recent, ...PROGRAMS.filter((p) => !S.recent.includes(p))];
    let list = all.map((p) => ({ p, m: fuzzy(cmd, p) })).filter((x) => x.m);
    if (cmd) list.sort((x, y) => y.m.score - x.m.score);
    const items = list.map((x) => ({ kind: 'run', title: x.p, cmd: x.p, pos: x.m.pos, right: S.recent.includes(x.p) ? 'recent' : '' }));
    if (cmd && !all.includes(cmd)) items.push({ kind: 'run', title: 'Run: ' + cmd, cmd, right: 'Shift+Enter in a terminal' });
    return items;
  }

  function browseItems(q) {
    if (S.folder) {
      const inside = APPS.filter((a) => a.category === S.folder || (S.groups.get(S.folder) || new Set()).has(a.id));
      return inside.map((a) => ({ a, m: fuzzy(q, a.name) })).filter((x) => x.m).map((x) => appItem(x.a, x.m));
    }
    const folders = new Map();
    for (const a of APPS) folders.set(a.category, (folders.get(a.category) || 0) + 1);
    for (const [g, ids] of S.groups) folders.set(g, ids.size);
    return [...folders].sort(([a], [b]) => a.localeCompare(b))
      .map(([name, n]) => ({ name, n, m: fuzzy(q, name) })).filter((x) => x.m)
      .map((x) => ({ kind: 'folder', title: x.name, pos: x.m.pos, right: String(x.n), group: S.groups.has(x.name) }));
  }

  function systemItems(q) {
    if (q.trim()) {
      return [
        ...S.actions.filter((a) => wordMatch(q, a.name) || fuzzy(q, a.name)).map(actionItem),
        ...POWER.filter((p) => wordMatch(q, p.name, p.words) || fuzzy(q, p.name)).map(powerItem),
      ];
    }
    return [{ kind: 'header', title: 'Quick settings' }, ...S.actions.map(actionItem),
      { kind: 'header', title: 'Session' }, ...POWER.map(powerItem)];
  }

  function tagItems(q) {
    const id = S.tagging.id;
    const items = [...S.groups.keys()].sort().map((g) => ({ g, m: fuzzy(q, g) })).filter((x) => x.m)
      .map((x) => ({ kind: 'tag', title: x.g, group: x.g, pos: x.m.pos, member: S.groups.get(x.g).has(id), right: String(S.groups.get(x.g).size) }));
    const name = q.trim();
    if (name && ![...S.groups.keys()].some((g) => g.toLowerCase() === name.toLowerCase())) {
      items.push({ kind: 'tag', title: 'New group: ' + name, group: name, isNew: true });
    }
    return items;
  }

  // ── DOM ───────────────────────────────────────────────────────────────────────
  const $ = (id) => document.getElementById(id);
  const root = $('apptray'), input = $('at-input'), list = $('at-list'), crumb = $('at-crumb'),
    hint = $('at-hint'), tabs = $('at-tabs'), closedBox = $('at-closed'), closedWhat = $('at-closed-what');
  if (!root) return;

  function el(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined) e.textContent = text;
    return e;
  }

  // The title, with the letters the search matched in bold accent.
  function titleEl(it, bold) {
    const t = el('span', 'at-title' + (bold ? ' bold' : ''));
    const pos = new Set(it.pos || []);
    if (!pos.size) { t.textContent = it.title; return t; }
    [...it.title].forEach((c, i) => t.append(pos.has(i) ? el('mark', '', c) : document.createTextNode(c)));
    return t;
  }

  function rowEl(it, i) {
    const li = el('li', 'at-row');
    li.id = 'at-row-' + i;
    if (it.kind === 'header') { li.classList.add('header'); li.textContent = it.title; return li; }
    li.setAttribute('role', 'option');
    li.setAttribute('aria-selected', String(i === S.sel));
    if (i === S.sel) li.classList.add('sel');
    const right = el('span', 'at-right');
    switch (it.kind) {
      case 'window': {
        if (TABS[S.tab] === 'Windows') li.append(el('span', 'at-gut num', it.num <= 9 ? String(it.num) : ''));
        else li.append(el('span', 'at-gut', ''));
        const b = el('span', 'at-badge', it.title[0].toUpperCase());
        b.style.background = it.color;
        li.append(b, titleEl(it, true), el('span', 'at-detail', it.detail));
        if (it.w.urgent) right.append(el('span', 'at-pill urgent', 'needs you'));
        if (it.w.focused) right.append(el('span', 'current', 'current'));
        right.append(el('span', 'at-ws', it.w.ws));
        break;
      }
      case 'app':
        li.append(el('span', 'at-gut' + (it.pinned ? ' star' : ''), it.pinned ? '★' : ''), titleEl(it), el('span', 'at-detail', it.detail));
        right.textContent = it.right;
        break;
      case 'action': {
        const a = it.a;
        li.append(el('span', 'at-gut', a.state ? '' : '›'), titleEl(it), el('span', 'at-detail', ''));
        if (a.state) right.append(el('span', 'at-pill ' + a.state, a.state === 'on' ? 'On' : 'Off'));
        break;
      }
      case 'power':
        li.append(el('span', 'at-gut' + (it.careful ? ' bang' : ''), it.careful ? '!' : ''), titleEl(it), el('span', 'at-detail', ''));
        right.append(el('span', 'mono', it.p.command));
        break;
      case 'tag':
        li.append(el('span', 'at-gut star', it.member ? '✓' : ''), titleEl(it), el('span', 'at-detail', ''));
        right.textContent = it.right || '';
        break;
      default: // run, folder
        li.append(el('span', 'at-gut', it.kind === 'folder' && it.group ? '#' : ''), titleEl(it), el('span', 'at-detail', ''));
        right.textContent = it.right || '';
    }
    li.append(right);
    li.addEventListener('mousedown', (e) => e.preventDefault()); // keep focus in the search box
    li.addEventListener('click', (e) => { S.sel = i; activate({ shift: e.shiftKey, ctrl: e.ctrlKey }); });
    return li;
  }

  const selectable = (i) => S.items[i] && S.items[i].kind !== 'header';
  function firstSelectable() { const i = S.items.findIndex((_, j) => selectable(j)); return i < 0 ? 0 : i; }

  function placeholder() {
    if (S.tagging) return 'Group name...';
    switch (TABS[S.tab]) {
      case 'Windows': return 'Find a window...';
      case 'Browse': return S.folder ? 'Search ' + S.folder + '...' : 'Find a group...';
      case 'System': return 'Quick settings, lock, suspend, reboot, shut down...';
      default: return 'Search windows, apps and settings, or type > to run a command';
    }
  }

  function setHint(text, code) {
    hint.textContent = text;
    if (code) hint.append(el('code', '', code));
  }

  function renderHint(it) {
    if (S.tagging) return setHint('Enter add / remove · Esc cancel');
    if (it && it.kind === 'action') {
      return it.a.state ? setHint('Enter run · Shift+Enter run and stay open · ', it.a.command) : setHint('Enter run · ', it.a.command);
    }
    if (TABS[S.tab] === 'Search' && S.query.startsWith('>')) return setHint('Enter run · Shift+Enter in a terminal · Esc close');
    if (TABS[S.tab] === 'Windows') {
      const urgent = S.windows.some((w) => w.urgent) ? ' · Ctrl+G needs you' : '';
      return setHint('Enter switch · Ctrl+Enter bring here · Tab next' + urgent + ' · Shift+Del close');
    }
    if (TABS[S.tab] === 'System') return setHint('Enter run · log out, reboot and shut down ask twice · Esc close');
    return setHint(`Enter open · ${PIN_KEY} pin · ${TAG_KEY} tag · > run a command · Tab next tab`);
  }

  function renderCrumb() {
    crumb.className = 'at-crumb' + (S.statusKind ? ' ' + S.statusKind : '');
    crumb.textContent = '';
    if (S.status) { crumb.textContent = S.status; return; }
    if (S.tagging) { crumb.textContent = `Tag ${S.tagging.name}: pick a group or type a new one`; return; }
    let name = TABS[S.tab];
    if (name === 'Search' && S.query.startsWith('>')) name = 'Run';
    if (name === 'Browse' && S.folder) name = 'Browse / ' + S.folder;
    crumb.append(name + ' ', el('span', 'n', `(${S.items.filter((it) => it.kind !== 'header').length})`));
  }

  function render(keepSel) {
    S.items = build();
    if (!keepSel || !selectable(S.sel)) S.sel = firstSelectable();
    input.placeholder = placeholder();
    if (input.value !== S.query) input.value = S.query;
    list.textContent = '';
    if (!S.items.length) {
      list.append(el('li', 'at-empty', emptyText()));
    } else {
      S.items.forEach((it, i) => list.append(rowEl(it, i)));
      const cur = $('at-row-' + S.sel);
      if (cur) { cur.scrollIntoView({ block: 'nearest' }); input.setAttribute('aria-activedescendant', cur.id); }
    }
    renderCrumb();
    renderHint(S.items[S.sel]);
    tabs.querySelectorAll('.at-tab').forEach((b, i) => {
      b.classList.toggle('on', i === S.tab);
      b.setAttribute('aria-selected', String(i === S.tab));
    });
  }

  function emptyText() {
    const q = S.query.trim();
    if (S.tagging) return 'Type a group name';
    switch (TABS[S.tab]) {
      case 'Windows': return S.windows.length ? `No window matches "${q}"` : 'No open windows found. Switching windows needs i3 or sway.';
      case 'Browse': return S.folder ? `Nothing in ${S.folder} matches "${q}"` : `No group matches "${q}"`;
      case 'System': return `No setting or power action matches "${q}"`;
      default: return S.query.startsWith('>') ? 'Type a command to run' : 'Nothing here yet';
    }
  }

  // ── Doing things ──────────────────────────────────────────────────────────────
  function say(text, kind) { S.status = text; S.statusKind = kind || 'status'; }
  function quiet() { S.status = ''; S.statusKind = ''; S.confirm = null; }

  // apptray closes once it has done something. Here it says what it would have done.
  function close(what) {
    S.closed = true;
    closedWhat.textContent = '';
    if (Array.isArray(what)) closedWhat.append(what[0], el('code', '', what[1]));
    else closedWhat.textContent = what;
    closedBox.hidden = false;
    root.focus();
  }

  function reopen() {
    if (!S.closed) return;
    S.closed = false;
    closedBox.hidden = true;
    S.tab = 0; S.query = ''; S.folder = ''; S.tagging = null; quiet();
    render();
    input.focus();
  }

  function used(id) { const u = S.usage.get(id) || { n: 0, t: 0 }; S.usage.set(id, { n: u.n + 1, t: Date.now() }); }

  function switchTo(w) {
    // The window you were in becomes the most recent; the one you switch to is now current.
    const was = S.windows.find((x) => x.focused);
    w.urgent = false;
    if (was === w) return;
    if (was) was.focused = false;
    w.focused = true;
    S.windows = [was, ...S.windows.filter((x) => x !== was && x !== w), w].filter(Boolean);
  }

  function activate(mods = {}) {
    const it = S.items[S.sel];
    if (!it || it.kind === 'header') return;
    switch (it.kind) {
      case 'app': {
        const a = appByID(it.id);
        used(a.id);
        return close(`apptray would start ${a.name}, on this workspace.`);
      }
      case 'window': {
        const info = winInfo(it.w);
        if (mods.ctrl) { switchTo(it.w); return close(`apptray would bring ${info.app} here, onto your workspace.`); }
        switchTo(it.w);
        return close(`apptray would switch to ${info.app}, on workspace ${it.w.ws}.`);
      }
      case 'run': {
        S.recent = [it.cmd, ...S.recent.filter((c) => c !== it.cmd)].slice(0, 50);
        return mods.shift ? close(['apptray would run, in a terminal: ', 'alacritty -e ' + it.cmd]) : close(['apptray would run: ', it.cmd]);
      }
      case 'action': {
        const a = it.a;
        if (!a.state) return close(['apptray would hide, then run: ', a.command]);
        a.state = a.state === 'on' ? 'off' : 'on';
        if (mods.shift) { quiet(); say(`${a.name} is ${a.state}`); return render(true); }
        return close(['apptray would run: ', a.command]);
      }
      case 'power': {
        const p = it.p;
        if (p.careful && S.confirm !== p.name) {
          S.confirm = p.name;
          say(`Enter again to ${p.name.toLowerCase()}: unsaved work in open apps is lost`, 'warn');
          return render(true);
        }
        return close(['apptray would run: ', p.command]);
      }
      case 'folder':
        S.folder = it.title; S.query = ''; quiet();
        return render();
      case 'tag': {
        const id = S.tagging.id;
        if (!S.groups.has(it.group)) S.groups.set(it.group, new Set());
        const ids = S.groups.get(it.group);
        if (ids.has(id)) ids.delete(id); else ids.add(id);
        if (!ids.size) S.groups.delete(it.group);
        const name = S.tagging.name;
        S.tagging = null; S.query = ''; quiet();
        say('Tags saved for ' + name);
        return render();
      }
    }
  }

  function pin() {
    const it = S.items[S.sel];
    if (!it || it.kind !== 'app') { say('Only apps can be pinned'); return render(true); }
    const now = !S.pins.has(it.id);
    if (now) S.pins.add(it.id); else S.pins.delete(it.id);
    say((now ? 'Pinned ' : 'Unpinned ') + it.title);
    render(true);
  }

  function tag() {
    const it = S.items[S.sel];
    if (!it || it.kind !== 'app') { say('Only apps can be tagged'); return render(true); }
    S.tagging = { id: it.id, name: it.title }; S.query = ''; quiet();
    render();
  }

  function closeWindow() {
    const it = S.items[S.sel];
    if (TABS[S.tab] !== 'Windows' || !it || it.kind !== 'window') { say('Only windows can be closed'); return render(true); }
    if (it.careful && S.confirm !== 'close:' + it.w.id) {
      S.confirm = 'close:' + it.w.id;
      say(`Shift+Delete again to close ${it.title}: unsaved progress is lost`, 'warn');
      return render(true);
    }
    S.windows = S.windows.filter((w) => w !== it.w);
    quiet(); say('Closed ' + it.title);
    render(true);
  }

  function needsYou() {
    const i = S.windows.findIndex((w) => w.urgent);
    if (i < 0) { say('Nothing needs you right now'); return render(true); }
    S.tab = 1; S.query = ''; S.folder = ''; S.tagging = null; quiet();
    render(); S.sel = i; render(true);
  }

  function move(d) {
    if (!S.items.length) return;
    let i = S.sel;
    for (let step = 0; step < S.items.length; step++) {
      i = Math.max(0, Math.min(S.items.length - 1, i + d));
      if (selectable(i)) break;
      if (i === 0 || i === S.items.length - 1) { i = S.sel; break; }
    }
    if (i !== S.sel) { S.sel = i; quiet(); } // moving away forgets a question ("Enter again to reboot")
    render(true);
  }

  function setTab(t) {
    S.tab = (t + TABS.length) % TABS.length;
    S.query = ''; S.folder = ''; S.tagging = null; quiet();
    render();
  }

  // ── Keys ──────────────────────────────────────────────────────────────────────
  root.addEventListener('keydown', (e) => {
    if (S.closed) {
      if (['Shift', 'Control', 'Alt', 'Meta', 'Tab'].includes(e.key)) return;
      e.preventDefault(); reopen(); return;
    }
    const k = e.key, ctrl = e.ctrlKey && !e.metaKey, alt = e.altKey && !e.ctrlKey && !e.metaKey;
    const handled = () => { e.preventDefault(); e.stopPropagation(); };
    const code = e.code; // layout-independent, for Alt combos (Option+S is "ß" on a Mac)

    if (ctrl && /^Digit[1-9]$/.test(code)) {
      if (TABS[S.tab] === 'Windows') { handled(); const n = Number(code.slice(5)) - 1; if (S.items[n]) { S.sel = n; activate(); } }
      return;
    }
    if ((ctrl && code === 'KeyS') || (alt && code === 'KeyS')) { handled(); return pin(); }
    if ((ctrl && code === 'KeyT') || (alt && code === 'KeyT')) { handled(); return tag(); }
    if (ctrl && code === 'KeyU') { handled(); S.query = ''; quiet(); return render(); }
    if (ctrl && code === 'KeyG') { handled(); return needsYou(); }
    if ((ctrl && (code === 'KeyN' || code === 'KeyJ')) || k === 'ArrowDown') { handled(); return move(1); }
    if ((ctrl && (code === 'KeyP' || code === 'KeyK')) || k === 'ArrowUp') { handled(); return move(-1); }
    if (k === 'PageDown') { handled(); return move(8); }
    if (k === 'PageUp') { handled(); return move(-8); }
    if (k === 'Tab') { handled(); return setTab(S.tab + (e.shiftKey ? -1 : 1)); }
    if (!S.query && (k === 'ArrowRight' || k === 'ArrowLeft')) { handled(); return setTab(S.tab + (k === 'ArrowRight' ? 1 : -1)); }
    if (k === 'Enter') { handled(); return activate({ shift: e.shiftKey, ctrl: e.ctrlKey }); }
    if (k === 'Delete' && e.shiftKey) { handled(); return closeWindow(); }
    if (k === 'Backspace' && !S.query && S.folder) { handled(); S.folder = ''; quiet(); return render(); }
    if (k === 'Escape') {
      handled();
      if (S.tagging) { S.tagging = null; S.query = ''; quiet(); return render(); }
      return close('Esc closes apptray.');
    }
  });

  input.addEventListener('input', () => {
    S.query = input.value; quiet();
    render();
  });

  // Clicking anywhere in the window puts you back in the search box.
  root.addEventListener('mousedown', (e) => {
    if (S.closed || e.target === input) return;
    if (e.target.closest('button, select')) return;
    e.preventDefault(); input.focus();
  });

  TABS.forEach((name, i) => {
    const b = el('button', 'at-tab', name);
    b.type = 'button';
    b.setAttribute('role', 'tab');
    b.addEventListener('mousedown', (e) => e.preventDefault());
    b.addEventListener('click', () => { setTab(i); input.focus(); });
    tabs.append(b);
  });
  $('at-reopen').addEventListener('click', reopen);

  // ── Themes ────────────────────────────────────────────────────────────────────
  const themeSel = $('at-theme');
  function applyTheme(name) {
    const [bg, surface, text, muted, accent] = THEMES[name] || THEMES.dark;
    const st = root.style;
    st.setProperty('--at-bg', bg); st.setProperty('--at-surface', surface); st.setProperty('--at-text', text);
    st.setProperty('--at-muted', muted); st.setProperty('--at-accent', accent);
  }
  Object.keys(THEMES).forEach((name) => themeSel.append(new Option(name, name)));
  themeSel.addEventListener('change', () => applyTheme(themeSel.value));

  $('at-reset').addEventListener('click', () => {
    fresh(); closedBox.hidden = true; render(); input.focus();
  });

  document.querySelectorAll('kbd[data-key="tag"]').forEach((k) => { k.textContent = TAG_KEY; });

  fresh();
  applyTheme('dark');
  render();
})();
