/* Olympics Dash, Aerials: the event on one phone. It holds no rules and no scenery: AerialRules says what is on at this moment, Venue draws it, and this
   puts the words and buttons over it and passes on the three things a person can do: answer, tap, and ask to see it again.
   Aerials.open({ root, kit, bank, season, ev, me, now, send, done, leave })   ev: from AerialRules.begin, shared by everybody.   now(): the shared time.   send(kind, round, value): tell the others.
   What a phone may show while there are still people to jump: how this athlete did, and the standings among those who have jumped. Never the best score, nor anything about somebody still to come. */
(function () {
  'use strict';
  var R = AerialRules, A = AerialJump, COLOURS = ['#e8623f', '#f2b84b', '#6fd0c0', '#b99aef', '#7dbdf2', '#a9d46c', '#f29dc0', '#cdb083'], TRIM = { '#e8623f': '#cfe3f7' };      // one each, in the order they joined, the same on every phone. The game's own, without the cream, which is lost on snow, and nobody in white and red
  var HOLD = { right: 650, wrong: 1500 }, WHAT = { twist: 'The twists', shape: 'In the air', whole: 'The whole flight', snow: 'The snow', hand: 'The hand', tumble: 'The fall', sit: 'Quite all right' };
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; }
  function nth(n) { return n + (n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th'); }
  function pts(v) { return (v / 10).toFixed(1); }
  function names(L) { return L.length < 2 ? L.join('') : L.slice(0, -1).join(', ') + ' and ' + L[L.length - 1]; }

  /* ---------- sound: wind, skis, quiet, snow. Made with the game's own band; nothing plays while it is muted ---------- */
  function Sound(kit) { this.kit = kit; this.on = kit.store.get('sound', true) !== false; this.band = null; }
  Sound.prototype.wake = function () { if (!this.on || !window.__music) return; if (!this.band) { var C = window.AudioContext || window.webkitAudioContext; if (!C) return; this.band = new window.__music.Band(new C()); this.band.out.gain.value = 0.8; } if (this.band.c.state !== 'running') { var p = this.band.c.resume(); if (p) p.catch(function () { /* the next tap tries again */ }); } };
  Sound.prototype.set = function (on) { this.on = on; this.kit.store.set('sound', on); if (on) this.wake(); else if (this.band) this.band.c.suspend(); };
  Sound.prototype.play = function (what, k) {
    var b = this.band, t; if (!b || !this.on || b.c.state !== 'running') return; t = b.c.currentTime + 0.01;
    if (what === 'hush') { b.hiss(t, 3.2, 0.020, 'bandpass', 420, 300, 0.5, 1.2); }                                                                      // a crowd holding its breath, far down the hill
    if (what === 'push') { b.hiss(t, 0.55, 0.06, 'bandpass', 2600, 1500, 0.2, 0.10); b.hiss(t + 0.45, k, 0.075, 'bandpass', 900, 2300, 0.15, k * 0.8); }              // skis on packed snow, faster and faster
    if (what === 'air') { b.hiss(t, 0.22, 0.05, 'highpass', 2200, 4200, 0.4, 0.01); b.hiss(t + 0.1, k, 0.030, 'bandpass', 520, 760, 0.7, k * 0.45); }              // and then almost nothing: the wind
    if (what === 'snow') { b.hiss(t, 1.3, 0.16, 'lowpass', 2600, 420, 0.5, 0.012); b.drum(t, 0.20, 70); b.hiss(t + 0.15, 1.8, 0.05, 'bandpass', 2300, 900, 0.3, 0.2); }
    if (what === 'crowd') { [560, 900, 1300].forEach(function (f, i) { b.hiss(t + i * 0.07, 2.6, [0.085, 0.065, 0.05, 0.035, 0.028, 0.034][k], 'bandpass', f, f * (k > 3 ? 0.7 : 1.12), 0.8, k > 3 ? 0.10 : 0.45); }); if (k > 3) b.strings([53, 60], t, 1.2, 0.018, 700); }
    if (what === 'card') b.piano([65, 69, 72][k], t, 0.5, 0.075, (k - 1) * 0.3); if (what === 'mark') b.strings([53, 60, 65, 69], t, 1.6, 0.020, 900);
    if (what === 'right') b.piano(77, t, 0.3, 0.05, 0.1); if (what === 'wrong') b.piano(53, t, 0.3, 0.05, -0.1);
    if (what === 'gather') { b.strings([46, 53, 58, 62], t, 3.4, 0.026, 800); [65, 70, 74, 77].forEach(function (n, i) { b.piano(n, t + 1.0 + i * 0.75, 1.2, 0.05, i * 0.2 - 0.3); }); }
    if (what === 'medals') { b.strings([46, 53, 58, 62, 65], t, 5, 0.030, 1100); [70, 74, 77, 82, 77, 82].forEach(function (n, i) { b.piano(n, t + 0.6 + i * 0.5, 1.4, 0.07, i * 0.12 - 0.3); }); }
  };

  function open(o) {
    var ev = o.ev, kit = o.kit, me = o.me, sound = new Sound(kit), used = [], quiz = null, last = { key: '' }, own = null, alive = true, raf = 0, slotOn = null, fired = {}, laid = null, reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    var root = el('section', 'aerials'); root.innerHTML = '<canvas></canvas><div class="mat" hidden><p><b></b><span></span></p></div><header><span class="rnd"></span><button class="snd"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5h4l5-4v13l-5-4H4z"/><path class="w" d="M16 9c1.6 1.8 1.6 4.2 0 6M18.6 6.6c3 3.2 3 7.6 0 10.8"/><path class="m" d="M16.5 9.5l5 5M21.5 9.5l-5 5"/></svg></button><button class="out" aria-label="Leave">&times;</button></header><div class="words" aria-live="polite"></div><button class="again" hidden><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12a7 7 0 1 0 2.4-5.3M5 4.5v4.2h4.2"/></svg>Replay</button><div class="ask" hidden></div><div class="sheet" hidden></div>';
    o.root.appendChild(root); var $ = function (s) { return root.querySelector(s); }, words = $('.words'), ask = $('.ask'), sheet = $('.sheet'), mat = $('.mat'), again = $('.again'), V = new Venue($('canvas'), { reduced: reduced, angle: 10 });
    var now = o.now || Date.now, skip = '', wanted = {}, shared = function () { return !!ev.lead; };
    function main(p) { return COLOURS[ev.people.map(function (q) { return q.id; }).indexOf(p.id) % COLOURS.length]; } function suit(p) { var c = main(p); return { main: c, trim: TRIM[c] }; } function name(p) { return p.id === me && p.n !== 'You' ? p.n + ' (you)' : p.n; }
    function dot(p) { var d = el('i', p.id === me ? 'dot own' : 'dot'); d.style.background = main(p); return d; }
    function say(key, build) { if (last.words === key) return; last.words = key; words.textContent = ''; words.className = 'words'; if (build) build(words); }
    function put(e, on) { if (e.hidden === on) e.hidden = !on; }

    /* ---------- the questions: the game's own, on the game's own answer buttons ---------- */
    function begin(r) {
      used = []; for (var k = 0, qs; k <= r; k++) { qs = R.deal(o.bank, ev.seed + '|' + k, used, kit, o.season); qs.forEach(function (q) { used.push(q.id); }); } var was = kit.store.get('aerials', null), hits = was && was.k === ev.seed + '|' + r ? was.hits : [];        // after a reload: on from the question they had reached
      quiz = { r: r, i: hits.length, right: hits.filter(Boolean).length, hits: hits, qs: qs, t0: performance.now(), over: false }; if (kit.remember) kit.remember(qs.map(function (q) { return q.id; })); if (o.send) o.send('sofar', r, quiz.right); next();
    }
    function next() {
      if (!quiz || quiz.over) return; if (quiz.i >= quiz.qs.length) return finish(); var q = quiz.qs[quiz.i], opts = kit.deal(q), at = quiz.i; ask.textContent = '';
      var top = el('div', 'prog'), h = el('h2', q.q.length > 84 ? 'long' : '', q.q), box = el('div', 'opts' + (opts.every(function (a) { return a.t.length <= 13; }) ? ' two' : '')); for (var i = 0; i < R.ASKED; i++) top.appendChild(el('i', i < quiz.hits.length ? quiz.hits[i] ? 'y' : 'n' : i === at ? 'on' : '')); var c = el('span', 'left'); top.appendChild(c); quiz.clock = c;
      opts.forEach(function (a) { var b = el('button', 'choice', a.t); b.onclick = function () {
        if (quiz.over || quiz.i !== at) return; quiz.i++; quiz.hits.push(a.ok); if (a.ok) quiz.right++; kit.store.set('aerials', { k: ev.seed + '|' + quiz.r, hits: quiz.hits }); if (o.send) o.send('sofar', quiz.r, quiz.right); sound.wake(); sound.play(a.ok ? 'right' : 'wrong'); [].forEach.call(box.children, function (x, k) { x.disabled = true; x.classList.add(opts[k].ok ? 'right' : x === b ? 'wrong' : 'dim'); }); top.children[at].className = a.ok ? 'y' : 'n'; setTimeout(next, a.ok ? HOLD.right : HOLD.wrong); }; box.appendChild(b); });
      ask.appendChild(top); ask.appendChild(h); ask.appendChild(box); put(ask, true); ask.classList.remove('in'); void ask.offsetWidth; ask.classList.add('in');
    }
    function finish() { if (quiz.over) return; quiz.over = true; if (!shared()) ev.right[quiz.r][me] = quiz.right; put(ask, false); if (o.send) o.send('right', quiz.r, quiz.right); }

    /* ---------- what a person can do while watching ---------- */
    function where() { return R.where(ev, now(), shared() ? me : null); }
    root.addEventListener('pointerdown', function (e) {
      sound.wake(); if (e.target.closest('button, .sheet, .ask')) return; if (own) { own = null; return; } var w = where(); if (!w || w.phase !== 'jump' && w.phase !== 'again') return;
      if (w.asked || w.phase === 'again') { skip = w.phase + w.r + w.slot.i; return; }             // back to the scores, on this phone only: the others are still watching
      if (w.slot.p.id !== me || w.replay || shared() && !w.live || ev.tap[w.r][me] !== undefined) return; var err = Math.round((w.t - w.slot.jump.touch) * 1000) / 1000; if (err < -A.SOON || err > A.LATE) return;       // nerves, high in the air, cost nothing
      ev.tap[w.r][me] = err; if (o.send) o.send('tap', w.r, err); if (navigator.vibrate) navigator.vibrate(12);
    });
    // anyone may ask, once for each jump, and everybody sees it: at the end of the turn, or, asked for later than that, at the end of the round
    again.onclick = function () { var w = where(); if (!w || w.phase !== 'jump' || ev.again[w.r][w.slot.p.id] !== undefined || wanted[w.r + w.slot.p.id]) return; wanted[w.r + w.slot.p.id] = 1; if (shared()) o.send('again', w.r, w.slot.p.id); else ev.again[w.r][w.slot.p.id] = now(); };
    function watch(q) { if (!reduced) own = { q: q, L: R.full(q.jump), t0: performance.now() }; }              // on this phone alone
    function out() { close(); if (o.done) o.done(); } $('.out').onclick = o.leave || out; var snd = $('.snd'); function mute() { snd.classList.toggle('off', !sound.on); snd.setAttribute('aria-label', sound.on ? 'Turn the sound off' : 'Turn the sound on'); snd.setAttribute('aria-pressed', sound.on); } snd.onclick = function () { sound.set(!sound.on); mute(); }; mute();

    /* ---------- the replay's own frame: a print in a mat, so nobody takes it for the real thing ---------- */
    function plate(q, c, note) { if (V.jump !== q.jump) V.jump = q.jump; var was = [V.party, V.guests, V.marks]; V.party = V.guests = V.marks = null; V.draw(c.t, suit(q.p), V.plate(c.m, c.u)); V.party = was[0]; V.guests = was[1]; V.marks = was[2]; put(mat, true); var k = q.p.id + c.m.what + note; if (last.mat !== k) { last.mat = k; mat.querySelector('b').textContent = WHAT[c.m.what]; mat.querySelector('span').textContent = note; } }

    /* ---------- the standings, on the game's paper ---------- */
    function won(L) { var T = L.filter(function (x) { return x.place === 1; }).sort(function (a, b) { return (b.p.id === me) - (a.p.id === me); }).map(function (x) { return x.p.n; }); return T.length > 1 ? names(T) + ' share first' : T[0] === 'You' ? 'You win' : T[0] + ' wins'; }
    function sharpest(r, full) { var n = function (p) { var t = 0; for (var i = full ? 0 : r; i <= r; i++) t += ev.right[i][p.id] || 0; return t; }, most = Math.max.apply(null, ev.people.map(n)), T = ev.people.filter(function (p) { return n(p) === most; }).map(function (p) { return p.n; }); return most ? 'Most right answers: ' + (T.length > 3 ? T.length + ' people' : names(T)) + ', ' + most + (full && ev.rounds > 1 ? ' of ' + R.ASKED * ev.rounds : '') + '.' : 'A hard round for everybody.'; }        // now that all have jumped, and not before
    function standings(r, full) {
      var L = R.table(ev, r, R.ids(ev)), h = el('h2', '', full ? won(L) : 'After round ' + (r + 1)), ol = el('ol'); sheet.textContent = ''; sheet.className = 'sheet' + (full ? ' final' : ''); sheet.appendChild(h);
      L.forEach(function (x) { var li = el('li', x.p.id === me ? 'mine' : ''), m = el('span', 'marks'); li.appendChild(el('b', '', x.place)); li.appendChild(dot(x.p)); li.appendChild(el('span', 'who', x.marks.length > 2 ? x.p.n : name(x.p))); x.marks.forEach(function (v, i) { var e = el(full && !reduced ? 'button' : 'span', '', pts(v)); if (full && !reduced) { e.setAttribute('aria-label', 'Watch ' + x.p.n + ', round ' + (i + 1) + ' again'); e.onclick = function () { watch(R.round(ev, i).slots.filter(function (s) { return s.p.id === x.p.id; })[0]); }; } m.appendChild(e); }); li.appendChild(m); li.appendChild(el('strong', '', pts(x.total))); ol.appendChild(li); }); sheet.appendChild(ol);
      sheet.appendChild(el('p', '', sharpest(r, full) + (full && !reduced ? ' Tap a mark to watch that jump again.' : ''))); if (full) { var b = el('button', 'primary', o.next || 'Done'); b.onclick = out; sheet.appendChild(b); }
    }

    function cue(k, t, at, what, arg) { if (t >= at && !fired[k]) { fired[k] = 1; if (t < at + 0.35) sound.play(what, arg); } }

    // a phone that cannot keep up draws a little less finely, changing over only while nothing moves
    var beat = 0, slow = 0, seen = 0; function pace() { var n = performance.now(), g = n - beat; beat = n; if (g < 200) { seen++; if (g > 25) slow++; } }
    function ease() { if (seen > 200 && slow / seen > 0.2 && V.dpr > 1.5) V.cap = Math.max(1.5, V.dpr - 0.5); seen = slow = 0; }

    /* ---------- one frame ---------- */
    function frame() {
      if (!alive) return; raf = requestAnimationFrame(frame); pace(); V.resize(); if (o.tick) o.tick(); var w = where(), t = performance.now() / 1000; if (!w) return; var key = w.phase + w.r + (w.slot ? w.slot.i : ''); if (key !== last.key) { last.key = key; fired = {}; last.words = null; root.dataset.phase = w.phase; $('.rnd').textContent = w.phase === 'medals' ? '' : ev.rounds > 1 ? 'Round ' + (w.r + 1) + ' of ' + ev.rounds : 'Aerials'; }
      if (own) { var c = R.cut(own.L, performance.now() / 1000 - own.t0 / 1000); if (c) { root.classList.add('alone'); plate(own.q, c, own.q.p.n + ' · tap to go back'); return; } own = null; } root.classList.remove('alone');
      if (w.phase !== 'jump') { if (w.phase !== 'again') { put(mat, false); last.mat = null; } put(again, false); slotOn = null; } if (w.phase !== 'table' && w.phase !== 'medals') { put(sheet, false); last.sheet = null; } if (w.phase !== 'medals' && V.party) V.podium(null); V.marks = null;
      if (w.phase !== 'sprint' && !ask.hidden) put(ask, false);

      if (w.phase === 'ready') { V.draw(t, null, V.empty('dawn', Math.max(0, w.t) * 0.12), true); say('ready', function (e) { e.appendChild(el('h1', '', 'Ten questions')); e.appendChild(el('p', '', 'Everybody answers at once. The more you get right, the better you jump.')); if (ev.people.length > 1) { var c = el('p', 'yours'); c.appendChild(dot({ id: me })); c.appendChild(document.createTextNode('This is your colour, on every phone.')); e.appendChild(c); } }); return; }
      if (w.phase === 'sprint') {
        if (!quiz || quiz.r !== w.r) begin(w.r); V.draw(t, null, V.empty('dawn', w.t * 0.12), true); var left = Math.max(0, R.SECS - w.t); if (left <= 0) finish(); if (quiz.clock) { var c2 = Math.ceil(left); if (quiz.shown !== c2) { quiz.shown = c2; quiz.clock.textContent = Math.floor(c2 / 60) + ':' + String(c2 % 60).padStart(2, '0'); } }
        if (quiz.over) { var wait = ev.people.filter(function (p) { return p.id !== me && (ev.wait ? ev.wait.indexOf(p.id) >= 0 : ev.right[w.r][p.id] === undefined); }); say('done' + wait.length, function (e) { e.appendChild(el('h1', '', quiz.right + ' right')); e.appendChild(el('p', '', wait.length ? 'Nobody else can see that yet. Still answering: ' + names(wait.map(function (p) { return p.n; })) + '.' : 'Everybody is done.')); }); } else say('none'); return;
      }
      if (w.phase === 'gather') {            // nobody knows how anybody did; the mountain comes into view, and the order is read out
        V.draw(t, null, V.empty('arrive', reduced ? 1 : Math.min(1, w.t / (w.show.pace.gather - 0.6))), true); cue('g', w.t, 0, 'gather'); var n = Math.floor((w.t - 1.2) / (3.4 / ev.people.length)) + 1; say('gather', function (e) { e.classList.add('list'); e.appendChild(el('p', '', w.r === ev.rounds - 1 && w.r ? 'Last round. The leader jumps last.' : w.r ? 'The leader jumps last.' : 'In this order')); w.show.order.forEach(function (p) { var s = el('span', 'nm'); s.appendChild(dot(p)); s.appendChild(document.createTextNode(name(p))); e.appendChild(s); }); }); [].forEach.call(words.querySelectorAll('.nm'), function (s, i) { s.classList.toggle('in', i < n); }); return;
      }
      if (w.phase === 'jump') { turn(w, t); return; }
      if (w.phase === 'again') { say('encore'); if (w.replay && !reduced && skip !== 'again' + w.r + w.slot.i) plate(w.slot, w.replay, w.slot.p.n + ', asked for again'); else { put(mat, false); last.mat = null; V.party = null; V.draw(t, null, V.empty('end'), true); } return; }
      if (w.phase === 'table') {              // the best jump of the round plays quietly behind the standings
        var top = w.show.slots.slice().sort(function (a, b) { return R.result(ev, w.r, b.p).mark - R.result(ev, w.r, a.p).mark; })[0], m = A.moments(top.jump).filter(function (q) { return q.what === 'whole'; })[0], u = reduced ? 0.45 : Math.min(1, Math.max(0, w.t - 0.5) / (w.show.pace.table - 1)); V.jump = top.jump; V.draw(m.from + (m.to - m.from) * u, suit(top.p), V.plate(m, u)); say('table'); if (last.sheet !== w.r) { last.sheet = w.r; standings(w.r); put(sheet, true); } return;
      }
      if (w.phase === 'medals') { cue('m', w.t, 0, 'medals'); if (!V.party) V.podium(R.table(ev, w.r, R.ids(ev)).filter(function (x) { return x.place < 4; }).slice(0, 5).map(function (x) { return Object.assign(suit(x.p), { place: x.place }); }), 0); V.party = w.t; V.draw(t, null, V.empty('end', V.W > V.H ? 0.62 : Math.min(0.46, (V.H - sheet.offsetHeight) / V.H * 0.86)), true); say('medals'); if (last.sheet !== 'end') { last.sheet = 'end'; standings(w.r, true); put(sheet, true); } }
    }

    /* ---------- one athlete's turn ---------- */
    function turn(w) {
      var q = w.slot, j = q.jump, mine = q.p.id === me, key = w.r + '|' + q.i, T = Math.min(w.t, j.over + 5), g; if (slotOn !== key) ease(); if (slotOn !== key || V.jump !== j && !w.replay && !V.reelOf) { slotOn = key; V.jump = j; V.film(j); V.reelOf = j; laid = j.told ? j.err : null; }
      if (V.reelOf !== j) { V.film(j); V.reelOf = j; laid = j.told ? j.err : null; } if (j.told && laid !== j.err) { laid = j.err; if (!mine) j.heard = w.t - j.touch > 0.1 ? w.t - j.touch : 0; V.landed(w.t); } else if (!j.told && !j.quiet && laid !== 'fell' && w.t > j.touch + A.LATE) { laid = 'fell'; V.landed(w.t); }
      if (mine && ev.tap[w.r][me] === undefined && (!shared() || w.live) && w.t > j.touch + A.LATE && w.t < j.touch + 1.3) { ev.tap[w.r][me] = null; if (o.send) o.send('tap', w.r, null); }        // no tap: say so, so that nobody waits for it
      var res = R.result(ev, w.r, q.p), left = w.asked && skip === 'jump' + w.r + q.i; V.marks = w.t > q.cards - 1 ? { v: R.cards(res.mark), up: w.up, gap: w.show.pace.gap } : null;
      if (w.mirror && !reduced) { V.draw(T, suit(q.p)); put(mat, true); if (last.mat !== 'mine') { last.mat = 'mine'; mat.querySelector('b').textContent = 'Your landing'; mat.querySelector('span').textContent = 'Everybody sees it now'; } }        // theirs came a moment ahead; this is the show itself, just as the others have it
      else if (w.replay && !reduced && !left) { if (w.replay && j.heard) j.heard = 0; plate(q, w.replay, w.asked ? q.p.n + ' · tap to go back to the scores' : 'Replay'); } else { put(mat, false); last.mat = null; V.draw(T, suit(q.p)); }
      g = res.grade; cue('h', w.t, 0, 'hush'); cue('p', w.t, j.wait, 'push', j.runs); cue('a', w.t, j.lift, 'air', j.touch - j.lift); cue('s', w.t, j.touch, 'snow'); if (!w.live) cue('c', w.t, j.touch + (j.told && j.err > 0 ? j.err : 0) + (j.told ? 0.2 : A.LATE + 0.1), 'crowd', g); [0, 1, 2].forEach(function (i) { cue('k' + i, w.t, q.cards + i * w.show.pace.gap, 'card', i); });
      var asked = ev.again[w.r][q.p.id] !== undefined || !!wanted[w.r + q.p.id], lastUp = q.i === w.show.slots.length - 1; put(again, !w.live && !w.mirror && !w.replay && !reduced && w.t > j.touch + A.LATE + 0.3 && (asked ? !q.again || w.t < q.askAt : w.t < q.plain - (lastUp && shared() ? 1.7 : 0.1) && (w.t < q.askBy - 0.9 || w.show.encore.length < R.ENCORES))); if (again.disabled !== asked) { again.disabled = asked; again.lastChild.textContent = asked ? 'Replay to come' : 'Replay'; }       // it can be asked for as soon as they are down; it plays when the marks have been seen
      if (w.told) say('told' + q.i, function (e) {
        e.classList.add('score'); var a = el('div', 'one'), L = R.table(ev, w.r, w.show.order.slice(0, q.i + 1).map(function (p) { return p.id; }), true), my = L.filter(function (x) { return x.p.id === q.p.id; })[0], b = el('div', 'now'); a.appendChild(el('p', 'nm in', name(q.p))); a.appendChild(el('strong', '', pts(res.mark))); [res.right + ' right', A.GRADES[g].say].forEach(function (s) { a.appendChild(el('p', '', s)); });
        var show = L.slice(0, 3); if (show.indexOf(my) < 0) show = L.slice(0, 2).concat(my); show.forEach(function (x) { var r = el('div', x === my ? 'row me' : 'row'); r.appendChild(el('b', '', x.place)); r.appendChild(dot(x.p)); r.appendChild(el('span', '', x.p.n)); r.appendChild(el('i', '', pts(x.total))); b.appendChild(r); }); e.appendChild(a); e.appendChild(b); });
      else if (!w.live && w.t > j.touch + (j.told && j.err < 0 ? 0.25 : A.LATE + 0.15)) say('land' + q.i, function (e) { e.appendChild(el('h1', '', q.p.n)); e.appendChild(el('p', 'big', A.GRADES[g].say)); });
      else if (w.t > j.lift + 0.5) say('air' + q.i, function (e) { e.appendChild(el('h1', '', q.p.n)); e.appendChild(el('p', 'big', j.trick.say)); });
      else say('up' + q.i, function (e) { e.appendChild(el('h1', '', mine ? 'Your turn' : q.p.n)); e.appendChild(el('p', 'big', mine ? 'Tap as your skis meet the snow.' : w.r ? nth(R.table(ev, w.r - 1, R.ids(ev)).filter(function (x) { return x.p.id === q.p.id; })[0].place) + ' so far' : '')); });
    }
    function close() { if (!alive) return; alive = false; cancelAnimationFrame(raf); root.remove(); if (sound.band) sound.band.c.close(); }
    frame(); return { close: close, where: where, ev: ev, quiz: function () { return quiz; }, watch: watch, venue: V };
  }
  window.Aerials = { open: open, COLOURS: COLOURS };
})();
