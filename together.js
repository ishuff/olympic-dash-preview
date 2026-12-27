/* Olympics Dash, racing together: one waiting room, one start, everybody on the same water. A right answer is one push; then you glide.
   A phone sends only the times of its answers; each phone works out every boat from them (pace.js) and draws it from above (above.js). */
(function () {
  'use strict';
  /* A light tailwind for whoever is behind. Two helps: the further behind the leader you are, in metres, the easier your next question; and the
     further you are behind the record line, the stronger your pushes (tow in pace.js). Set this one word to false and both are off. */
  var CATCH_UP = true;
  if (!CATCH_UP) Pace.F.tow = 0;
  var TAILWIND = { summer: [50, 130], winter: [75, 195], biathlon: [75, 195] };      // metres behind the leader: one level easier past the first, two past the second

  var RULES = 'r3';                                              // the way this version moves: every phone in a race must have the same. Change it when pace.js changes
  var LIMIT = 13 * 60000, AWAY = 60000, GLIDE = 9, HOLD = { right: 800, wrong: 2300 };
  var KIT = window.__od.kit, $ = function (id) { return document.getElementById(id); }, el = KIT.el, store = KIT.store, nth = KIT.nth, local = /^(localhost|127\.0\.0\.1)$/.test(location.hostname), arg = function (k) { return local ? new URLSearchParams(location.search).get(k) : null; };
  var ROOM = arg('room') || KIT.board;                          // the waiting room lives at the same address as the standings
  var K = +arg('speed') || 1, T0 = +arg('t0') || Date.now();    // for tests on this machine only: a clock that runs K times faster
  var clock = function () { return T0 + (Date.now() - T0) * K; }, after = function (ms, fn) { return setTimeout(fn, ms / K); };
  var WORDS = { summer: { rec: 'Olympic best', off: 'off the Olympic best', slip: 'Caught a crab' }, winter: { rec: 'Gold-medal pace', off: 'off gold-medal pace', slip: 'Stumbled' } }, SLOW = 'Half your speed gone';

  WORDS.biathlon = WORDS.shoot = WORDS.aerials = WORDS.winter; var TAG = RULES + 't21', air = null, duel = function () { return !!race && race.world === 'shoot'; }, look = function (w) { return w === 'biathlon' || w === 'shoot' || w === 'aerials' ? 'winter' : w; };        // biathlon is raced on the winter course

  var root = $('tg'), view = null, range = null, me = store.get('id', ''), mode = 'off', world = 'summer', sky = 0, room = [], race = null, off = null, rtt = 1e9, lost = 0, queue = [], busy = false, timer = 0, overAt = 0, calm = 0, cam = 0, last = 0, drawn = 0, ask = null, bank = [], lock = null, crew = [], same = false, wish = {}, LEVEL = ['', 'Easy', 'Medium', 'Hard'];
  if (!/^[a-z0-9]{8,16}$/.test(me) || me.indexOf(TAG)) { me = TAG + (Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2)).slice(0, 9); while (me.length < 12) me += '7'; store.set('id', me); }
  var now = function () { return clock() + (race && race.off !== undefined ? race.off : off || 0); };          // the room's own time
  var T = function () { return race ? now() - race.startAt : 0; };
  var time = function (ms) { var t = Math.floor(ms / 100); return Math.floor(t / 600) + ':' + ('0' + Math.floor(t / 10) % 60).slice(-2) + '.' + t % 10; };
  var metres = function (d) { return Math.floor(d).toLocaleString('en-CA') + '\u00a0m'; };
  function keep() { store.set('room', mode === 'off' ? null : mode === 'air' ? { air: clock() } : race ? { race: { id: race.id, world: race.world, startAt: race.startAt, off: race.off, lanes: race.lanes, ev: race.ev, sh: race.sh, dial: race.dial, done: race.done, same: race.same, pool: race.pool, used: race.used, q: ask ? ask.q.id : null, cut: race.cut } } : { lobby: clock() }); }

  /* ---------- talking to the room: one request at a time ---------- */
  function post(body) {
    var ctl = window.AbortController ? new AbortController() : null, t = setTimeout(function () { if (ctl) ctl.abort(); }, 12000), t1 = clock(); if (KIT.group()) body = Object.assign({}, body, { g: KIT.group() }); var opt = { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body) }; if (ctl) opt.signal = ctl.signal;
    return fetch(ROOM, opt).then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (d) {
      clearTimeout(t); if (!d || (d.ok && !d.phase)) throw 0; var t2 = clock();
      if (d.now && t2 - t1 < rtt) { rtt = t2 - t1; off = d.now - (t1 + t2) / 2; if (race && T() < 0) { race.off = off; keep(); } }   // the quickest reply tells the time best
      return d;
    }).catch(function (e) { clearTimeout(t); throw e; });
  }
  function act(body) { queue.push(body); pull(); }
  function want() {
    if (queue.length) return queue.shift();
    if (mode === 'lobby') return { room: 'row', id: me, race: 0, ev: [], done: 0 };
    if (mode === 'joining' || mode === 'full') return { room: 'join', id: me, name: KIT.player(), world: world, lv: KIT.level(), q: KIT.counts() };
    if (mode === 'wait') return { room: 'look' };
    if ((mode === 'race' || mode === 'done') && !race.cut) return { room: 'row', id: me, race: race.id, ev: race.ev, sh: race.sh, done: race.done };
    return null;
  }
  function pull() {
    if (busy) return; clearTimeout(timer); var body = want(); if (!body) return; if (body.room === 'level') { body.lv = wish[body.of]; body.v = (man(body.of) || {}).v || 0; } busy = true; var was = mode;
    post(body).then(function (d) { lost = 0; if (mode !== 'off') take(d, body); }, function () { lost++; if (/^(start|world|same|level)$/.test(body.room)) queue.unshift(body); if (mode !== 'off') paint(); })
      .then(function () { busy = false; if (mode === 'off' && !queue.length) return; timer = after(queue.length && !lost ? 0 : lost ? 2500 : mode !== was ? 200 : mode === 'race' && T() < 0 || mode === 'lobby' && levels().length ? 1100 : mode === 'race' || mode === 'done' || mode === 'wait' ? 3000 : mode === 'full' ? 4000 : 2000, pull); });
  }
  function take(d, body) {
    if (mode === 'air') return;
    if (!d.ok) {
      if (d.error === 'room') { close(); KIT.lost(); return; }
      if (d.error === 'full') { mode = 'full'; paint(); } else if (d.error === 'name') { close(); KIT.toast('That name did not work. Try another.'); }
      else if (/^(start|world|same|level)$/.test(body.room)) after(700, function () { if (mode === 'lobby' || body.room === 'level' && mode === 'race' && T() < 0) act(body); }); return;
    }
    if (d.players.some(function (p) { return p.id === me; }) && !(body.room === 'row' && body.race && !race)) crewed(d, body);
    if (mode === 'race' || mode === 'done') { if (d.phase === 'race' && d.id === race.id && !d.out) news(d); else if (!race.cut) { race.cut = true; keep(); } paint(); return; }
    if (body.room === 'row' && body.race) return;                                             // a late reply about the race just left
    if (d.phase === 'race' && !d.wait && !d.out && d.players.some(function (p) { return p.id === me; })) { begin(d); return; }
    world = d.world; same = !!d.same; sky = (d.phase === 'race' ? d.id : d.id + 1) % 3;                        // the same sky on every phone, from the waiting room to the finish
    if (d.wait) { mode = 'wait'; overAt = 0; }
    if (mode === 'wait') {                                                                    // give the finishers a moment with their podium, then go in
      room = d.players; var over = d.phase === 'lobby' || d.players.every(function (p) { return p.done || d.now - p.seen > AWAY; }) || d.now > d.startAt + (d.world === 'aerials' ? 20 * 60000 : LIMIT);
      if (!over) overAt = 0; else if (!overAt) overAt = clock(); if (over && (d.phase === 'lobby' || clock() - overAt > 6000)) mode = 'joining'; paint(); return;
    }
    if (d.out) { mode = 'joining'; return; }
    mode = 'lobby'; room = d.players; keep(); paint();
  }

  /* ---------- levels in science: a tag above each head, for anyone to tap until the gun. The room settles close taps (Room.js) ---------- */
  function man(id) { return crew.filter(function (p) { return p.id === id; })[0]; }
  function lvOf(id) { var p = man(id); return wish[id] !== undefined ? wish[id] : p && p.lv || 0; }
  function levels() { return crew.filter(function (p) { return lvOf(p.id); }); }
  function wanted(id, lv) { wish[id] = lv; clearTimeout(wanted.t); wanted.t = setTimeout(function () { Object.keys(wish).forEach(function (k) { if (!queue.some(function (b) { return b.of === k; })) queue.push({ room: 'level', id: me, of: k }); }); pull(); }, 280); }       // a quick run of taps is sent once, as where it ended
  function crewed(d, body) {
    var before = crew, mine; if (body.room === 'level' && wish[body.of] === body.lv) delete wish[body.of]; crew = d.players;
    crew.forEach(function (p) { var o = before.filter(function (q) { return q.id === p.id; })[0]; if (o && p.lv && o.lv !== p.lv && p.by !== me && wish[p.id] === undefined) { tags.fresh = p.id; if (p.id === me && man(p.by)) tip(man(p.by).n + ' set you to ' + LEVEL[p.lv].toLowerCase()); } });
    if (d.kept && d.kept !== me && man(d.kept)) { var k = man(d.kept), by = man(k.by); tip(k.lv ? (by ? by.n : k.n) + (k.by === k.id ? ' chose ' : ' set ' + (k.id === me ? 'you' : k.n) + ' to ') + LEVEL[k.lv].toLowerCase() : k.n + ' left science mode'); }
    mine = man(me); if (mine && mine.lv !== undefined && wish[me] === undefined && mine.lv !== KIT.level()) { if (mine.v) KIT.labTo(mine.lv); else if (mode !== 'race' || T() < 0) wanted(me, KIT.level()); }       // the flask and the tag are one thing
  }
  var KEY = 'key';       // under the boats: what the signs above them mean
  function tip(t) { tip.say = t; tip.till = performance.now() + 3200; }
  function tags(st) {
    var box = $('tgtags'), line = $('tgtip'), on = st && world !== 'shoot' && (mode === 'lobby' || mode === 'race' && T() < 0) ? st.boats.filter(function (b) { return lvOf(b.id); }) : [], key = on.map(function (b) { return b.id; }).join(); box.hidden = !on.length;
    if (tags.key !== key) { tags.key = key; box.textContent = ''; on.forEach(function (b) { var e = el('button'); e.type = 'button'; e.append(el('span')); e.onclick = function () { wanted(b.id, lvOf(b.id) % 3 + 1); if (b.id === me) KIT.labTo(wish[me]); }; box.append(e); }); }
    var bow = view.cy - view.S / 2, slim = view.lw < 92, foot = Math.round(view.cy + view.S / 2 + 40);
    on.forEach(function (b, i) {
      var e = box.children[i], lv = lvOf(b.id), y = Math.round(Math.max(size.y0 + 1, bow - 43)), pos = [Math.round(view.x0 + view.lw * b.lane), y, Math.round(view.lw), foot - y].join();
      if (e.dataset.pos !== pos) { e.dataset.pos = pos; var p = pos.split(','); e.style.transform = 'translate(' + p[0] + 'px,' + p[1] + 'px)'; e.style.width = p[2] + 'px'; e.style.height = p[3] + 'px'; e.className = slim ? 'slim' : ''; }
      if (e.dataset.lv !== String(lv)) { e.dataset.lv = lv; e.firstChild.textContent = ''; e.firstChild.append(sign(lv), LEVEL[lv]); e.setAttribute('aria-label', (b.id === me ? 'Your level' : b.name) + ': ' + LEVEL[lv].toLowerCase() + '. Tap to change'); }
      if (tags.fresh === b.id) { tags.fresh = null; e.classList.remove('new'); void e.offsetWidth; e.classList.add('new'); }
    });
    var words = !on.length ? '' : performance.now() < (tip.till || 0) ? tip.say : KEY, top = foot + 4; line.hidden = !words || top + 20 > size.y1; if (line.dataset.say !== words) { line.dataset.say = words; line.textContent = words === KEY ? 'Tap to change' : words; if (words === KEY) [1, 2, 3].forEach(function (n) { var k = el('span'); k.append(sign(n), LEVEL[n]); line.append(k); }); } if (line.dataset.y !== String(top)) { line.dataset.y = top; line.style.top = top + 'px'; }
  }
  window.__od.onlab = function (v) { if (mode === 'lobby' && man(me)) wanted(me, v); };

  /* ---------- in and out ---------- */
  function open() { root.hidden = false; window.__od.away = true; if (!view) view = new Above($('above'), { reduced: KIT.reduced }); last = performance.now(); awake(); if (!open.on) { open.on = true; requestAnimationFrame(loop); } }
  function enter() { if (!KIT.takeName()) return; KIT.fetch(); $('name').blur(); KIT.fade(function () { KIT.drawPlayer(); race = null; ask = null; room = []; mode = 'joining'; lost = 0; open(); paint(); pull(); }); }
  function close() { land(); mode = 'off'; race = null; ask = null; queue = []; crew = []; wish = {}; $('tgtags').hidden = $('tgtip').hidden = true; keep(); root.hidden = true; KIT.lab(true); $('tgquit').hidden = true; window.__od.away = false; if (lock) { try { lock.release(); } catch (e) { /* already gone */ } lock = null; } }
  function leave() { var cut = race && race.cut; KIT.fade(function () { close(); if (!cut) act({ room: 'leave', id: me }); }); }
  function again() { KIT.fade(function () { open(); race = null; ask = null; room = []; crew = []; wish = {}; mode = 'joining'; view.clear(); keep(); paint(); pull(); }); }
  function awake() { if (navigator.wakeLock && navigator.wakeLock.request && document.visibilityState === 'visible') navigator.wakeLock.request('screen').then(function (l) { lock = l; }, function () { /* the phone said no */ }); }

  /* ---------- Aerials: another kind of event, all in its own files (aerials*.js). It keeps its own time and makes its own calls until it is over ---------- */
  function fly(d) {
    race = null; ask = null; mode = 'air'; keep(); paint(); var end = function () { land(); again(); }, n = d.pool ? d.pool[KIT.level() ? 1 : 0] : 0, all = KIT.bank();
    air = { room: new AerialRoom({ url: ROOM, group: KIT.group(), me: me, id: d.id, startAt: d.startAt, people: d.from, hidden: function () { return document.visibilityState === 'hidden'; }, out: end, ready: function (w) {
      air.event = Aerials.open({ root: root, kit: KIT, bank: n ? all.slice(0, n) : all, season: 'W', ev: w.ev, me: me, now: function () { return w.now(); }, send: function (k, r, v) { w.send(k, r, v); }, done: end, next: 'Back to the waiting room', leave: function () { $('tgquit').hidden = false; } }); } }) };
  }
  function land() { if (!air) return; air.room.close(); if (air.event) air.event.close(); air = null; }

  /* ---------- the race ---------- */
  function begin(d) {
    if (d.world === 'aerials') return fly(d);
    race = { id: d.id, world: d.world, startAt: d.startAt, same: !!d.same, pool: d.pool || null, off: off, lanes: d.players.map(function (p) { return { id: p.id, n: p.n }; }), ev: [], sh: [], done: 0, used: [], cut: false }; setup(); question.first = false; mode = 'race'; news(d); keep(); paint();
  }
  function setup() { window.__od.tab = 'together';
    if (!race.sh) race.sh = []; if (range) range.on = false; world = race.world; sky = race.id % 3; race.metres = Pace.WORLDS[world].metres; race.V = race.metres / Pace.WORLDS[world].limit;
    race.boats = race.lanes.map(function (l, i) { return fresh({ id: l.id, name: l.n, lane: i, own: l.id === me, ev: l.id === me ? race.ev : [], sh: l.id === me ? race.sh : [], shown: 0, err: 0, left: false, away: false }); });
    race.me = race.boats.filter(function (b) { return b.own; })[0]; view.clear(); cam = 0;
  }
  function fresh(b) { b.plan = Pace.plan(race.world, b.ev, b.sh); b.F = Pace.finish(b.plan); return b; }
  function pos(b, t) { if (t < b.F) return Pace.at(b.plan, t); var v = Pace.speed(b.plan, b.F); return race.metres + GLIDE * (1 - Math.exp(-(t - b.F) * v / GLIDE)); }        // past the line, let it run
  function news(d) {
    var t = T(); race.boats.forEach(function (b) {
      var p = d.players.filter(function (q) { return q.id === b.id; })[0]; if (!p) { if (!b.own) b.left = true; return; } b.left = false; b.away = !b.own && !p.done && d.now - p.seen > AWAY && t > 0; if (p.done) b.in = true;
      var ev = Array.isArray(p.ev) ? p.ev.map(Number).filter(isFinite) : []; var sh = Array.isArray(p.sh) ? p.sh.map(Number).filter(isFinite) : []; if (b.own ? ev.length <= race.ev.length && sh.length <= race.sh.length : ev.join() === b.ev.join() && sh.join() === b.sh.join()) return;
      if (b.own && (ev.length < race.ev.length || sh.length < race.sh.length)) return; var had = b.plan.seg.length - 1; b.ev = ev; b.sh = sh; if (b.own) { race.ev = ev; race.sh = sh; } fresh(b); b.heard = t; b.big = b.plan.seg.slice(had + 1).some(function (g) { return g.push === 2; }); b.err = b.own ? 0 : b.shown - pos(b, t);        // a late word eases the boat to its true place
    });
  }
  function score(b, t) { return duel() ? t >= b.F ? time(b.F) : Pace.at(b.plan, t) + ' of 20' : null; }
  function closed(t) { return duel() ? t >= Math.min.apply(null, race.boats.map(function (b) { return b.F; })) + 900 : t >= race.me.F; }        // the shoot-out ends for everyone when one of them has twenty
  function finished(b, t) { return !!(duel() || b.in || (b.own ? race.done : t > b.F + 9000)); }
  function order(t) { // everyone still in the race, first to last
    return race.boats.filter(function (b) { return b.own || (!b.left && !b.away); }).sort(function (a, b) { var x = t >= a.F, y = t >= b.F; return x && y ? a.F - b.F : x ? -1 : y ? 1 : b.shown - a.shown || a.sh.length - b.sh.length; });
  }
  function behind() { var top = 0; race.boats.forEach(function (b) { if (!b.own && !b.left && !b.away) top = Math.max(top, Math.min(race.metres, b.shown)); }); return Math.max(0, top - race.me.shown); }

  function nextLevel(i, run, gap, w) { return Pace.level(i, run, gap, CATCH_UP ? TAILWIND[w || world] : null); }
  /* The same questions for everyone: no dice and nothing about this phone or how its race is going, only the race, the place in the list and the level. So
     everybody on one level meets the same questions in the same order (the answers still sit in different places). A quarter of the questions is favoured
     in turn, so that one race does not repeat the one before. Phones may hold different versions of the collection, so a race keeps to the part they
     all had when it started (race.pool, from Room.js). That works because questions are only ever added at the end; publish.py checks it. */
  function common() { var all = KIT.bank(), n = race.pool ? race.pool[KIT.level() ? 1 : 0] : 0; return n ? all.slice(0, n) : all; }
  function hash(s) { var h = 2166136261, i; for (i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); h = Math.imul(h ^ h >>> 15, 2246822507); h = Math.imul(h ^ h >>> 13, 3266489909); return ((h ^ h >>> 16) >>> 0) / 4294967296; }
  function pickSame() {
    bank = common(); var i = race.used.length, seed = race.id + '|' + race.startAt + '|', lv = Pace.level(i, 0, 0, null), want = KIT.tune(lv, hash(seed + i)), se = look(race.world) === 'winter' ? 'W' : 'S', by = {}, topics = {}, answers = {}, best = null, bc = Infinity;
    bank.forEach(function (q) { by[q.id] = q; }); race.used.slice(-14).forEach(function (id) { if (by[id]) { topics[by[id].topic] = 1; answers[by[id].a[0]] = 1; } });
    bank.forEach(function (q) { if (race.used.indexOf(q.id) >= 0) return; var c = Math.abs(KIT.rank(q) - want) * 60 + (q.season !== se ? 1500 : 0) + (topics[q.topic] ? 90 : 0) + (answers[q.a[0]] ? 70 : 0) + (Math.floor(hash('quarter' + q.id) * 4) === race.id % 4 ? 0 : 50) + hash(seed + q.id); if (c < bc) { bc = c; best = q; } });
    if (!best) { race.used = []; return pickSame(); }
    KIT.remember([best.id]); race.used.push(best.id); return { q: best, wind: false, hard: false, lv: lv, gap: 0 };
  }
  function pick() {
    if (race.same) return pickSame(); bank = KIT.bank(); var gap = behind(), i = race.used.length, run = race.me.plan.seg[race.me.plan.seg.length - 1].run, lv = nextLevel(i, run, gap), se = look(race.world) === 'winter' ? 'W' : 'S', old = KIT.stale(KIT.seen()), topics = {}, answers = {}, by = {}, want = KIT.tune(lv), best = null, bc = Infinity;
    bank.forEach(function (q) { by[q.id] = q; }); race.used.slice(-14).forEach(function (id) { if (by[id]) { topics[by[id].topic] = 1; answers[by[id].a[0]] = 1; } });
    KIT.shuffle(bank.slice()).forEach(function (q) { if (race.used.indexOf(q.id) >= 0) return; var c = Math.abs(KIT.rank(q) - want) * 60 + (q.season !== se ? 1500 : 0) + (topics[q.topic] ? 90 : 0) + (answers[q.a[0]] ? 70 : 0) + (old[q.id] || 0); if (c < bc) { bc = c; best = q; } });
    if (!best) { race.used = []; return pick(); }                                             // every question asked: begin again
    KIT.remember([best.id]); race.used.push(best.id);
    return { q: best, wind: lv < Pace.level(i, run, 0, null), hard: run >= Pace.RUN && best.level === 3, lv: lv, gap: gap };
  }
  function question(back) {
    if (mode !== 'race' || race.done || !bank.length || duel()) return; ask = back || pick(); var q = ask.q, box = $('tgchoices'), opts = KIT.deal(q);
    $('tgq').textContent = q.q; $('tgq').className = q.q.length > 84 ? 'long' : ''; $('tgwind').hidden = !ask.wind; $('tghard').hidden = !ask.hard || ask.wind; box.textContent = ''; box.className = opts.every(function (o) { return o.t.length <= 13; }) ? 'two' : '';
    opts.forEach(function (o) { var b = el('button', 'choice', o.t); b.type = 'button'; b.onclick = function () { answer(o.ok, b); }; o.b = b; box.append(b); }); ask.opts = opts; ask.open = true; keep(); paint(); $('tgq').focus({ preventScroll: true });
  }
  function answer(ok, b) {
    var t = Math.round(T()); if (!ask || !ask.open || t < 0 || t >= race.me.F || Pace.spot(race.me.plan, t).stand) return; ask.open = false; if (race.ev.length) t = Math.max(t, Math.abs(race.ev[race.ev.length - 1]) + 500); t = Math.max(500, t);
    ask.opts.forEach(function (o) { o.b.classList.add(o.ok ? 'right' : o.b === b ? 'wrong' : 'dim'); o.b.disabled = true; }); race.ev = race.ev.concat(ok ? t : -t); race.me.ev = race.ev; fresh(race.me); ask = null; keep(); pull();
    var g = race.me.plan.seg[race.me.plan.seg.length - 1]; if (g.push === 2) say('Surge', g.run === 3 ? 'Three in a row' : g.run + ' in a row'); else if (!ok) say(WORDS[race.world].slip, SLOW); var r = race; after(ok ? HOLD.right : HOLD.wrong, function () { if (race === r && mode === 'race') question(); });
  }
  /* ---------- the shooting range ---------- */
  function shoot(at, t) {
    var P = Scene.SKIES.winter[sky], s = race.me.plan.stops[at.stop]; if (!range) range = new Range2($('rgview'), { reduced: KIT.reduced, now: T, fire: fired, sound: function (k) { if (window.__music && window.__music.play) window.__music.play(k); } });
    if (range.on && range.stop === at.stop) return; if (!race.dial || race.dial.stop !== at.stop) race.dial = { stop: at.stop, wind: 0, far: 50, step: 0 };
    range.start({ stop: at.stop, P: P, seed: Math.floor(race.startAt / 1000), at: s.t * 1000, fit: duel() ? 0.8 : Pace.speed(race.me.plan, s.t * 1000 - 5) * 1000 / race.me.plan.V, shots: s.shots, dial: race.dial }); keep(); paint(); size();
  }
  function fired(code) {
    race.sh = race.sh.concat(code); race.me.sh = race.sh; fresh(race.me); keep(); pull(); }
  function away(s) { say(s.miss ? s.miss + (s.miss > 1 ? ' penalty loops' : ' penalty loop') : s.near > 0.6 ? 'Flying start' : 'All five', s.miss ? 'A long streak wins it back' : s.near >= 0.4 ? 'Close shots, fast exit' : 'No penalty loops'); }
  function dials() {
    var d = range.dial, txt = d.wind ? (d.wind < 0 ? '\u2190 ' : '') + Math.abs(d.wind) + (d.wind > 0 ? ' \u2192' : '') : 'None', put = function (id, v) { var e = $(id); if (e.textContent !== v) e.textContent = v; }, ph = range.phase, n = range.shots.length, five = $('rgfive');
    put('rgwind', txt); put('rgfar', d.far + '\u00a0m'); $('rgwk').style.transform = 'rotate(' + d.wind * 30 + 'deg)'; $('rgfk').style.transform = 'rotate(' + (d.far - 50) * 4 + 'deg)'; put('rgsay', range.words); put('rgheart', String(Math.round(84 + 96 * range.heart()))); put('rgstop', range.stop % 2 ? 'Standing' : 'Lying down');
    put('rgfire', ph === 'wind' ? 'Set the wind' : ph === 'far' ? 'Set the distance' : ph === 'aim' ? 'Fire' : ph === 'shot' ? 'Reloading' : duel() ? 'Next five' : 'Skis on'); $('rgfire').className = 'primary ' + ph; $('rgw').hidden = d.step !== 0; $('rgd').hidden = d.step !== 1; $('rgaim').hidden = d.step < 2;
    var br = $('rgbreath'); put('rgbt', range.breath === 'held' ? 'Holding' : range.breath === 'spent' ? 'Breathing' : 'Hold breath'); br.className = range.breath; $('rgair').style.transform = 'scaleX(' + range.air.toFixed(3) + ')'; var key = range.shots.map(function (s) { return s.hit ? 1 : 0; }).join(''); if (five.dataset.k !== key) { five.dataset.k = key; five.textContent = ''; for (var i = 0; i < 5; i++) five.append(el('i', range.shots[i] ? range.shots[i].hit ? 'hit' : 'miss' : '')); five.setAttribute('aria-label', key.replace(/0/g, '').length + ' hit of ' + key.length); }
  }
  function finish() {
    var top = order(T())[0]; race.done = isFinite(race.me.F) ? race.me.F : Math.max(1, Math.round(T())); race.me.in = true; ask = null; mode = 'done'; calm = performance.now() + 1000; keep(); queue.push({ room: 'row', id: me, race: race.id, ev: race.ev, sh: race.sh, done: race.done }); pull(); paint(); if (duel()) say(top.own ? 'All twenty' : top.name + ' wins', score(race.me, T())); else say(race.boats.length > 1 ? nth(order(T()).indexOf(race.me) + 1) : 'Finished', time(race.done));
  }
  function timeUp() { ask = null; mode = 'done'; calm = performance.now() + 1000; race.out = true; keep(); paint(); }

  /* ---------- words on the screen ---------- */
  function say(big, small) { if (view) view.hush = view.t + 1.8; var c = $('tgcall'); c.textContent = big; if (small) c.append(el('small', '', small)); c.classList.remove('go'); void c.offsetWidth; c.classList.add('go'); }
  function dot(lane, own) { var i = el('i', 'dot'); i.style.background = world === 'aerials' && !race ? Aerials.COLOURS[lane] : Above.vest(world, sky, lane, own); return i; }
  function sign(lv) { return el('i', 'lv lv' + lv); }       // the signs of a Canadian ski hill: green circle, blue square, black diamond
  function dress() { var s = Above.skin(look(world), sky); root.className = s.ink; root.style.setProperty('--panel', s.panel); root.style.setProperty('--veil', s.veil); }
  function paint() {
    if (mode === 'off') return; KIT.lab(mode === 'lobby'); if (mode === 'air') { $('tglobby').hidden = $('tgwait').hidden = true; return; } dress(); var lobby = mode === 'lobby' || mode === 'joining' && !race, t = T();
    $('tglobby').hidden = !lobby; $('tgwait').hidden = mode !== 'wait' && mode !== 'full'; var gun = mode === 'race' && !!range && range.on; $('tgrange').hidden = !gun; $('tgask').hidden = mode !== 'race' || gun; $('tgdone').hidden = mode !== 'done'; $('tghud').hidden = mode !== 'race' && mode !== 'done'; $('tghead').hidden = !$('tghud').hidden;
    var n = $('tgnote'); n.hidden = lost < 2; if (lost > 1) n.textContent = race ? 'No connection. Keep going: the others are shown as last heard.' : 'No connection to the waiting room. Trying again.';
    if (lobby) {
      var late = room.filter(function (p) { return p.id.indexOf(TAG); }).map(function (p) { return p.n; }), in_ = room.some(function (p) { return p.id === me; }), list = $('tgwho'); $('tgcount').textContent = !in_ ? 'Finding the waiting room\u2026' : room.length === 1 ? 'You are the first one here' : room.length + ' of 8 at the start'; list.textContent = '';
      room.forEach(function (p, i) { var c = el('li', p.id === me ? 'mine' : ''); c.append(el('span', 'no', i + 1), dot(i, p.id === me), el('span', 'nm', p.n)); if (lvOf(p.id)) { var s = sign(lvOf(p.id)); s.setAttribute('role', 'img'); s.setAttribute('aria-label', LEVEL[lvOf(p.id)]); c.append(s); } list.append(c); }); if (in_ && room.length === 1) list.append(el('li', 'open', 'Waiting for the others\u2026'));
      root.querySelectorAll('[data-world]').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.world === world); b.disabled = !in_ || b.dataset.world === 'aerials' && !!late.length || b.dataset.world === 'shoot' && room.some(function (p) { return p.id.indexOf(RULES + 't2'); }); }); var old = room.filter(function (p) { return p.id.indexOf(RULES); }).map(function (p) { return p.n; }); if (old.length && lost < 2) { n.hidden = false; n.textContent = old.join(' and ') + (old.length > 1 ? ' need' : ' needs') + ' to refresh the page to get the new race.'; } else if (late.length && lost < 2) { n.hidden = false; n.textContent = 'For aerials, ' + late.join(' and ') + (late.length > 1 ? ' need' : ' needs') + ' to refresh the page.'; }
      var sm = $('tgsame'), plain = room.filter(function (p) { return p.lv === undefined; }).map(function (p) { return p.n; }), mixed = room.some(function (p) { return lvOf(p.id) !== lvOf(me); }); sm.hidden = world === 'shoot' || world === 'aerials'; sm.disabled = !in_ || !!plain.length; sm.setAttribute('aria-checked', same); sm.firstChild.textContent = plain.length && in_ ? 'Same questions: ' + plain.join(' and ') + (plain.length > 1 ? ' need' : ' needs') + ' to refresh' : same && mixed ? 'Same questions at each level' : 'Same questions for everyone';
      $('tgstart').disabled = !in_ || old.length > 0; $('tgstart').textContent = room.length > 1 ? world === 'aerials' ? 'Start the event' : 'Start the race' : 'Start alone, for practice';
    } else $('tgcount').textContent = '';
    if (mode === 'wait') { var left = room.filter(function (p) { return !p.done; }).length; $('tgwaith').textContent = world === 'aerials' ? 'Aerials is under way' : 'A race is under way'; $('tgwaitp').textContent = (room.length ? room.map(function (p) { return p.n; }).join(', ').replace(/, ([^,]*)$/, ' and $1') + (room.length > 1 ? ' are' : ' is') + ' out on the ' + (world === 'summer' ? 'water' : world === 'shoot' ? 'range' : world === 'aerials' ? 'hill' : 'trail') + (left < room.length && left ? ', with ' + left + ' still to finish' : '') + '. ' : '') + 'Stay on this page and you will be let in when it ends.'; }
    if (mode === 'full') { $('tgwaith').textContent = 'All eight lanes are taken'; $('tgwaitp').textContent = 'Stay on this page: you will be let in as soon as a lane opens.'; }
    if (mode === 'done') results(t); size();
  }
  function results(t) {
    var list = order(t), at = list.indexOf(race.me), rest = list.filter(function (b) { return !finished(b, t); }), all = !rest.length || t > LIMIT || race.cut, solo = race.boats.length === 1, right = duel() ? Pace.at(race.me.plan, 1e12) : race.ev.filter(function (v) { return v > 0; }).length, md = $('tgmedal'), kind = race.out || solo ? null : ['gold', 'silver', 'bronze'][at];
    var key = [race.id, at, all, list.map(function (b) { return b.id + finished(b, t) + (finished(b, t) ? 0 : Math.floor(b.shown / 10)) + score(b, t); }).join(), race.out].join('|'); if (results.k === key) return; results.k = key;
    md.className = 'medal ' + (kind || 'none'); md.textContent = ''; if (kind) md.append(KIT.leaf()); else md.textContent = race.out || solo ? right : nth(at + 1); $('tgtime').textContent = duel() ? score(race.me, t) : race.out ? metres(race.me.shown) : time(race.done);
    $('tgsum').textContent = (race.out ? 'Time ran out. ' : solo ? '' : nth(at + 1) + ' of ' + list.length + (all ? '. ' : ' so far. ')) + right + ' of ' + race.ev.length + ' right' + (race.world === 'biathlon' ? ', ' + race.sh.filter(function (x) { return Pace.shot(x).hit; }).length + ' of 10 targets' : '') + (race.out ? '.' : ', ' + time(race.done - Pace.WORLDS[race.world].limit * 1000) + ' ' + WORDS[race.world].off + '.');
    if (duel()) $('tgsum').textContent = (solo ? '' : nth(at + 1) + ' of ' + list.length + '. ') + right + ' hits from ' + race.sh.length + ' shots.';
    var pod = $('tgpod'), ol = $('tgrows'); pod.textContent = ''; ol.textContent = ''; pod.hidden = !all || list.length < 2; var on = pod.hidden ? 0 : 3;
    if (on) [1, 0, 2].forEach(function (i) { var b = list[i], d = el('div', 'step p' + (i + 1) + (b ? '' : ' empty') + (b && b.own ? ' mine' : '')); d.append(el('div', 'pn', b ? b.name : ''), el('div', 'ps', b ? score(b, t) || (t >= b.F ? time(b.F) : metres(b.shown)) : ''), el('div', 'bl ' + (b ? ['gold', 'silver', 'bronze'][i] : ''), i + 1)); pod.append(d); });
    if (!solo) list.slice(on).forEach(function (b, i) { var li = el('li', b.own ? 'mine' : ''), f = finished(b, t); li.append(el('span', '', i + on + 1), dot(b.lane, b.own), el('span', 'nm', b.name), el('span', 'tm' + (f ? '' : ' still'), score(b, t) || (f ? time(b.F) : metres(b.shown)))); ol.append(li); });
    ol.hidden = !ol.children.length; var go = $('tgagain'); go.disabled = !all; go.textContent = all ? 'Race together again' : 'Waiting for ' + (rest.length === 1 ? rest[0].name : rest.length + ' others');
  }
  function size() { var p = $('tgpanel').getBoundingClientRect(), lob = $('tghud').hidden, h = $(lob ? 'tghead' : 'tghud').getBoundingClientRect(); size.y0 = Math.round(h.bottom + (lob ? 6 : 24)); size.y1 = Math.round(p.top); size.line = h.bottom + 9; }

  /* ---------- every frame ---------- */
  function loop(ms) {
    if (mode === 'off' || mode === 'air') { open.on = false; return; } requestAnimationFrame(loop); var dt = Math.min(0.25, Math.max(0, (ms - last) / 1000)), t = T(), m = race && race.me, st; last = ms;
    if (race) {
      race.boats.forEach(function (b) { var d = pos(b, Math.min(t, LIMIT)); b.err *= Math.exp(-dt * K / 0.7); b.shown = b.own || duel() ? d : Math.max(b.shown, d + (Math.abs(b.err) < 0.05 ? 0 : b.err)); });
      if (mode === 'race') { if (t >= 0 && !question.first && bank.length) { question.first = true; if (t < 2000) say('Go', ''); question(); } var at = Pace.spot(m.plan, t); if (closed(t)) finish(); else if (t > LIMIT) timeUp();
        if (mode === 'race' && at.stand) { shoot(at, t); range.frame(dt * K); dials(); } else if (range && range.on) { range.on = false; if (mode === 'race' && !duel()) { calm = performance.now() + 350; away(m.plan.stops[range.stop]); if (ask && ask.open) question(ask); } paint(); size(); } }
      if (mode === 'done' && ms - (loop.p || 0) > 500) { loop.p = ms; paint(); }
    }
    count(race ? t : 1e9); if (KIT.reduced && loop.st && view.cy) tags(loop.st); if (KIT.reduced && ms - drawn < 1000 && loop.m === mode) return; drawn = ms; loop.m = mode;
    if (race) {
      var watch = null; if (mode === 'done') order(t).forEach(function (b) { if (!watch && t < b.F) watch = b; }); var aim = mode === 'race' || race.out || t < m.F + 5000 ? m.shown : watch ? watch.shown : race.metres + GLIDE; if (mode === 'race' || KIT.reduced) cam = aim; else cam += (aim - cam) * (1 - Math.exp(-dt * K * 1.5));
      var place = order(t), my = Math.min(race.metres, m.shown); st = { cam: cam, metres: race.metres, idle: t < 0, gates: Pace.WORLDS[race.world].gates, record: t > 0 ? Math.min(race.metres, Pace.line(race.world, t)) : null, recordName: WORDS[race.world].rec, boats: race.boats.filter(function (b) { return !b.left; }).map(function (b) {
        var over = t >= b.F, v = over ? Pace.speed(b.plan, b.F) * Math.exp(-(t - b.F) * Pace.speed(b.plan, b.F) / GLIDE) : Pace.speed(b.plan, t), now_ = Pace.state(b.plan, t), since = b.own || !b.heard ? now_.since : Math.min(now_.since, Math.max(0, (t - b.heard) / 1000)), push = !b.own && b.big && now_.push > 0 ? 2 : now_.push, wrong = push < 0 && since < 1.5 ? 1 - since / 1.5 : 0, sp = Pace.spot(b.plan, Math.min(t, LIMIT)), stop = b.plan.stops[sp.stop], shot = sp.stand && sp.shots ? stop.shots[sp.shots - 1] : null; if (sp.stand) { push = 0; since = 99; } else if (sp.loops && push === 2) push = 1;        // a rival's push is seen when it is heard of
        var gap = Math.round(Math.min(race.metres, b.shown) - my), note = t < 0 ? '' : over ? time(b.F) : b.away ? 'away' : mode === 'done' ? metres(b.shown) : b.own ? Math.round(v * 3600) + '\u00a0km/h' : gap ? (gap > 0 ? '+' : '\u2212') + Math.abs(gap) + '\u00a0m' : 'level'; if (t > 0 && !over && !b.away && mode !== 'done') { if (sp.stand) note = 'shooting'; else if (sp.loops) note = 'loop ' + Math.min(sp.loops, Math.floor(sp.loop) + 1) + ' of ' + sp.loops; }
        return { id: b.id, lane: b.lane, name: b.name, own: b.own, d: b.shown, v: v * 1000 / race.V, slowed: over ? 0 : Math.min(1, wrong * 1.6), away: b.away, over: over && t > b.F + 3500, note: note, since: since, push: t < 0 ? 0 : push, run: now_.run, right: now_.right, aiming: !!sp.stand && !over, flash: shot ? (t - shot.t) / 1000 : 9, loop: over ? 0 : sp.loop, loops: over ? 0 : sp.loops, range: b.plan.stops.map(function (s) { return s.shots.filter(function (q) { return q.t <= t; }).map(function (q) { return q.hit; }); }) }; }) };
      $('tgplace').textContent = t < 0 ? 'Ready' : race.boats.length > 1 ? nth(place.indexOf(m) + 1) + ' of ' + place.length : 'Practice'; $('tgclock').textContent = time(Math.max(0, race.done || Math.min(t, LIMIT))); var me_ = Pace.spot(m.plan, Math.max(0, Math.min(t, LIMIT))); $('tgm').textContent = t > 0 && mode === 'race' && me_.loops ? 'Loop ' + Math.min(me_.loops, Math.floor(me_.loop) + 1) + ' of ' + me_.loops : duel() ? m.shown + ' of 20' : metres(my);
    } else if (world === 'shoot') { cam = 1000; st = { cam: 1000, gates: [1000], metres: 3000, idle: true, record: null, boats: mode === 'lobby' ? room.map(function (p, i) { return { id: p.id, lane: i, name: p.n, own: p.id === me, d: 1000, v: 0, slowed: 0, note: '', since: 1e9, push: 0, run: 0, right: 0 }; }) : [] };
    } else { var W0 = Pace.WORLDS[look(world)]; cam = 0; st = { cam: 0, gates: W0.gates, metres: W0.metres, idle: true, record: null, boats: mode === 'lobby' ? room.map(function (p, i) { return { id: p.id, lane: i, name: p.n, own: p.id === me, main: world === 'aerials' ? Aerials.COLOURS[i] : null, d: 0, v: 0, slowed: 0, note: '', since: 1e9, push: 0, run: 0, right: 0 }; }) : [] }; }
    var tally = null; if (duel()) {        // everyone stays at the range; the strip at the top counts targets
      tally = { metres: 20, record: null, boats: st.boats.map(function (b) { return Object.assign({}, b, { d: Math.min(20, b.d) }); }) }; st.cam = 1000; st.metres = 3000; st.gates = [1000]; st.record = null;
      st.boats.forEach(function (b) { var f = race.boats.filter(function (o) { return o.id === b.id; })[0], sp = Pace.spot(f.plan, t); b.note = t < 0 ? '' : b.away ? 'away' : sp.d + ' of 20'; b.right = b.d; b.d = 1000; b.over = false; b.aiming = true; b.range = [f.plan.stops[sp.stop].shots.filter(function (q) { return q.t <= t; }).map(function (q) { return q.hit; })]; });
    }
    view.set(look(world), race ? race.lanes.length : Math.max(4, Math.min(8, Math.ceil(room.length / 2) * 2)), sky); view.resize(); if (size.H !== view.H || size.W !== view.W) { size.H = view.H; size.W = view.W; size(); } st.y0 = size.y0; st.y1 = size.y1; view.frame(dt, st); loop.st = st; tags(st); if (race) view.course(tally || st, 24, size.line, view.W - 48);
  }
  function count(t) { var c = $('tgcountdown'), s = Math.ceil(-t / 1000), txt = t >= 0 || s > 3 ? '' : String(s), g = $('tgready'), ready = t < 0; if (c.textContent !== txt) { c.textContent = txt; c.classList.remove('go'); void c.offsetWidth; if (txt) c.classList.add('go'); } if (g.hidden === ready) { g.hidden = !ready; $('tgbody').hidden = ready; } if (ready) { g.querySelector('b').textContent = 'Starts in ' + s; $('tghow').textContent = world === 'shoot' ? 'Set the wind, set the distance, then five shots. Then five more in a new wind. First to 20 targets wins.' : world === 'biathlon' ? 'Ski by answering, as before. Twice you stop to shoot: set the wind, set the distance, then five shots. Close shots send you off faster, and every miss is a 50 m penalty loop.' : 'A right answer is one push, then you glide. Three in a row is a surge.'; if (race.same && world !== 'shoot') $('tghow').textContent += levels().some(function (p) { return lvOf(p.id) !== lvOf(me); }) || levels().length && levels().length < crew.length ? ' Same questions at each level.' : ' Everyone gets the same questions.'; } }

  /* ---------- wiring ---------- */
  root.addEventListener('click', function (e) { if (performance.now() < calm) { e.stopPropagation(); e.preventDefault(); } }, true);
  $('together').onclick = enter; $('tgstart').onclick = function () { $('tgstart').disabled = true; act({ room: 'start', id: me }); };
  root.querySelectorAll('[data-world]').forEach(function (b) { b.onclick = function () { if (world === b.dataset.world) return; world = b.dataset.world; paint(); act({ room: 'world', id: me, world: world }); }; });
  $('tgsame').onclick = function () { same = !same; paint(); act({ room: 'same', id: me, same: same }); };
  root.querySelectorAll('[data-leave]').forEach(function (b) { b.onclick = leave; }); $('tgagain').onclick = again; $('tgx').onclick = function () { if (mode === 'done') leave(); else $('tgquit').hidden = false; }; $('tgstay').onclick = function () { $('tgquit').hidden = true; };
  root.querySelectorAll('[data-dial]').forEach(function (b) { b.onclick = function () { if (!range || !range.on) return; range.turn(b.dataset.dial, +b.dataset.by); dials(); keep(); }; });
  [['rgfire', 'press'], ['rgbreath', 'inhale'], ['rgsights', 'back']].forEach(function (k) { var go = function () { if (range && range.on && performance.now() >= calm) { range[k[1]](); dials(); keep(); } }; $(k[0]).addEventListener('pointerdown', function (e) { e.preventDefault(); go(); }); $(k[0]).addEventListener('click', function (e) { if (!e.detail) go(); }); });
  $('rgview').addEventListener('pointerdown', function (e) { if (range && range.on && range.dial.step > 1 && performance.now() >= calm) { e.preventDefault(); range.press(); dials(); } });       // on the way down, not the way up: a shot should go when the finger lands
  document.addEventListener('keydown', function (e) { if (mode === 'race' && ask && ask.open && /^[1-4]$/.test(e.key)) ask.opts[e.key - 1].b.click(); });
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible' && mode !== 'off') { awake(); pull(); } }); window.addEventListener('online', function () { if (mode !== 'off') pull(); }); window.addEventListener('resize', function () { if (mode !== 'off') size(); });
  if (window.ResizeObserver) new ResizeObserver(function () { if (mode !== 'off') size(); }).observe($('tgpanel'));

  KIT.ready.then(function () { bank = KIT.bank(); var was = store.get('room', null);          // came back after a reload or a phone call: straight into the same lane
    if (!was || mode !== 'off' || !KIT.player()) return;
    if (was.air && clock() - was.air < 20 * 60000) { mode = 'joining'; open(); paint(); pull(); return; }        // the room knows where the event has got to
    if (was.race && Pace.WORLDS[was.race.world] && clock() + was.race.off - was.race.startAt < LIMIT && was.race.lanes.some(function (l) { return l.id === me; })) {
      open(); race = was.race; setup(); mode = race.done ? 'done' : 'race'; if (race.done) race.me.in = true; question.first = T() >= 0; var q = bank.filter(function (x) { return x.id === was.race.q; })[0];
      if (mode === 'race' && T() >= 0) question(q ? { q: q, wind: false } : null); paint(); pull();
    } else if (was.lobby && clock() - was.lobby < 60000) { mode = 'joining'; open(); paint(); pull(); } else store.set('room', null);
  }, function () { /* the solo game says so when a race is started */ });

  // for music.js: which season, how much of the band, and the last answer
  function beat() { if (mode === 'off' || mode === 'air') return null; var n = race ? race.ev.length + race.sh.length : 0, gun = race && race.sh.length && (!race.ev.length || Pace.shot(race.sh[race.sh.length - 1]).t > Math.abs(race.ev[race.ev.length - 1])) ? Pace.shot(race.sh[race.sh.length - 1]) : null, g = race ? race.me.plan.seg[race.me.plan.seg.length - 1] : null; return { start: mode === 'race' && T() < 4000 ? { id: race.id, s: -T() / 1000 / K } : null, world: look(world), e: mode !== 'race' || T() < 0 ? 0 : g.run > 2 ? 3 : g.run > 1 ? 2 : 1, n: n, kind: gun ? gun.hit ? 4 : 5 : n ? g.push : 0 }; }
  window.__od.leaveRoom = function () { if (mode !== 'off') close(); };
  window.__tg = { beat: beat, air: function () { return air; }, catchUp: function (v) { if (v !== undefined && local) CATCH_UP = v; return CATCH_UP; }, level: nextLevel, view: function () { return view; }, ask: function () { return ask; }, range: function () { return range; }, fire: function (c) { if (local) fired(c); },        // for testing
    levels: function () { return crew.map(function (p) { return { id: p.id, n: p.n, lv: lvOf(p.id), by: p.by, v: p.v }; }); }, list: function () { var u = race.used, out = []; race.used = []; for (var i = 0; i < 30; i++) out.push(pick().q.id); race.used = u; return out; },
    snap: function () { return { mode: mode, same: race ? race.same : same, me: me, t: T(), world: world, sky: sky, room: room.length, startAt: race && race.startAt, now: now(), off: off, lane: race && race.me.lane, ev: race && race.ev, sh: race && race.sh, gun: !!(range && range.on), spot: race && Pace.spot(race.me.plan, T()), done: race && race.done, F: race && race.me.F, boats: race && race.boats.map(function (b) { return { id: b.id, n: b.name, lane: b.lane, d: b.shown, ev: b.ev.length, sh: b.sh.length, run: b.plan.seg[b.plan.seg.length - 1].run, F: b.F, fin: finished(b, T()), away: b.away, left: b.left }; }) }; } };
})();
