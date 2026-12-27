/* Olympics Dash, racing together: how a boat or a skier moves. No screen, no network: a position is worked out from answer times alone,
   so every phone that knows the same answers puts everybody in the same place.
   A right answer is one push. Between pushes you glide, slowing all the time until you are nearly standing still. The third right answer
   in a row is a surge. A wrong answer takes half the speed you have left and ends the run.
   No push may carry anyone past the line that moves at record pace, so nobody can finish inside the record.
   Biathlon is the skiing race with two stops. Your shots are kept like your answers: one whole number each, the time and how far from the
   middle it landed. Five shots and you are off again, faster the closer they were; every miss is a loop of 50 metres before the next lap. */
(function (root) {
  'use strict';
  var F = {                            // speeds are shares of record pace
    push: 0.75, top: 1.55,             // a right answer takes you this much of the way to this speed
    surge: 3.00,                       // the third in a row takes you straight to at least this speed
    tow: 1.00,                         // the help for whoever is behind: this much more speed in a push when a quarter of the course behind the record, never more than 1.8 times it. 0 for none
    rally: 2.5,                        // biathlon, after the range: how much more of that help a surge gets
    glide: 6,                          // seconds for a glide to lose about two thirds of its speed
    creep: 0.20,                       // the slowest you ever go
    start: 0.70,                       // everybody's first push, at the gun
    slip: 0.50                         // what a wrong answer leaves of your speed
  };
  var RUN = 3;
  var WORLDS = {
    summer: { metres: 2000, limit: 395.77 },   // 6:35.77, Oliver Zeidler, Olympic best, men's single sculls, Paris 2024 semifinal
    winter: { metres: 3000, limit: 370.86 },   // 6:10.86, Johannes Klaebo's 10 km freestyle gold-medal pace, Milano Cortina 2026 (20:36.2)
    biathlon: { metres: 3000, limit: 411.93, gates: [1000, 2000], stop: 12.5 }     // 6:51.93, Quentin Fillon Maillet's 10 km sprint gold-medal pace with no misses, Milano Cortina 2026 (22:53.1)
  };
  WORLDS.shoot = { metres: 20, limit: 60 };        // A TRIAL, to be deleted: shooting only, first to 20 targets
  var SHOTS = 5, LOOP = 50, AWAY = 1.2, FIRST = 2500, NEXT = 2200, EDGE = 250;       // FIRST, NEXT: the soonest a shot can come, ms, so five shots and the way out take at least `stop` seconds. EDGE: a hit is a shot code of 250 or less
  var EXIT = [0.8, 2.4];                       // speed leaving the range: with nothing near the middle, and how much more with every shot dead centre
  function code(t, far) { return Math.round(t) * 1000 + Math.min(999, Math.round(far * EDGE)); }       // far: 0 the middle, 1 the edge of the target
  function shot(x) { var r = x % 1000; return { t: Math.floor(x / 1000), hit: r <= EDGE, close: Math.max(0, 1 - r / EDGE) }; }
  // one glide starts at time t (seconds) and place d (metres) with speed v (metres a second), and never goes slower than c
  function far(g, s) { return g.d + g.c * s + (g.v - g.c) * F.glide * (1 - Math.exp(-s / F.glide)); }
  function fast(g, s) { return g.c + (g.v - g.c) * Math.exp(-s / F.glide); }
  // the quickest start of a glide that never reaches the record line, however long it lasts
  function held(room, v, c, V) {               // room: metres still behind that line
    if (v <= V) return v; if (room <= 0) return V;
    function over(u) { return (u - V) * F.glide - (V - c) * F.glide * Math.log((u - c) / (V - c)) > room; }
    if (!over(v)) return v; var lo = V, hi = v; for (var i = 0; i < 24; i++) { var m = (lo + hi) / 2; if (over(m)) hi = m; else lo = m; } return lo;
  }
  function begin(world) { var w = WORLDS[world], V = w.metres / (w.limit - (w.gates ? w.gates.length * w.stop : 0)) * 0.998, c = F.creep * V; return { world: world, stops: [], extra: 0, seg: [{ t: 0, d: 0, v: F.start * V, c: c, push: 0, run: 0, right: 0 }], metres: w.metres, end: w.metres, V: V }; }
  function lag(p, t, d) { return p.V * (t - p.stops.length * (WORLDS[p.world].stop || 0)) - (d - p.extra); }        // metres behind the record line, which stops to shoot too
  function slack(p, t, d) { return p.V * (t - p.stops.reduce(function (a, s) { return a + (s.out ? s.out - s.t : 0); }, 0)) - d; }        // the same for skiing alone: the help for those behind gives nothing back for slow shooting or misses, except in a surge: a long run of right answers can still save a bad shoot
  function add(p, x) {                 // x: milliseconds since the start, positive for a right answer, negative for a wrong one
    var g = p.seg[p.seg.length - 1], V = p.V, t = Math.abs(x) / 1000, s = Math.max(0, t - g.t), d = far(g, s), v = fast(g, s), run = x > 0 ? g.run + 1 : 0, big = run > 0 && run % RUN === 0, tow = F.tow * Math.min(1.8, (p.stops.length && big ? F.rally : 1) * Math.max(0, (big ? lag : slack)(p, t, d)) / (0.25 * p.metres));
    if (x > 0) { v += Math.max(0, (F.top + tow) * V - v) * F.push; if (big) v = Math.max(v, (F.surge + tow) * V); v = held(lag(p, t, d), v, g.c, V); } else v = Math.max(g.c, v * F.slip);
    p.seg.push({ t: t, d: d, v: v, c: g.c, push: x > 0 ? (big ? 2 : 1) : -1, run: run, right: g.right + (x > 0 ? 1 : 0) }); return p;
  }
  function reach(g, d) { var lo = 0, hi = (d - g.d) / g.c; for (var k = 0; k < 40; k++) { var m = (lo + hi) / 2; if (far(g, m) < d) lo = m; else hi = m; } return g.t + hi; }        // when this glide gets there
  // the trial: round after round of five shots, each with its own wind and distance. A place is the number of targets hit; the finish is the 20th
  function shootout(sh) {
    var p = { world: 'shoot', stops: [], extra: 0, seg: [{ t: 0, d: 0, v: 0, c: 0, push: 0, run: 0, right: 0 }], metres: 20, end: 20, V: 1, all: (sh || []).map(shot) }, t = 0, n = 0, mine, hits;
    do { mine = p.all.slice(n * SHOTS, (n + 1) * SHOTS); p.stops.push({ at: 0, t: t, shots: mine, pen: 0, out: 0 }); n++; if (mine.length === SHOTS) t = mine[SHOTS - 1].t / 1000 + 1.8; } while (mine.length === SHOTS);
    hits = p.all.filter(function (s) { return s.hit; }); p.F = hits.length >= 20 ? hits[19].t : Infinity; return p;
  }
  function plan(world, ev, sh) {
    if (world === 'shoot') return shootout(sh);
    var p = begin(world), w = WORLDS[world], i = 0; if (!w.gates) return ev.reduce(add, p); sh = sh || [];
    for (var n = 0; n < w.gates.length; n++) {
      var gate = w.gates[n] + p.extra, last, t, mine, stop; while (last = p.seg[p.seg.length - 1], t = reach(last, gate), i < ev.length && Math.abs(ev[i]) / 1000 < t) add(p, ev[i++]);
      p.seg.push({ t: t, d: gate, v: 0, c: 0, push: 0, run: last.run, right: last.right, stand: true }); mine = sh.slice(n * SHOTS, (n + 1) * SHOTS).map(shot); stop = { at: gate, t: t, shots: mine, pen: 0, out: 0 }; p.stops.push(stop);
      if (mine.length < SHOTS) { p.open = true; return p; }
      var near = mine.reduce(function (a, s) { return a + s.close; }, 0) / SHOTS, miss = mine.filter(function (s) { return !s.hit; }).length, go = Math.max(t, mine[SHOTS - 1].t / 1000 + AWAY), c = F.creep * p.V, room = lag(p, go, gate);
      stop.near = near; stop.miss = miss; stop.pen = miss * LOOP; stop.out = go; p.extra += stop.pen; p.end += stop.pen;
      p.seg.push({ t: go, d: gate, v: held(room + stop.pen, (EXIT[0] + EXIT[1] * near) * p.V, c, p.V), c: c, push: near >= 0.4 ? 2 : 1, run: last.run, right: last.right }); while (i < ev.length && Math.abs(ev[i]) / 1000 <= go) i++;
    }
    for (; i < ev.length; i++) add(p, ev[i]); return p;
  }
  // where that is on the course: at the range, going round the penalty loop, or somewhere along the trail
  function spot(p, ms) {
    if (p.world === 'shoot') { var r = 0; p.stops.forEach(function (s, i) { if (s.t * 1000 <= ms) r = i; }); return { d: p.all.filter(function (s) { return s.hit && s.t <= ms; }).length, stop: r, stand: ms >= 0, shots: p.stops[r].shots.filter(function (s) { return s.t <= ms; }).length }; }
    var g = glide(p, Math.max(0, ms)), d = ms <= 0 ? 0 : far(g, ms / 1000 - g.t), extra = 0;
    for (var n = 0; n < p.stops.length; n++) {
      var s = p.stops[n], gate = s.at - extra; if (d < s.at) break;
      if (g.stand && g.d === s.at) { var k = s.shots.filter(function (q) { return q.t <= ms; }).length; return { d: gate + 0.001 * k, stop: n, stand: true, shots: k }; }
      if (d < s.at + s.pen) return { d: gate + 0.01 + 0.04 * (d - s.at) / s.pen, stop: n, loop: (d - s.at) / LOOP, loops: s.miss }; extra += s.pen;
    }
    return { d: d - extra, stop: n };
  }
  function line(world, ms) { var w = WORLDS[world], t = ms / 1000, V = w.metres / (w.limit - (w.gates ? w.gates.length * w.stop : 0)); (w.gates || []).forEach(function (g) { var at = g / V, over = t - at; if (over > 0) t -= Math.min(over, w.stop); }); return V * t; }
  function glide(p, ms) { var i = p.seg.length - 1; while (i > 0 && p.seg[i].t * 1000 > ms) i--; return p.seg[i]; }
  function at(p, ms) { return spot(p, ms).d; }
  function speed(p, ms) { if (ms < 0) return 0; var g = glide(p, ms); return fast(g, ms / 1000 - g.t) / 1000; }        // metres per ms
  function state(p, ms) { var g = glide(p, Math.max(0, ms)); return { since: Math.max(0, ms / 1000 - g.t), push: g.push, run: g.run, right: g.right }; }        // push: 1 a stroke, 2 a surge, -1 a slip, 0 the start
  function finish(p) {                 // whole ms, rounded up: never a hair inside the truth
    if (p.world === 'shoot') return p.F;
    if (p.open) return Infinity; for (var i = p.seg.length - 1; i >= 0; i--) if (p.seg[i].d < p.end) return Math.ceil(reach(p.seg[i], p.end) * 1000);
    return 0;
  }
  // Which level the next question should be. An easy climb to begin with; after three right in a row, two hard ones in the next three;
  // after six, nothing but hard ones until the run ends. Whoever is `behind` (metres) gets it easier. No gaps given, no help.
  var CLIMB = [1, 1, 1, 2, 1, 2, 1, 2, 2], HARD = [3, 2, 3];
  function level(i, run, behind, gaps) { var l = run >= 2 * RUN ? 3 : run >= RUN ? HARD[run - RUN] : i < CLIMB.length ? CLIMB[i] : i % 3 ? 2 : 1; return Math.max(1, l - (gaps ? gaps.filter(function (g) { return behind > g; }).length : 0)); }
  var Pace = { WORLDS: WORLDS, F: F, RUN: RUN, begin: begin, add: add, plan: plan, at: at, speed: speed, state: state, finish: finish, level: level, spot: spot, line: line, code: code, shot: shot, SHOTS: SHOTS, LOOP: LOOP, FIRST: FIRST, NEXT: NEXT };
  if (typeof module !== 'undefined' && module.exports) module.exports = Pace; else root.Pace = Pace;
})(this);
