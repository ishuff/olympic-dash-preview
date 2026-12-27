/* Olympics Dash: the race, the scoring and the group standings. */
(function () {
  'use strict';

  var BOARD = 'https://script.google.com/macros/s/AKfycbwzCQvQ8YdiECo_nWLzAMKNZHkyHP1UoVPi1B2QzWfHvGXnMlgFK1gYLQxCO3g7cp_2tA/exec';
  // A right answer is worth 125 m, plus up to 17.8 m for speed. Seven right always beats six right, however quick.
  // The scoreboard checks this range, so change backend/Code.js too if these change.
  var STEP = 125, QUICK = 17.8, SECONDS = 24, GRACE = 3;
  var LADDER = [1, 1, 2, 1, 2, 2, 3];                       // the same climb in difficulty every race
  var LINES = [{ at: 375, kind: 'bronze' }, { at: 500, kind: 'silver' }, { at: 750, kind: 'gold' }];
  var MODE = { all: 'All Olympics', winter: 'Winter', summer: 'Summer' };

  var $ = function (id) { return document.getElementById(id); };
  var stage = $('stage'), reduced = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var store = {
    get: function (k, d) { try { var v = localStorage.getItem('odpreview_' + k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
    set: function (k, v) { try { localStorage.setItem('odpreview_' + k, JSON.stringify(v)); } catch (e) { /* private browsing: play on without saving */ } }
  };
  var player = store.get('name', ''), boards = store.get('boards', null), bank = [], race = null, tabMode = 'all', screen = 'home', seenBoard = false;
  if (typeof player !== 'string') player = '';

  /* ---------- rooms ----------
     Each family has its own: the ten letters after the # in its link. A link opens that room and the phone remembers it. A phone that played before there
     were rooms (it has a name, no room) asks the scoreboard once which is its family's. Anyone else begins by making a room. */
  var linked = function () { var h = /^#([a-z0-9]{10})$/i.exec(location.hash); return h ? h[1].toLowerCase() : ''; }, group = store.get('group', ''), had = group, old = false, moved = false;
  if (typeof group !== 'string') group = had = '';
  if (linked() && linked() !== group) { moved = !!had; group = linked(); if (had) { boards = null; store.set('boards', null); store.set('room', null); } }
  /* The rooms this phone has been let into, by a link or a code. The list lives on this phone and nowhere else: the scoreboard never tells anyone what rooms there are. */
  var known = store.get('rooms', []); if (!Array.isArray(known)) known = []; if (moved) known.forEach(function (r) { if (r.g === group) boards = r.b || null; });
  function keepRoom(g, b) { var r = known.filter(function (x) { return x.g === g; })[0]; if (!r) known.push(r = { g: g }); r.b = b; store.set('rooms', known); drawRoom(); }
  function dropRoom(g) { known = known.filter(function (r) { return r.g !== g; }); store.set('rooms', known); }
  function roomName(b) { return b && b.name || ''; }
  function people(b) { var n = [], had = {}; ['together', 'all', 'winter', 'summer'].forEach(function (m) { (b && Array.isArray(b[m]) ? b[m] : []).forEach(function (r) { var k = String(r.n).toLowerCase(); if (!had[k]) { had[k] = 1; n.push(r.n); } }); }); return !n.length ? 'Nobody has raced here yet' : n.length < 4 ? n.join(', ') : n.slice(0, 3).join(', ') + ' and ' + (n.length - 3) + ' more'; }
  function drawRoom() { var n = roomName(boards), t = n ? n + ' standings' : 'Standings'; $('here').textContent = (n || 'Groups') + ' \u25be'; $('here').setAttribute('aria-label', n ? 'You are in ' + n + '. Switch groups' : 'Your groups'); $('boardh').textContent = t; $('board').setAttribute('aria-label', t); }
  function inHere() { var n = roomName(boards); return n || 'the group'; }
  function enterRoom(g) { group = g; old = false; store.set('group', g); try { history.replaceState(null, '', location.pathname + location.search + '#' + g); } catch (e) { /* the phone still remembers it */ } }
  if (group) enterRoom(group); else old = !!(player || store.get('id', '') || store.get('pb', null));

  var scene = new Scene($('scene'), { reduced: reduced });
  window.__od = { scene: scene, race: function () { return race; } };       // for testing

  /* ---------- small helpers ---------- */
  function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
  function same(a, b) { return String(a).toLowerCase() === String(b).toLowerCase(); }
  function clean(s) { return String(s || '').replace(/[<>&"'`\\\u0000-\u001f\u007f]/g, '').replace(/\s+/g, ' ').trim().slice(0, 14).trim(); }
  function m(n) { return Math.round(n).toLocaleString('en-CA') + '\u00a0m'; }
  function nth(n) { var t = n % 100, u = n % 10; return n + (t > 10 && t < 14 ? 'th' : u === 1 ? 'st' : u === 2 ? 'nd' : u === 3 ? 'rd' : 'th'); }
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; }
  function leaf() { var n = 'http://www.w3.org/2000/svg', s = document.createElementNS(n, 'svg'), p = document.createElementNS(n, 'path'); s.setAttribute('viewBox', '-2100 -2150 4200 4200'); p.setAttribute('d', Scene.LEAF); s.append(p); return s; }
  function medalFor(s) { var k = null; LINES.forEach(function (l) { if (s >= l.at) k = l.kind; }); return k; }
  function rows(mode) { return (boards && Array.isArray(boards[mode]) ? boards[mode] : []).filter(function (r) { return r && r.n && isFinite(r.s); }); }

  function place(list, i) { return 1 + list.filter(function (r) { return r.s > list[i].s; }).length; }   // equal scores share a place

  /* ---------- questions ---------- */
  // The bank keeps growing while people play. An open page looks for new or mended questions every few minutes and takes them in quietly; a look that
  // fails changes nothing. The list itself is never replaced, because Race together holds the same one.
  /* Science mode: the flask at the top right. This phone's questions come from science.json and its racers wear lab coats; everything else is the same.
     The button shows itself once there are enough questions to race with. */
  var sci = [], lab = store.get('lab', 0), ENOUGH = 40, SCIENCE = ['', 'easy', 'medium', 'hard'];
  lab = lab === true ? 2 : SCIENCE[lab] ? lab : 0;        // 0 is off; the flask fills to its first, second or third mark
  function cur() { return lab && sci.length >= ENOUGH ? sci : bank; }
  function seenKey() { return cur() === sci ? 'seensci' : 'seen'; }
  // Easy, medium or hard, in science only. The race asks for a level from 1 to 3 and medium gives it. Easy asks for the questions marked easy (rank 0), with an
  // ordinary level 1 where the climb would reach 3. Hard goes a step up or more.
  function rank(q) { return q.easy ? 0 : q.level; }
  function tune(lv, r) { if (r === undefined) r = Math.random(); return cur() !== sci || lab === 2 ? lv : lab === 1 ? (lv === 3 ? 1 : 0) : lv === 1 ? (r < 0.6 ? 2 : 3) : lv === 2 && r < 0.4 ? 2 : 3; }
  // The line above the title: name a category and the title makes room for it, or '' to close it.
  function category(name) { var c = $('cat'); if (name) c.textContent = name; c.setAttribute('aria-hidden', !name); $('title').classList.toggle('has', !!name); }
  function labShow(on) { if (on !== undefined) labShow.on = on; var b = $('lab'); b.hidden = !labShow.on || sci.length < ENOUGH; if (b.hidden) $('labtip').hidden = true; b.setAttribute('aria-pressed', cur() === sci); b.setAttribute('aria-label', cur() === sci ? 'Science mode, ' + SCIENCE[lab] : 'Science mode, off'); b.setAttribute('data-level', cur() === sci ? lab : 0);
    var y = [13.7, 16.7, 13.7, 10.7][lab], e = (y - 8.2) * 0.5258; b.querySelector('.mix').setAttribute('d', 'M' + (9.8 - e) + ' ' + y + 'H' + (14.2 + e) + 'L19.3 17.9a2.2 2.2 0 0 1-1.95 3.3H6.65A2.2 2.2 0 0 1 4.7 17.9z'); Scene.lab = cur() === sci; category(Scene.lab ? 'Science' : ''); }
  function more(d, bank) {
    var by = {}; bank.forEach(function (q) { by[q.id] = q; });
    (d && d.questions || []).forEach(function (q) { if (!q || !q.id || !q.q || !Array.isArray(q.a) || q.a.length !== 4) return; if (by[q.id]) Object.assign(by[q.id], q); else bank.push(q); });
  }
  function look() { return fetch('questions.json', { cache: 'no-cache' }).then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (d) { more(d, bank); window.__od.count = bank.length; }); }
  function lookSci() { return fetch('science.json', { cache: 'no-cache' }).then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (d) { more(d, sci); window.__od.science = sci.length; labShow(); }).catch(function () { /* none yet, or no connection: the button stays away */ }); }
  var ready = look().then(function () { return lab ? lookSci() : (lookSci(), null); }), looked = Date.now();
  function fetchAll() { looked = Date.now(); look().catch(function () { /* next time */ }); lookSci(); }
  setInterval(function () { if (!document.hidden && Date.now() - looked >= 150000) fetchAll(); }, 5000);
  // How stale each question is on this phone. New ones first, in any order. Once a level has all been seen, any of the half seen longest ago may
  // come back, drawn at random: always taking the single oldest would replay the whole level in the same order.
  function stale(seen) {
    var at = {}, groups = {}, cost = {}; seen.forEach(function (id, i) { at[id] = i + 1; });
    cur().forEach(function (q) { var g = q.season + rank(q); (groups[g] = groups[g] || []).push(q); });
    Object.keys(groups).forEach(function (g) { groups[g].filter(function (q) { return at[q.id]; }).sort(function (a, b) { return at[b.id] - at[a.id]; }).forEach(function (q, i) { cost[q.id] = i < groups[g].length / 2 ? 75 + 60 * Math.random() : 25 + 20 * Math.random(); }); });
    return cost;
  }
  function remember(ids) { store.set(seenKey(), store.get(seenKey(), []).filter(function (id) { return ids.indexOf(id) < 0; }).concat(ids).slice(-cur().length)); }
  // The four answers in random places, and the right one never where it was the last time this question came up.
  function deal(q) {
    var opts = shuffle(q.a.map(function (t, i) { return { t: t, ok: i === 0 }; })), spots = store.get('spots', {}), i = opts.findIndex(function (o) { return o.ok; });
    if (spots[q.id] === i) { var j = (i + 1 + Math.floor(Math.random() * 3)) % 4, t = opts[i]; opts[i] = opts[j]; opts[j] = t; i = j; }
    spots[q.id] = i; store.set('spots', spots); return opts;
  }
  function choose(mode) {
    var old = stale(store.get(seenKey(), [])), science = cur() === sci;
    var slots = LADDER.map(function (lv, i) { return { lv: tune(lv), i: i }; }), cas = shuffle([0, 1, 2, 3, 4, 5, 6]).slice(0, Math.random() < 0.5 ? 3 : 4);
    slots.forEach(function (s) { s.ca = cas.indexOf(s.i) >= 0; });
    if (mode === 'all' && !science) { var winters = shuffle([0, 1, 2, 3, 4, 5, 6]).slice(0, Math.random() < 0.5 ? 3 : 4); slots.forEach(function (s) { s.se = winters.indexOf(s.i) >= 0 ? 'W' : 'S'; }); }
    var topics = {}, answers = {}, used = {}, out = [], pool = cur().filter(function (q) { return science || mode === 'all' || q.season === (mode === 'winter' ? 'W' : 'S'); });
    // Fill the hardest places first. Every wish has a cost: a question seen lately costs more than one a step easier.
    slots.slice().sort(function (a, b) { return b.lv - a.lv; }).forEach(function (s) {
      var best = null, bc = Infinity;
      shuffle(pool.slice()).forEach(function (q) {
        if (used[q.id]) return;
        var c = Math.abs(rank(q) - s.lv) * 60 + (!science && !!q.ca !== s.ca ? 45 : 0) + (s.se && q.season !== s.se ? 14 : 0) + (topics[q.topic] ? 2000 : 0) + (answers[q.a[0]] ? 400 : 0) + (old[q.id] || 0);
        if (c < bc) { bc = c; best = q; }
      });
      if (!best) return; used[best.id] = topics[best.topic] = answers[best.a[0]] = 1; out[s.i] = best;
    });
    out = out.filter(Boolean); var ids = out.map(function (q) { return q.id; });
    remember(ids);
    return out;
  }

  window.__od.choose = choose;

  /* ---------- standings: only real results, kept on the phone until they arrive ---------- */
  function call(body) {
    var ctl = window.AbortController ? new AbortController() : null, timer = setTimeout(function () { if (ctl) ctl.abort(); }, 20000);
    var to = body && body.g || group, msg = Object.assign({}, body || { see: true }); if (to && !msg.make) msg.g = to;
    var opt = { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(msg) };
    if (ctl) opt.signal = ctl.signal;
    return fetch(BOARD, opt).then(function (r) { if (!r.ok) throw new Error('offline'); return r.json(); }).then(function (d) {
      clearTimeout(timer); if (d && d.g && (msg.make || old)) { enterRoom(d.g); to = group; } if (d && d.error === 'room' && to === group) { dropRoom(to); gate(old ? 'make' : 'lost'); old = false; } if (d && d.boards && to) { if (to === group) boards = d.boards; keepRoom(to, d.boards); } if (d && d.boards && to === group) { boards = d.boards; seenBoard = true; store.set('boards', boards); drawLeads(); if (!$('board').hidden) drawBoard(); } return d;
    }, function (e) { clearTimeout(timer); throw e; });
  }
  var sending = null;
  function flush() {
    if (sending) return sending.then(function () { return store.get('unsent', []).length ? flush() : true; });
    var step = function () {
      var q = store.get('unsent', []); if (!q.length) return Promise.resolve(true);
      return call(q[0]).then(function (d) {
        if (!d || (!d.ok && d.error === 'try again')) return false;            // busy: keep it for the next visit
        var id = q[0].id; store.set('unsent', store.get('unsent', []).filter(function (r) { return r.id !== id; })); return step();
      });
    };
    sending = step().catch(function () { return false; }).then(function (ok) { sending = null; return ok; });
    return sending;
  }
  function refresh() { if (!group && !old) return Promise.resolve(false); if (old) return call({ mine: true }).then(function (d) { return d && d.ok ? flush() : false; }, function () { return false; }); return (store.get('unsent', []).length ? flush() : call()).catch(function () { return false; }); }

  function drawLeads() {
    document.querySelectorAll('.mode').forEach(function (b) { var r = rows(b.dataset.mode)[0], s = b.querySelector('.lead'); s.textContent = ''; if (r) { s.append(el('span', 'said', 'Leader '), r.n, el('b', '', m(r.s))); $('modes').classList.add('led'); } });
  }
  function boardUp(on) { $('board').hidden = !on; document.body.classList.toggle('reading', on); document.body.classList.toggle('away', on && !!window.__od.away); layout(true); }        // the flask sits above everything, so it steps aside while the standings are open
  function openBoard(mode) { tabMode = mode || (race && race.mode) || window.__od.tab || 'all'; boardUp(true); $('board').scrollTop = 0; drawBoard(); $('closeboard').focus({ preventScroll: true }); $('bnote').textContent = seenBoard ? '' : 'Fetching the latest results\u2026'; refresh().then(function (ok) { note(ok); }); }
  function note(ok) { var n = $('bnote'); if (ok === false) n.textContent = 'No connection just now.' + (boards ? ' These are the last results this phone saw.' : ''); else n.textContent = rows(tabMode).length ? '' : tabMode === 'together' ? 'No races together yet. The first win is open.' : 'No races here yet. The top step is open.'; }
  // Races together make a medal table: a win is a gold, and golds count first, then silvers, then bronzes.
  function drawWins(ol) {
    var list = rows('together'), KINDS = ['gold', 'silver', 'bronze'], of = function (r) { return [r.s, r.two || 0, r.three || 0]; };
    var c = function (ms) { var s = Math.floor(ms / 100); return Math.floor(s / 600) + ':' + ('0' + Math.floor(s / 10) % 60).slice(-2) + '.' + s % 10; };
    if (list.length) { var top = el('li', 'th'); top.append(el('span', ''), el('span', ''), el('span', '', 'Wins'), el('span', '', '2nd'), el('span', '', '3rd')); ol.append(top); }
    list.forEach(function (r) {
      var mine = of(r), better = list.filter(function (q) { var o = of(q); return (o[0] - mine[0] || o[1] - mine[1] || o[2] - mine[2]) > 0; }).length;
      var li = el('li', same(r.n, player) ? 'mine' : ''), who = el('div', 'tw'), b = r.best || {}; who.append(el('div', 'tn', r.n));
      if (b.summer) who.append(el('small', '', 'Rowing ' + c(b.summer))); if (b.winter) who.append(el('small', '', 'Skiing ' + c(b.winter))); if (b.biathlon) who.append(el('small', '', 'Biathlon ' + c(b.biathlon)));
      if (b.aerials) who.append(el('small', '', 'Aerials ' + (b.aerials / 10).toFixed(1))); if (!b.summer && !b.winter && !b.biathlon && !b.aerials) who.append(el('small', '', 'No finish yet'));
      li.append(el('span', 'pl', better + 1), who);
      KINDS.forEach(function (k, i) { var d = el('div', 'hang ' + (mine[i] ? 'has' : 'no')); d.append(el('b', mine[i] ? k : '', mine[i])); d.setAttribute('role', 'img'); d.setAttribute('aria-label', mine[i] + ' ' + k); li.append(d); });
      ol.append(li);
    });
  }
  function drawBoard() {
    document.querySelectorAll('#tabs button').forEach(function (b) { b.setAttribute('aria-selected', b.dataset.mode === tabMode); });
    var list = rows(tabMode), pod = $('podium'), ol = $('rows'); pod.textContent = ''; ol.textContent = '';
    var wins = tabMode === 'together'; ol.className = wins ? 'tally' : ''; pod.hidden = wins; $('bwhat').textContent = wins ? 'Medals from Race together, both seasons, with best times. Golds count first, then silvers, then bronzes. A race counts when at least two people start it.' : 'Best race for each player, out of 1,000 m.'; if (wins) return drawWins(ol);
    [1, 0, 2].forEach(function (i) {
      var r = list[i], pl = r ? place(list, i) : i + 1, d = el('div', 'step p' + pl + (r ? '' : ' empty') + (r && same(r.n, player) ? ' mine' : ''));
      d.append(el('div', 'pn', r ? r.n : ''), el('div', 'ps', r ? m(r.s) : ''), el('div', 'bl ' + (r ? ['gold', 'silver', 'bronze'][pl - 1] : ''), pl)); pod.append(d);
    });
    list.slice(3).forEach(function (r, i) { var li = el('li', same(r.n, player) ? 'mine' : ''); li.append(el('span', '', place(list, i + 3)), el('span', '', r.n), el('span', '', m(r.s))); ol.append(li); });
  }

  /* ---------- screens ---------- */
  function show(id) {
    screen = id; ['home', 'ask', 'told', 'result', 'gate'].forEach(function (s) { $(s).hidden = s !== id; });
    labShow(id === 'home' || id === 'result'); stage.classList.toggle('athome', id === 'home' || id === 'gate'); $('hud').hidden = id === 'home' || id === 'gate' || id === 'result'; layout();
  }
  function layout(now) { // the landscape takes whatever height the words leave
    if (!$('board').hidden && !window.__od.away) { scene.resize(); scene.setGround($('board').querySelector('.bview').offsetHeight - 13, true); scene.bare = true; return; } scene.bare = false;       // over the standings it is the picture at the head of the sheet, without the finish arch
    scene.resize(); var H = scene.H || 664, p = $('panel').offsetHeight, room = scene.world === 'winter' ? 46 : 40;
    scene.setGround(Math.max(Math.min(H * 0.30, 190), Math.min(H - p - room, H * 0.70)), now);
  }
  function setWorld(world) {
    var skies = Scene.SKIES[world], last = store.get('sky_' + world, -1), i = (last + 1 + Math.floor(Math.random() * (skies.length - 1))) % skies.length; store.set('sky_' + world, i);
    applyWorld(world, i);
  }
  function applyWorld(world, i) {
    scene.setWorld(world, i, 1 + Math.floor(Math.random() * 900)); stage.classList.toggle('light', scene.pal.ink === 'light');
    document.querySelector('meta[name=theme-color]').content = scene.pal.sky[0]; document.body.style.background = scene.pal.sky[0]; $('fade').style.background = scene.pal.near;
  }
  function fadeThrough(fn) { var f = $('fade'); f.classList.add('on'); setTimeout(function () { fn(); requestAnimationFrame(function () { requestAnimationFrame(function () { f.classList.remove('on'); }); }); }, 290); }
  function drawPlayer() { var on = !!player; $('who').hidden = on; $('hello').hidden = !on; $('heroname').textContent = player; if (!on) $('name').value = ''; $('nudge').hidden = true; $('who').classList.remove('missing'); layout(); }
  function takeName() { if (player) return true; var n = clean($('name').value); if (!n) { $('who').classList.add('missing'); $('nudge').hidden = false; $('name').focus(); layout(); return false; } player = n; store.set('name', n); return true; }
  function toast(text, long) { var t = $('toast'); t.textContent = text; t.className = (/:\/\//.test(text) ? 'copy ' : '') + (screen === 'home' || screen === 'gate' ? 'top' : ''); t.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(function () { t.hidden = true; }, long ? 8000 : 2600); }
  function callout(big, small) { var c = $('callout'); c.textContent = big; if (small) c.append(el('small', '', small)); c.classList.remove('go'); void c.offsetWidth; c.classList.add('go'); }

  /* ---------- the race ---------- */
  function start(mode) { window.__od.tab = null;
    if (start.busy) return; start.busy = true; $('name').blur(); window.scrollTo(0, 0);
    ready.then(function () {
      var qs = choose(mode); if (qs.length < 7) throw 0;
      fadeThrough(function () {
        race = { mode: mode, qs: qs, i: -1, dist: 0, right: 0, hits: [], splits: [], prev: bestOf(mode) };
        setWorld(mode === 'all' ? pick(['winter', 'summer']) : mode);
        var lead = rows(mode).filter(function (r) { return Array.isArray(r.g) && r.g.length === 7; })[0];
        race.ghost = lead ? { name: same(lead.n, player) ? 'Your best' : lead.n, g: lead.g.map(Number) } : null;
        drawCourse(0); nextQuestion(); layout(true); start.busy = false;
        if (!store.get('told', 0)) { store.set('told', 1); callout('', 'Right answers carry you forward'); }
        else if (race.ghost) callout('', (race.ghost.name === 'Your best' ? 'Your best: ' : 'To beat: ' + race.ghost.name + ', ') + m(lead.s));
      });
    }).catch(function () { start.busy = false; toast('The questions did not load. Check the connection and try again.'); setTimeout(function () { location.reload(); }, 2600); });
  }
  function bestOf(mode) { var pb = store.get('pb', {}), k = player.toLowerCase() + '|' + mode, on = rows(mode).filter(function (r) { return same(r.n, player); })[0]; return Math.max(pb[k] || 0, on ? on.s : 0); }
  function drawCourse(ms) {
    var c = $('course'), me = c.querySelector('.me'), done = c.querySelector('.done'), rv = c.querySelector('.rival'), from = drawCourse.d || 0, to = race.dist, t0 = performance.now(); if (!ms) from = to; drawCourse.d = to;
    var g = race.ghost, gf = g ? (race.hits.length > 1 && ms ? g.g[race.hits.length - 2] : 0) : 0, gt = g && race.hits.length ? g.g[race.hits.length - 1] : 0; rv.hidden = !g;
    (function tick(now) {
      var u = ms ? Math.min(1, Math.max(0, (now - t0) / ms)) : 1, e = u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2, d = from + (to - from) * e;
      me.style.left = done.style.width = d / 10 + '%'; $('metres').textContent = m(d); if (g) rv.style.left = (gf + (gt - gf) * e) / 10 + '%'; if (u < 1 && race && drawCourse.d === to) requestAnimationFrame(tick);
    })(t0);
  }
  function nextQuestion() {
    race.i++; if (race.i >= 7) return finish();
    var q = race.qs[race.i], box = $('choices'), opts = deal(q);
    $('qno').textContent = 'Question ' + (race.i + 1) + ' of 7'; $('q').textContent = q.q; $('q').className = q.q.length > 84 ? 'long' : ''; box.textContent = '';
    box.className = opts.every(function (o) { return o.t.length <= 13; }) ? 'two' : '';
    opts.forEach(function (o) { var b = el('button', 'choice', o.t); b.type = 'button'; b.onclick = function () { answer(o.ok, b); }; o.b = b; box.append(b); });
    race.opts = opts; race.open = true; race.used = -0.7; scene.pose('glide'); $('clock').className = ''; clock(0); show('ask'); $('q').focus({ preventScroll: true });
  }
  function clock(t) { $('clock').firstElementChild.style.transform = 'scaleX(' + Math.max(0, 1 - t / SECONDS) + ')'; if (SECONDS - t < 6) $('clock').className = 'late'; }
  function answer(ok, b) {
    if (!race || !race.open) return; race.open = false; var t = Math.max(0, race.used), q = race.qs[race.i], gain = 0, before = race.dist;
    race.opts.forEach(function (o) { o.b.classList.add(o.ok ? 'right' : o.b === b ? 'wrong' : 'dim'); o.b.disabled = true; });
    if (ok) { gain = STEP + QUICK * Math.min(1, Math.max(0, (SECONDS - t) / (SECONDS - GRACE))); race.right++; }
    race.dist += gain; race.hits.push(ok); race.splits.push(Math.round(race.dist));
    if (ok) scene.surge(before, gain, LINES); else scene.stumble();
    drawCourse(reduced ? 0 : 2700);
    var line = LINES.filter(function (l) { return before < l.at && race.dist >= l.at; }).pop(); $('told').classList.toggle('good', ok);
    $('verdict').textContent = ok ? 'Right.' + gap() : b ? 'Not this time. The answer is' : 'Out of time. The answer is';
    $('answer').textContent = q.a[0]; $('fact').textContent = q.fact || ''; $('fact').hidden = !q.fact; $('next').textContent = race.i === 6 ? 'To the finish' : 'Next question';
    if (ok) callout('+' + Math.round(gain) + '\u00a0m', line ? line.kind[0].toUpperCase() + line.kind.slice(1) + ' line passed' : '');
    var r = race; setTimeout(function () { if (race === r) { show('told'); $('next').focus({ preventScroll: true }); } }, ok ? 650 : 1050);
  }
  function gap() { if (!race.ghost) return ''; var d = Math.round(race.dist - race.ghost.g[race.i]), own = race.ghost.name === 'Your best' ? 'your best' : race.ghost.name; return d ? ' ' + m(Math.abs(d)) + (d > 0 ? ' ahead of ' : ' behind ') + own + '.' : ' Level with ' + own + '.'; }
  function finish() {
    var score = Math.round(race.dist), kind = medalFor(score), r = race, pb = store.get('pb', {}), key = player.toLowerCase() + '|' + race.mode, record = score > race.prev;
    race.done = true; scene.finish(kind === 'gold');
    if (record) { pb[key] = score; store.set('pb', pb); }
    var md = $('medal'); md.className = kind || 'none'; md.textContent = kind ? '' : race.right + '/7'; if (kind) md.append(leaf());
    $('total').textContent = m(score).slice(0, -2); $('total').append(el('small', '', '\u00a0m')); race.score = score;
    $('summary').textContent = (race.right === 7 ? 'A perfect race' : kind ? kind[0].toUpperCase() + kind.slice(1) + ' medal' : 'Finished') + ', ' + race.right + ' of 7 right';
    var pips = $('pips'); pips.textContent = ''; race.hits.forEach(function (h) { pips.append(el('i', h ? 'hit' : '')); });
    var lead = record && race.prev ? 'Personal best, up ' + m(score - race.prev) + '. ' : record && score ? 'Your first mark in this race. ' : race.prev ? 'Your best is ' + m(race.prev) + '. ' : '';
    var st = $('standing'); st.textContent = lead + 'Sending your result\u2026'; show('result');
    var q = store.get('unsent', []); q.push({ id: Date.now() + '-' + Math.random().toString(36).slice(2, 7), name: player, mode: race.mode, score: score, right: race.right, splits: race.splits, g: group || undefined }); store.set('unsent', q.slice(-40));
    var who = player; flush().then(function (ok) {
      if (race !== r || screen !== 'result') return; st.textContent = '';
      if (!ok) { st.textContent = lead + 'No connection just now: your result is saved here and will be sent next time.'; layout(); return; }
      var list = rows(r.mode), at = list.findIndex(function (x) { return same(x.n, who); }); st.append(lead); if (at < 0) { layout(); return; }
      var pl = place(list, at), level = list.filter(function (x, i) { return i !== at && x.s === list[at].s; }), next = list[pl - 2];
      if (list.length === 1) st.append(el('b', '', 'You set the pace for ' + inHere() + '.'));
      else st.append(el('b', '', (level.length ? 'Tied for ' : '') + nth(pl) + (pl === 1 ? '' : ' of ' + list.length) + ' in ' + inHere()), (level.length ? ' with ' + (level.length === 1 ? level[0].n : level.length + ' others') : '') + (next ? ', ' + m(next.s - list[at].s) + ' behind ' + next.n : '') + '.');
      layout();
    });
  }
  function home(clear) { fadeThrough(function () { race = null; if (clear) { player = ''; store.set('name', ''); } scene.reset(); drawPlayer(); drawLeads(); show('home'); layout(true); refresh(); }); }
  // The room screen: make one, invite people to it, or say that a link does not work.
  var GATE = {
    make: ['Play with your group', 'Make a private group and send them the link, or join the one you were invited to. Only its members see its races and standings.'],
    join: ['Join a group', 'Paste the link you were sent, or type the ten letters and numbers of the group code.'],
    new: ['Make a group', 'Give it a name. Everyone in the group sees it, and anyone in the group can change it later.'],
    name: ['Rename this group', 'Everyone in the group will see the new name.'],
    rooms: ['Your groups', 'Only you can see this list. To add a group, open the link you were sent or enter its code.'],
    lost: ['This group link does not work', 'Check the link with whoever sent it, or choose another group.'],
    made: ['Your group is ready', 'Send the link to the people you want in it. Nobody else can find the group.'],
    invite: ['Invite people', 'Anyone with this link joins this group, its races and its standings.']
  };
  var asked = '', before = 'make', fromHome = false;
  function drawRooms() {
    var box = $('gaterooms'); box.textContent = ''; known.forEach(function (r) {
      var here = r.g === group, b = el('button', 'mode'), t = el('span'), s = el('span', 'lead', here ? 'You are here' : ''); b.type = 'button'; t.append(el('strong', '', roomName(r.b) || 'Group ' + r.g.slice(0, 5).toUpperCase()), el('small', '', people(r.b))); b.append(t, s); if (here) b.setAttribute('aria-current', 'true'); b.onclick = function () { go(r.g, s); }; box.append(b);
    });
  }
  // Into another room: ask for its standings first, so that nothing changes without a connection, then start the page afresh there.
  function go(g, say_) { if (go.on) return; if (g === group && screen === 'gate' && $('gateh').textContent !== GATE.lost[0]) { toHome(); return; } go.on = true; if (say_) say_.textContent = 'Opening\u2026'; call({ g: g, see: true }).then(function (d) { if (d && d.error === 'room') { dropRoom(g); drawRooms(); toast('That group is closed.'); return; } if (!d || !d.ok) throw d; move(g, d.boards); }).catch(function () { if (say_) say_.textContent = ''; toast('No connection just now. Try again.'); }).then(function () { go.on = false; }); }
  function move(g, b) { store.set('room', null); store.set('boards', b); store.set('came', true); keepRoom(g, b); enterRoom(g); location.reload(); }
  function open_(kind) { var go_ = function () { fromHome = kind === 'invite'; gate(kind); }; if (group) go_(); else refresh().then(function () { if (group) go_(); else toast('No connection just now. Try again.'); }); }
  function toHome() { drawPlayer(); drawLeads(); show('home'); layout(true); }
  function gate(kind) {
    var w = GATE[kind], ready_ = kind === 'made' || kind === 'invite', form = kind === 'join' || kind === 'new' || kind === 'name', mine = kind === 'rooms', list = mine || kind === 'lost' && known.length > 0; if (!form && !ready_) before = kind; if (kind === 'lost' && window.__od.away && window.__od.leaveRoom) window.__od.leaveRoom(); race = null; boardUp(false);
    $('gateh').textContent = w[0]; $('gatep').textContent = w[1]; $('gatep').className = mine ? 'brief' : ''; if (list) drawRooms(); $('gaterooms').hidden = !list; $('gateask').hidden = $('gatename').hidden = !mine; $('gateask').textContent = roomName(boards) ? 'Invite people to ' + roomName(boards) : 'Invite people to this group'; $('gatetwo').hidden = ready_ || form; $('gatetwo').className = list ? 'pair' : ''; $('gatemake').className = list ? 'second' : 'primary'; $('gatejoin').hidden = !form; $('gateback').hidden = !form && !mine; asked = kind;
    var c = $('gatecode'), code = kind === 'join'; c.value = kind === 'name' ? roomName(boards) : ''; c.maxLength = code ? 300 : 14; c.setAttribute('autocapitalize', code ? 'characters' : 'words'); $('gatego').textContent = code ? 'Join' : kind === 'new' ? 'Make the group' : 'Save'; say(code ? 'Group link or code' : 'Group name'); $('gatenum').lastElementChild.textContent = (group.slice(0, 5) + ' ' + group.slice(5)).toUpperCase(); $('gateshare').hidden = !ready_; $('gatefriend').hidden = kind !== 'invite'; $('gateplay').textContent = kind === 'made' ? 'Start playing' : 'Back';
    show('gate'); layout(true);
  }
  function invite() { var n = roomName(boards); return 'Olympics Dash: a trivia race. This link opens our private group' + (n ? ', ' + n : '') + '.'; }
  function link() { return location.origin + location.pathname + (group ? '#' + group : ''); }
  function say(t) { $('gatesay').textContent = t; }        // beside the box, where nothing is covered
  function join() {
    var v = $('gatecode').value, at = v.lastIndexOf('#'), g = (at < 0 ? v : v.slice(at + 1)).replace(/[^a-z0-9]/gi, '').toLowerCase(), b = $('gatego'); if (b.disabled) return; if (g.length !== 10) { say('A group code has ten letters and numbers.'); return; }
    b.disabled = true; call({ g: g, see: true }).then(function (d) { if (d && d.error === 'room') { say('No group has that code. Try again.'); return; } if (!d || !d.ok) throw d; $('gatecode').blur(); move(g, d.boards); }).catch(function () { say('No connection just now. Try again.'); }).then(function () { b.disabled = false; });
  }
  function name() {        // a new room, or a new name for this one
    var b = $('gatego'), n = clean($('gatecode').value), made = asked === 'new', t = b.textContent; if (b.disabled) return; if (!n) { say('Type a name for the group.'); return; } b.disabled = true; b.textContent = made ? 'Making your group\u2026' : 'Saving\u2026';
    call(made ? { make: true, name: n } : { rename: n }).then(function (d) { if (!d || !d.ok) throw d; $('gatecode').blur(); if (made) store.set('room', null); gate(made ? 'made' : 'rooms'); }).catch(function (d) { b.textContent = t; say(d && d.error === 'no more rooms' ? 'No new groups just now. Try again in an hour.' : 'No connection just now. Try again.'); }).then(function () { b.disabled = false; });
  }
  // The phone's own share menu: text, email, whatever it offers. Where there is none, the link is copied.
  function send(text, url) { if (navigator.share) navigator.share({ title: 'Olympics Dash', text: text, url: url }).catch(function (e) { if (e && e.name !== 'AbortError') copy(text + ' ' + url, url); }); else copy(text + ' ' + url, url); }
  function share() {
    var url = link(), s = race && race.done ? 'I went ' + Math.round(race.score) + ' m in Olympics Dash (' + MODE[race.mode] + '). Can you beat me?' : 'Olympics Dash: seven questions, one race. Come and play.';
    send(s, url);
  }
  function copy(text, url) {
    var old = function () { var a = el('textarea'); a.value = text; a.style.cssText = 'position:fixed;top:0;opacity:0;font-size:16px'; document.body.append(a); a.select(); var ok = false; try { ok = document.execCommand('copy'); } catch (e) { ok = false; } a.remove(); toast(ok ? 'Link copied' : url, !ok); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(function () { toast('Link copied'); }, old); else old();
  }

  /* ---------- wiring ---------- */
  document.querySelectorAll('.mode').forEach(function (b) { b.onclick = function () { if (takeName()) start(b.dataset.mode); }; });
  $('who').onsubmit = function (e) { e.preventDefault(); if (takeName()) { $('name').blur(); drawPlayer(); } };
  $('name').addEventListener('blur', function () { setTimeout(function () { window.scrollTo(0, 0); }, 60); });
  $('name').addEventListener('input', function () { $('who').classList.remove('missing'); $('nudge').hidden = true; });
  $('change').onclick = function () { player = ''; store.set('name', ''); drawPlayer(); $('name').focus(); };
  $('next').onclick = function () { if (race && !race.open && screen === 'told') nextQuestion(); };
  $('again').onclick = function () { start(race.mode); };
  $('closeboard').onclick = function () { boardUp(false); };
  $('board').addEventListener('click', function (e) { if (e.target === $('board')) boardUp(false); });
  document.querySelectorAll('#tabs button').forEach(function (b) { b.onclick = function () { tabMode = b.dataset.mode; drawBoard(); note(true); }; });
  document.querySelectorAll('[data-open=board]').forEach(function (b) { b.onclick = function () { openBoard(b.dataset.tab); }; });
  document.querySelectorAll('[data-act]').forEach(function (b) { b.onclick = function () { ({ share: share, invite: function () { open_('invite'); }, rooms: function () { open_('rooms'); }, home: function () { home(false); }, newplayer: function () { home(true); } })[b.dataset.act](); }; });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') boardUp(false); if (screen === 'ask' && race && race.open && $('board').hidden && /^[1-4]$/.test(e.key)) race.opts[e.key - 1].b.click(); });
  [['gatemake', 'new'], ['gatewant', 'join'], ['gatename', 'name']].forEach(function (a) { $(a[0]).onclick = function () { gate(a[1]); $('gatecode').focus(); }; }); $('gateask').onclick = function () { fromHome = false; gate('invite'); }; $('gateback').onclick = function () { if (asked === 'rooms') toHome(); else gate(before); }; $('gatejoin').onsubmit = function (e) { e.preventDefault(); if (asked === 'join') join(); else name(); }; $('gatecode').addEventListener('blur', function () { setTimeout(function () { window.scrollTo(0, 0); }, 60); }); $('gateplay').onclick = function () { if (asked === 'invite' && !fromHome) gate('rooms'); else toHome(); }; $('gateother').onclick = function () { copy(link(), link()); };
  // Tap for the next level, hold to turn it off. A small tip beside the flask says so for a few seconds.
  function labTip(ms) { var t = $('labtip'); t.textContent = ''; t.append(el('b', '', lab ? 'Science: ' + SCIENCE[lab] : 'Science mode is off'), lab ? 'Tap to change level' : 'Tap the flask to turn it on', lab ? el('span', '', 'Hold to turn off') : ''); var h = $('title'), home = stage.classList.contains('athome');   // on the start screen it waits below the title, which is moving
    t.style.right = home ? '14px' : ''; t.style.top = home ? Math.max(104, h.offsetTop + h.offsetHeight - $('cat').offsetHeight + 29) + 'px' : ''; t.hidden = false; clearTimeout(labTip.t); labTip.t = setTimeout(function () { t.hidden = true; }, ms || 3200); }
  function labTo(v) { lab = v; store.set('lab', lab); labShow(); }
  function labSet(v) { labTo(v); labTip(); if (window.__od.onlab) window.__od.onlab(v); }
  (function (b) {
    var timer = 0, held = false, stop = function () { clearTimeout(timer); };
    b.onpointerdown = function (e) { held = false; stop(); if (lab && !e.button) timer = setTimeout(function () { held = true; labSet(0); }, 550); };
    b.onpointerup = b.onpointercancel = stop; b.onpointerleave = function (e) { stop(); if (e.pointerType === 'mouse') $('labtip').hidden = true; };
    b.onpointerenter = function (e) { if (e.pointerType === 'mouse') labTip(6000); };
    b.oncontextmenu = function (e) { e.preventDefault(); };
    b.onkeydown = function (e) { if (e.key === 'Escape' && lab) labSet(0); };
    b.onclick = function () { stop(); if (held) { held = false; return; } labSet(lab % 3 + 1); };
  })($('lab'));
  $('gatetext').onclick = function () { send(invite(), link()); }; $('gatefriend').onclick = function () { send('Olympics Dash: a trivia race to play together. Open this to make a private group of your own.', location.origin + location.pathname); };
  window.addEventListener('hashchange', function () { if (linked() && linked() !== group) location.reload(); });        // another room's link, opened in the same tab
  window.addEventListener('online', function () { refresh(); }); window.addEventListener('resize', function () { layout(); });
  if (window.ResizeObserver) new ResizeObserver(function () { layout(); }).observe($('panel'));
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { layout(); });

  var last = 0;
  function loop(now) { // the question clock stops while the page is hidden
    requestAnimationFrame(loop); var dt = Math.min(0.25, (now - last) / 1000 || 0); last = now;
    if (race && race.open && screen === 'ask') { race.used += dt; clock(Math.max(0, race.used)); if (race.used >= SECONDS) answer(false, null); }
    if (!window.__od.away) scene.frame(now);       // racing together covers the landscape
  }
  var force = /[?&]w=(winter|summer)&s=(\d)/.exec(location.search);                 // for looking at one landscape: ?w=winter&s=2
  if (force) { applyWorld(force[1], +force[2]); setWorld = function (w) { applyWorld(w, +force[2]); }; } else setWorld(pick(['winter', 'summer']));
  window.__od.kit = { board: BOARD, ready: ready, bank: cur, counts: function () { return [bank.length, sci.length >= ENOUGH ? sci.length : 0]; }, fetch: fetchAll, seen: function () { return store.get(seenKey(), []); }, lab: labShow, labTo: labTo, level: function () { return cur() === sci ? lab : 0; }, tune: tune, rank: rank, store: store, shuffle: shuffle, look: look, stale: stale, remember: remember, deal: deal, el: el, leaf: leaf, nth: nth, toast: toast, fade: fadeThrough, takeName: takeName, drawPlayer: drawPlayer, player: function () { return player; }, group: function () { return group; }, lost: function () { gate('lost'); }, reduced: reduced };   // for together.js
  drawPlayer(); drawLeads(); if (group || old) show('home'); else gate('make'); layout(true); requestAnimationFrame(loop); drawRoom(); var came = store.get('came', false); store.set('came', false);
  refresh().then(function () { if (moved && screen !== 'gate') toast('You are now in ' + (roomName(boards) || 'this group') + '. Tap its name below to switch groups.', true); }); if (came && !moved) toast('You are now in ' + (roomName(boards) || 'the group'));
})();
