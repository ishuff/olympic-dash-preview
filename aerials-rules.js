/* Olympics Dash, Aerials: the rules. No drawing, no phone and no snow here, only what follows from the facts everybody agrees on.
   The facts (ev): who is in it, when it began, and for each round how many each got right (right), when the show may begin (go), when each tapped (tap),
   and whether somebody asked to see a jump again (again). When several phones play together each fact also carries the moment the scoreboard heard it (at, again),
   and whether it came in time is judged by that, so that every phone judges alike. Everything else, on every phone, is worked out from those: the marks,
   the order, which jump, and what should be on the screen at this moment. What is only skiing comes from SPORT: its jumps by worth, its grades, its moments. */
(function (root) {
  'use strict';
  var SPORT = root.AerialJump, ASKED = 10, SECS = 90, ROUNDS = 3;
  function lerp(a, b, t) { return a + (b - a) * t; }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function hash(s) { var h = 2166136261, i; s = String(s); for (i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); h = Math.imul(h ^ h >>> 15, 2246822507); h = Math.imul(h ^ h >>> 13, 3266489909); return ((h ^ h >>> 16) >>> 0) / 4294967296; }

  /* ---------- the marks, in tenths, so that nothing is ever rounded ----------
     Everybody starts with 10.0. Each right answer adds 1.0, up to 10. Then up to 8.0 for how close you came to the best of the group, losing 0.8 for each
     answer you were behind. Then up to 2.0 for the landing. That is 50, 40 and 10 parts in a hundred of what can be won, and the most is 30.0.
     So one more right answer is always worth 1.8, in every round and every group, and that is more than any landing can win or lose.
     In a hard round, when even the best missed some, everybody's mark is lifted by the same amount. How fast you answer counts for nothing. */
  var START = 100, EACH = 10, CLOSE = 80, BEHIND = 8, LAND = [20, 18, 16, 13, 9, 4];
  function mark(right, best, grade) { return START + EACH * right + CLOSE - BEHIND * (best - right) + LAND[grade]; }
  // three cards that add up to the mark exactly. The same mark always gets the same three cards.
  function cards(total) { var b = Math.floor(total / 3), r = total - 3 * b, d = b > 97 ? [0, 0, 0] : [[1, -1, 0], [-1, 0, 1], [0, 2, -2], [-2, 1, 1], [1, 1, -2], [0, -1, 1]][b % 6]; return [0, 1, 2].map(function (i) { return b + d[i] + (i < r ? 1 : 0); }); }

  // Which jump: by the same sum, without the landing (0 to 90). The last line is only for ten out of ten.
  function form(right, best) { return 5 * right + 40 - 4 * (best - right); }
  function tier(right, best) { var T = SPORT.TIERS, f = form(right, best), i = T.length - 1; while (T[i][0] > f) i--; return i; }
  // people who do equally well are given different jumps of the same worth for as long as there are some, and a different one again next round
  function trick(ev, r, p) { var b = best(ev, r), of = function (q) { return tier(ev.right[r][q.id] || 0, b); }, mine = of(p), same = ev.people.filter(function (q) { return of(q) === mine; }), L = SPORT.TIERS[mine][1]; return L[(Math.floor(hash(ev.seed + 'line' + mine) * L.length) + r + same.indexOf(p)) % L.length]; }

  /* ---------- the questions: ten each round, the same for everybody on the same level ----------
     kit: rank and tune, from the game. used: ids already asked in this event. */
  var CLIMB = [1, 1, 2, 1, 2, 2, 3, 2, 2, 3];
  function deal(bank, seed, used, kit, season) {
    var topics = {}, answers = {}, had = {}; used.forEach(function (id) { had[id] = 1; });
    return CLIMB.map(function (lv, i) {
      var want = kit.tune(lv, hash(seed + 'lv' + i)), best = null, bc = Infinity, quarter = Math.floor(hash(seed + 'q') * 4);
      bank.forEach(function (q) { if (had[q.id]) return; var c = Math.abs(kit.rank(q) - want) * 60 + (season && q.season !== season ? 1500 : 0) + (topics[q.topic] ? 90 : 0) + (answers[q.a[0]] ? 70 : 0) + (Math.floor(hash('quarter' + q.id) * 4) === quarter ? 0 : 50) + hash(seed + q.id); if (c < bc) { bc = c; best = q; } });
      if (!best) return null; had[best.id] = topics[best.topic] = answers[best.a[0]] = 1; return best;
    }).filter(Boolean);
  }

  /* ---------- the running order and the standings ---------- */
  function best(ev, r) { return Math.max.apply(null, ev.people.map(function (p) { return ev.right[r][p.id] || 0; })); }
  function result(ev, r, p) { var n = ev.right[r][p.id] || 0, b = best(ev, r), g = SPORT.grade(verdict(ev, r, p)); return { right: n, best: b, grade: g, mark: mark(n, b, g), trick: trick(ev, r, p) }; }
  // How the landing counts. On one phone, no tap is a late landing. Between phones, word that came too late, or never, counts as the plain clean landing everybody saw;
  // somebody who simply did not tap says so (null), and that is a late one.
  function verdict(ev, r, p) { var e = ev.tap[r][p.id], q; if (!ev.lead) return e === undefined ? null : e; if (e === undefined) return SPORT.QUIET; if (!ev.at[r][p.id]) return e; q = round(ev, r).slots.filter(function (s) { return s.p.id === p.id; })[0]; return q.late ? SPORT.QUIET : e; }
  // the totals after some of the jumps of round r (jumped: their ids; only: leave out the others). Equal totals share a place; nothing breaks a tie.
  function table(ev, r, jumped, only) {
    var L = ev.people.map(function (p) { var o = { p: p, marks: [], total: 0, jumped: jumped.indexOf(p.id) >= 0 }, i; for (i = 0; i < r; i++) o.marks.push(result(ev, i, p).mark); if (o.jumped) o.marks.push(result(ev, r, p).mark); o.marks.forEach(function (m) { o.total += m; }); return o; }).filter(function (o) { return only ? o.jumped : o.marks.length; });
    L.sort(function (a, b) { return b.total - a.total || draw(ev, a.p) - draw(ev, b.p); }); L.forEach(function (o) { o.place = 1 + L.filter(function (q) { return q.total > o.total; }).length; o.tied = L.some(function (q) { return q !== o && q.total === o.total; }); }); return L;
  }
  function draw(ev, p) { return hash(ev.seed + 'draw' + p.id); }
  function ids(ev) { return ev.people.map(function (p) { return p.id; }); }
  // the first round by a draw; after that the leader goes last
  function order(ev, r) { return r ? table(ev, r - 1, ids(ev)).reverse().map(function (o) { return o.p; }) : ev.people.slice().sort(function (a, b) { return draw(ev, a) - draw(ev, b); }); }

  /* ---------- seeing it again ----------
     The sport says what mattered in a jump, best first. The short replay is the first of those, held for the time the judges need anyway; it never adds any.
     The full one, only when somebody asks, is the best two, in the order they happened, given 6 to 8.5 seconds.
     Chosen as an editor would: a tumble, a hand in the snow, a near thing, a perfect landing, a spectacular twist. An ordinary jump passes without one, and so
     does a third of the same kind running. The more people, the rarer it has to be. */
  var WORTH = [2.9, 3.9];                // how remarkable a moment must be, with four people or fewer, and with eight
  function brief(j, room, n, before) {
    var m = SPORT.moments(j)[0], bar = lerp(WORTH[0], WORTH[1], clamp((n - 4) / 4, 0, 1)); if (before[0] === m.what && before[1] === m.what) return []; if (m.weight < bar) return []; m = Object.assign({}, m); var over = (m.long - room) * m.rate;
    if (over > 0) { m.from += over * m.mid; m.to -= over * (1 - m.mid); } else m.rate = Math.max(0.5, (m.to - m.from) / room); m.long = (m.to - m.from) / m.rate; return run([m]);
  }
  function full(j) { var L = SPORT.moments(j).slice(0, 2), t = 0, k; L.forEach(function (m) { t += m.long; }); k = clamp(t, 6, 8.5) / t; L.forEach(function (m) { var r = clamp(m.rate / k, 0.45, 1); m.long = (m.to - m.from) / r; m.rate = r; }); return run(L.sort(function (a, b) { return a.from - b.from; })); }
  function run(L) { var t = 0; L.forEach(function (m) { m.at = t; t += m.long; }); L.long = t; return L; }
  function cut(L, t) { if (!L.length || t < 0 || t >= L.long) return null; var i = L.length - 1; while (L[i].at > t) i--; return { m: L[i], i: i, t: L[i].from + (t - L[i].at) * L[i].rate, u: (t - L[i].at) / L[i].long }; }

  /* ---------- the programme: what is on, and since when. Seconds ----------
     More people, a quicker pace: the pauses give way, never the jump itself. No landing changes how long anything takes; only asking for a replay does.
     hush: poised, before the push. coast: after the snow, live. think: the judges; show: the judges when there is a short replay to fill the time. Then the cards, one by one, and a moment to read them.
     Between phones the jumper's own phone runs LEAD seconds ahead of the show, so that the tap is felt at once and still reaches everybody before they see the snow.
     The hush is as long as that needs. LEAD is one number, and the scoreboard sends it. */
  var HEAR = 1.5, ASKBY = 1.3, ENCORES = 3;        // a tap counts if the scoreboard has it this long after the snow; a replay fits in the turn if it was asked for this long before the end of it; and how many may wait for the end of the round
  function pace(n, lead) { var k = clamp((n - 4) / 4, 0, 1); return { ready: 3.6, gather: lerp(7, 6, k), hush: lead ? lead + 0.1 : lerp(1.15, 0.9, k), coast: 1.0, think: lerp(1.2, 0.75, k), show: 1.9, gap: 0.22, read: 1.25, table: lerp(5.5, 6.5, k) }; }
  function round(ev, r) {                              // laid out once the round's answers are in, and again whenever a landing or a request arrives
    var key = '', i; for (i = 0; i <= r; i++) key += JSON.stringify([ev.go[i], ev.right[i], ev.tap[i], ev.at[i], ev.again[i]]); var old = (ev.shows = ev.shows || [])[r]; if (old && old.key === key) return old;
    var n = ev.people.length, lead = ev.lead || 0, P = pace(n, lead), t = P.gather, S = ev.shows[r] = { key: key, pace: P, order: order(ev, r), slots: [], encore: [] }, before = [], late = [];
    S.order.forEach(function (p, i) {
      var had = old && old.slots.filter(function (q) { return q.p.id === p.id; })[0], what = trick(ev, r, p), j = had && had.trick === what ? had.jump : new SPORT.Jump({ trick: what, seed: Math.floor(hash(ev.seed + r + p.id) * 1e6), wait: P.hush });
      var e = ev.tap[r][p.id], at = ev.at[r][p.id], ask = ev.again[r][p.id], snow = ev.go[r] + (t + j.touch) * 1000, q = { p: p, i: i, from: t, jump: j, trick: what, again: null, late: !!lead && at !== undefined && at > snow + HEAR * 1000 }, m;
      if (q.late) e = SPORT.QUIET; j.quiet = !!lead && e === undefined && p.id !== ev.me; if (typeof e === 'number') { if (!(j.told && j.err === e)) j.land(e); } else if (j.told) { j.told = false; j.err = null; j.snow = null; }
      q.brief = (typeof e === 'number' || e === null) && (at === undefined || at <= snow) ? brief(j, P.show - 0.1, n, before) : []; before = [q.brief.length ? q.brief[0].what : '', before[0]];
      q.cards = j.touch + P.coast + (q.brief.length ? P.show : P.think); q.plain = q.long = q.cards + 2 * P.gap + 0.4 + P.read; q.askBy = lead ? q.plain - (i < n - 1 ? ASKBY : 0.8) : q.plain - 0.05;
      if (ask !== undefined) { if (ask <= ev.go[r] + (t + q.askBy) * 1000) { q.again = full(j); q.askAt = q.plain; q.over = q.askAt + q.again.long; q.long = q.over + 0.4; } else late.push([ask, q]); } S.slots.push(q); t += q.long;
    });
    late.sort(function (a, b) { return a[0] - b[0]; }).slice(0, ENCORES).forEach(function (L) { var reel = full(L[1].jump); S.encore.push({ slot: L[1], reel: reel, from: t }); t += reel.long + 0.5; });      // asked for too late for its own turn: shown at the end of the round, before the standings
    S.tableAt = t; S.long = t + P.table; return S;
  }
  // me: whose phone this is, when several play together. Their own jump runs ahead of the show; then they see it land again with everybody else (mirror).
  function where(ev, now, me) {
    var t0 = ev.startAt, r, P = pace(ev.people.length, ev.lead), t = (now - t0) / 1000; if (t < P.ready) return { phase: 'ready', r: 0, t: t, left: P.ready - t }; t0 += P.ready * 1000;
    for (r = 0; r < ev.rounds; r++) {
      if (!ev.go[r] || now < ev.go[r]) return { phase: 'sprint', r: r, t: (now - t0) / 1000, t0: t0 };
      var S = round(ev, r), k, q, own; t = (now - ev.go[r]) / 1000;
      if (ev.lead && me) { q = S.slots.filter(function (s) { return s.p.id === me; })[0]; own = q && t - q.from; if (q && own > P.hush - 0.5 - ev.lead && own < q.jump.touch + P.coast) { var ahead = own < q.jump.touch - ev.lead + 1.35; return Object.assign(scene(q, ahead ? own + ev.lead : own, P), { phase: 'jump', r: r, slot: q, show: S, live: ahead, mirror: !ahead, replay: null }); } }
      if (t < P.gather) return { phase: 'gather', r: r, t: t, u: t / P.gather, show: S };
      k = S.slots.length - 1; q = S.slots[k]; if (t < q.from + q.long) { while (S.slots[k].from > t) k--; return Object.assign({ phase: 'jump', r: r, slot: S.slots[k], show: S }, scene(S.slots[k], t - S.slots[k].from, P)); }
      if (t < S.tableAt) { k = S.encore.length - 1; while (S.encore[k].from > t) k--; q = S.encore[k]; return { phase: 'again', r: r, t: t - q.from, slot: q.slot, show: S, i: k, replay: cut(q.reel, Math.min(t - q.from, q.reel.long - 0.001)) }; }
      if (r === ev.rounds - 1) return { phase: 'medals', r: r, t: t - S.tableAt, show: S };
      if (t < S.long) return { phase: 'table', r: r, t: t - S.tableAt, show: S }; t0 = ev.go[r] + S.long * 1000;
    }
  }
  // inside one athlete's turn: live, or a replay, and how many cards are up
  function scene(q, t, P) {
    var c = cut(q.brief, t - q.jump.touch - P.coast), o = { t: t, up: t - q.cards, cards: t < q.cards ? 0 : Math.min(3, 1 + Math.floor((t - q.cards) / P.gap)), told: t > q.cards + 2 * P.gap + 0.35, replay: c, asked: false };
    if (q.again && t >= q.askAt && t < q.over && (c = cut(q.again, t - q.askAt))) { o.replay = c; o.asked = true; } return o;
  }
  function begin(o) { var n = o.rounds || ROUNDS, i, ev = { id: o.id, seed: String(o.seed), startAt: o.startAt, rounds: n, people: o.people, lead: o.lead || 0, me: o.me, go: [] }; ['right', 'tap', 'at', 'again'].forEach(function (k) { ev[k] = []; for (i = 0; i < n; i++) ev[k].push({}); }); return ev; }
  root.AerialRules = { ASKED: ASKED, SECS: SECS, ROUNDS: ROUNDS, LAND: LAND, mark: mark, cards: cards, form: form, tier: tier, trick: trick, deal: deal, begin: begin, best: best, result: result, table: table, ids: ids, order: order, brief: brief, full: full, cut: cut, pace: pace, round: round, where: where, hash: hash, verdict: verdict, HEAR: HEAR, ENCORES: ENCORES };
})(typeof window !== 'undefined' ? window : globalThis);
if (typeof module !== 'undefined') module.exports = globalThis.AerialRules;
