/* Olympics Dash, Aerials: the hill and the jump, as sums. Nothing is drawn here.
   A jump is worked out once from its plan; after that, everything (where the athlete is, how they are folded, the snow)
   is a plain function of the time since the start, so every phone that knows the plan and the landing shows the same jump.
   Metres and seconds. x runs down the hill to the right, y is up, z goes away from the viewer. The lip of the ramp is 0, 0. */
(function (root) {
  'use strict';
  var G = 9.81, D = Math.PI / 180, TAU = Math.PI * 2, B = 2.05;            // B: a body height, drawn a little larger than life so it reads on a phone
  function lerp(a, b, t) { return a + (b - a) * t; }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function smooth(t) { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }
  function rng(seed) { var a = seed >>> 0; return function () { a = (a + 0x6D2B79F5) | 0; var t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

  /* ---------- the hill: two paths, up to the lip and from the table down to the finish ---------- */
  var SHOW = 1.6, EASE = [0, 0.3, 0.75, 1.3], LATE = 0.34, SOON = 0.8, QUIET = 0.1, LIP = 62 * D, KR = 7, TABLE = -KR * (1 - Math.cos(LIP)), FALL = 37 * D, STOPX = 46.4, GATE = 4.2;
  function path(x, y, a, legs) {                     // legs: [length] straight on, or [radius, turn to this angle]
    var P = [{ s: 0, x: x, y: y, a: a }], s = 0, h = 0.05;
    legs.forEach(function (l) {
      var turn = l.length > 1, len = turn ? Math.abs(l[1] - a) * l[0] : l[0], n = Math.max(1, Math.round(len / h)), d = len / n, da = turn ? (l[1] - a) / n : 0;
      for (var i = 0; i < n; i++) { a += da / 2; x += Math.cos(a) * d; y += Math.sin(a) * d; a += da / 2; s += d; P.push({ s: s, x: x, y: y, a: a }); }
    }); return P;
  }
  function at(P, k, v) {                             // look along a path by distance ('s') or by position ('x')
    var lo = 0, hi = P.length - 1, m; if (v <= P[0][k]) return P[0]; if (v >= P[hi][k]) return P[hi];
    while (hi - lo > 1) { m = (lo + hi) >> 1; if (P[m][k] > v) hi = m; else lo = m; }
    var a = P[lo], b = P[hi], t = (v - a[k]) / (b[k] - a[k]); return { s: lerp(a.s, b.s, t), x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t), a: lerp(a.a, b.a, t) };
  }
  var UP = path(0, 0, 0, [[5], [5, -30 * D], [14], [9, 0], [4.5], [KR, LIP]]), end = UP[UP.length - 1];
  (function () { var ex = end.x, ey = end.y; UP.forEach(function (p) { p.x -= ex; p.y -= ey; }); })();
  var DOWN = path(0.5, TABLE, 0, [[3.2], [7, -FALL], [21], [24, 0], [30]]), SLOPE = 5 + 5 * 30 * D + 14;      // where the run flattens out
  var hill = { up: UP, down: DOWN, lip: LIP, table: TABLE, fall: FALL, lipS: end.s, foot: end.s - KR * LIP, gate: GATE, stop: STOPX, on: function (x) { return at(DOWN, 'x', x); }, before: function (x) { return at(UP, 'x', x); }, along: function (s) { return at(UP, 's', s); } };

  /* ---------- the body: a small jointed figure in its own axes (f forward, u up through the head, r to the side) ----------
     hf, kf: how far hip and knee are bent; lean: how far the body leans forward of square to the skis; ab: legs apart;
     e, a, k: each arm swung forward, out to the side, elbow bent; hd: head forward. Degrees. 0 is the far side, 1 the near side. sk: how far the skis follow the shins (1) rather than staying square to the body (0) */
  var KEYS = ['hf0', 'hf1', 'kf0', 'kf1', 'lean', 'ab', 'e0', 'e1', 'a0', 'a1', 'k0', 'k1', 'hd', 'sk'];
  function P(hf, kf, lean, ab, e, a, k, hd, more) { var p = { hf0: hf, hf1: hf, kf0: kf, kf1: kf, lean: lean, ab: ab, e0: e, e1: e, a0: a, a1: a, k0: k, k1: k, hd: hd, sk: 0 }; for (var i in more) p[i] = more[i]; return p; }
  var POSE = {
    ready: P(26, 40, 12, 2, 32, 22, 40, 6), push: P(62, 58, 38, 2, -30, 16, 18, 6), tuck: P(106, 84, 56, 2, 74, 6, 74, -34), stand: P(52, 62, 22, 2, 52, 30, 30, -4), nerves: P(60, 74, 24, 2, 62, 58, 22, -2),
    press: P(66, 66, 26, 2, 30, 14, 30, -8), reach: P(-5, 3, 1, 1, 168, 8, 8, -14), reachShy: P(18, 22, 30, 2, 118, 34, 20, -6),
    lay: P(-20, 4, -4, 1, 128, 46, 3, -30), wrap: P(10, 14, 0, 0.5, 44, 4, 122, 6), show: P(-4, 2, 0, 2, 70, 80, 3, -8), knees: P(122, 128, 4, 3, 64, 10, 62, 16), pike: P(112, 5, 14, 1, 74, 6, 4, 22),
    cue0: P(2, 4, 0, 1, 172, 8, 4, 2, { e0: 26, a0: 30, k0: 84 }), cue1: P(2, 4, 0, 1, 26, 30, 84, 2, { e0: 172, a0: 8, k0: 4 }),        // one arm thrown down across the body, the other still high: that is what starts a twist
    open: P(6, 2, 4, 2, 128, 52, 6, 14), meet: P(24, 42, -8, 2.5, 70, 50, 16, 8),
    daffy: P(0, 0, 6, 2, 70, 74, 10, 4, { hf0: -46, kf0: 26, hf1: 62, kf1: 4 }), eagle: P(14, 2, 6, 46, 150, 52, 4, -6), scratch: P(-10, 104, -8, 4, 158, 30, 10, -14, { sk: 0.9 }), kosak: P(84, 4, 30, 46, 62, 4, 4, 10), tail: P(20, 112, 6, 3, -58, 14, 2, 8, { e0: 150, a0: 40, k0: 6, sk: 0.85 }), heli: P(4, 8, 0, 9, 60, 88, 4, 0),
    stuck: P(98, 106, 26, 6, 98, 12, 2, -14, { e1: -84 }), lift: P(30, 40, 6, 4, 150, 40, 4, 4, { hf1: 96, kf1: 18, e1: -70 }), sag: P(134, 116, 46, 12, 120, 40, 6, -20), dab: P(118, 112, 40, 8, 150, 30, 6, -6, { e1: -64, a1: 14, k1: 2 }),
    sink: P(98, 104, 34, 4, 62, 60, 22, -8), rise: P(38, 50, 14, 3, 48, 64, 14, -2), cheer: P(8, 14, 2, 3, 158, 24, 12, -10), shrug: P(16, 26, 4, 3, 24, 34, 78, 14),
    sit: P(88, 12, 88, 9, -26, 24, 6, 6), wave: P(88, 12, 88, 9, -26, 24, 6, -2, { e1: 160, a1: 18, k1: 18 }), ball: P(96, 92, 20, 14, 80, 62, 40, 24)
  };
  function mix(a, b, t) { var o = {}, i, k; for (i = 0; i < KEYS.length; i++) { k = KEYS[i]; o[k] = a[k] + (b[k] - a[k]) * t; } return o; }
  function keys(list, t) {                           // list: [time, pose]; eases from one to the next
    if (t <= list[0][0]) return list[0][1];
    for (var i = 1; i < list.length; i++) if (t < list[i][0]) return mix(list[i - 1][1], list[i][1], smooth((t - list[i - 1][0]) / (list[i][0] - list[i - 1][0])));
    return list[list.length - 1][1];
  }
  var THIGH = 0.235, SHIN = 0.235, SOLE = 0.05, SPINE = 0.345, UPPER = 0.185, FORE = 0.175;
  function joints(p) {                               // every joint as [f, u, r], from the hips, in body heights
    var J = { hip: [0, 0, 0], sho: [0, SPINE, 0] }, i, s, h, c, q, e, a, l = p.lean * D, sum = [0, 0], M = 0, I = 0, parts, split = clamp(Math.abs(p.hf0 - p.hf1) / 60, 0, 1) * 0.8;
    for (i = 0; i < 2; i++) {
      s = i ? 1 : -1; h = p['hf' + i] * D; q = h - p['kf' + i] * D; c = p.ab * D;
      var kn = J['knee' + i] = [Math.sin(h) * Math.cos(c) * THIGH, -Math.cos(h) * Math.cos(c) * THIGH, s * (0.045 + Math.sin(c) * THIGH)];
      var an = J['ank' + i] = [kn[0] + Math.sin(q) * Math.cos(c) * SHIN, kn[1] - Math.cos(q) * Math.cos(c) * SHIN, kn[2] + s * Math.sin(c) * SHIN];
      var pitch = J['pitch' + i] = lerp(l, q, Math.max(split, p.sk));                 // the ski's own angle; it follows the shin when the legs are scissored
      J['sole' + i] = [an[0] + Math.sin(pitch) * SOLE, an[1] - Math.cos(pitch) * SOLE, an[2]];
      e = p['e' + i] * D; a = p['a' + i] * D; J['sh' + i] = [0, SPINE - 0.012, s * 0.088];
      var el = J['elb' + i] = [Math.sin(e) * Math.cos(a) * UPPER, SPINE - 0.012 - Math.cos(e) * Math.cos(a) * UPPER, s * (0.088 + Math.sin(a) * UPPER)];
      e += p['k' + i] * D; a *= 0.86; J['hand' + i] = [el[0] + Math.sin(e) * Math.cos(a) * FORE, el[1] - Math.cos(e) * Math.cos(a) * FORE, el[2] + s * Math.sin(a) * FORE - s * 0.0009 * p['k' + i] * Math.cos(a)];
    }
    h = p.hd * D; J.head = [Math.sin(h) * 0.155 + 0.02, SPINE + Math.cos(h) * 0.155, 0]; J.tip = h;
    parts = [[J.sho, 0.20], [J.hip, 0.23], [J.head, 0.08]];           // mass, and a ski's own resistance to turning
    for (i = 0; i < 2; i++) parts.push([J['knee' + i], 0.085], [J['ank' + i], 0.05], [J['sole' + i], 0.06, 0.085], [J['elb' + i], 0.03], [J['hand' + i], 0.02]);
    parts.forEach(function (m) { M += m[1]; sum[0] += m[0][0] * m[1]; sum[1] += m[0][1] * m[1]; }); J.com = [sum[0] / M, sum[1] / M, 0];
    parts.forEach(function (m) { var x = m[0][0] - J.com[0], y = m[0][1] - J.com[1]; I += m[1] * (x * x + y * y + (m[2] || 0)); }); J.I = I / M;
    J.sole = [(J.sole0[0] + J.sole1[0]) / 2, (J.sole0[1] + J.sole1[1]) / 2, 0]; return J;
  }
  function turn(phi, v) { var c = Math.cos(phi), s = Math.sin(phi); return [v[0] * c - v[1] * s, v[0] * s + v[1] * c]; }        // from the body's axes to the hill's, no twist

  /* ---------- the jumps ----------
     Every flip goes backwards, as it does in the sport. What changes is what happens in each one: L laid out, arms wide, quiet; T tucked; P piked;
     F a full twist, D two (a double full), R three (a triple full: with a full either side, the Hurricane). A straight jump has a hold instead. v: speed at the lip */
  var NAME = { L: 'lay', T: 'tuck', P: 'pike', F: 'full', D: 'double full', R: 'triple full' }, TWISTS = { F: 1, D: 2, R: 3 }, TRICKS = {};
  [['daffy', 'Daffy', 0], ['eagle', 'Spread eagle', 62], ['scratch', 'Backscratcher', 0], ['kosak', 'Kosak', 48], ['tail', 'Tail grab', -34]].forEach(function (h) { TRICKS[h[0]] = { say: h[1], flips: 0, hold: h[0], v: 9.4, face: h[2] }; });
  TRICKS.heli = { say: 'Helicopter', flips: 0, hold: 'heli', v: 10.4, turns: [[0.03, 0.74, 1]] };
  [[10.4, 'T'], [11.1, 'L'], [11.6, 'F TT'], [12.4, 'LT TL'], [12.9, 'LF FL TF'], [13.3, 'FF LD DL'], [13.8, 'FD DF LTF'], [14.3, 'LFF FTF LDL'], [14.9, 'FRF DFF LRF']].forEach(function (g) {
    g[1].split(' ').forEach(function (c) {
      var n = c.length, say = c.split('').map(function (l) { return NAME[l]; }).join(', '), turns = [];
      c.split('').forEach(function (l, i) {                       // a single full is a snap and then a pause; a double fills the whole flip; the first starts straight off the ramp
        if (!TWISTS[l]) return; var last = i === n - 1, w = l === 'F' ? last ? [0.02, 0.60] : i ? [0.14, 0.78] : [0.07, 0.70] : l === 'D' ? last ? [-0.10, 0.63] : [0.05, 0.97] : [-0.03, 1.0]; turns.push([(i + w[0]) / n, (i + w[1]) / n, TWISTS[l]]);
      });
      TRICKS['b' + c] = { say: n === 1 ? { T: 'Back tuck', P: 'Back pike', L: 'Back layout', F: 'Back full' }[c] : say.charAt(0).toUpperCase() + say.slice(1), flips: n, code: c, v: g[0], turns: turns };
    });
  });
  function openAt(k) { return k.flips ? 0.42 / (k.flips - 0.28) : 0.26; }       // the opening takes the last 150 degrees, however many turns came before
  function track(k) {
    var OPEN = openAt(k), n = k.flips, L = [], i;
    if (!n) { L.push([0, POSE.reach]); if (k.turns) L.push([0.05, POSE.cue0], [0.18, POSE[k.hold]], [0.60, POSE[k.hold]]); else L.push([0.28, POSE[k.hold]], [0.58, POSE[k.hold]]); }
    else {
      L.push([0, POSE.reach]);
      for (i = 0; i < n; i++) {
        var c = k.code[i], last = i === n - 1, w = null, s, a, b; k.turns.forEach(function (q) { if (Math.abs(q[0] * n - i) < 0.3) w = q; });
        if (w) { a = Math.max(w[0] + 0.03 / n, 0.06 / n); L.push([a, POSE['cue' + i % 2]], [a + 0.15 / n, POSE.wrap], [w[1] - 0.14 / n, POSE.wrap]); if (!last) L.push([w[1] + 0.01 / n, POSE.show]); }
        else {
          s = POSE[c === 'L' ? 'lay' : c === 'T' ? 'knees' : 'pike']; a = (i + (c === 'L' ? 0.16 : 0.26)) / n; b = last ? 1 - OPEN * 0.92 : (i + (c === 'L' ? 0.88 : 0.76)) / n; L.push([a, s], [Math.max(a + 0.02, b), s]);
          if (!last && c !== 'L') L.push([(i + 0.98) / n, POSE.show]);
        }
      }
    }
    L.push([1 - OPEN * 0.62, POSE.open], [1 - OPEN * 0.30, POSE.open], [1, POSE.meet]); return L.sort(function (a, b) { return a[0] - b[0]; });
  }
  function poseAt(k, p) { if (!k.track) k.track = track(k); return keys(k.track, p); }                       // p: share of the whole turn already made
  function ramp(t) { var e = 0.16, k = 1 / (1 - e); t = clamp(t, 0, 1); return t < e ? k * t * t / (2 * e) : t > 1 - e ? 1 - k * (1 - t) * (1 - t) / (2 * e) : k * (t - e / 2); }          // starts and stops softly, steady between
  function twistAt(k, p) { var w = k.face ? k.face / 360 * smooth(p / 0.26) * (1 - smooth((p - 0.56) / 0.26)) : 0; (k.turns || []).forEach(function (q) { w += q[2] * ramp((p - q[0]) / (q[1] - q[0])); }); return w * TAU; }
  // A body cannot twist in the air without leaning out of its flip, and the faster it twists the farther it leans. From this body's own resistance to
  // turning, skis on and arms in (about 6.7 to 1), that is some 17 degrees for a quick full, 22 for a double and 32 for a triple.
  function tiltAt(k, p) { var a = 0; (k.turns || []).forEach(function (q) { var len = (q[1] - q[0]) * Math.max(1, k.flips), lean = Math.asin(Math.min(0.62, q[2] / len / 5.7)) * (k.flips ? 1 : 0.4), u = (p - q[0]) / (q[1] - q[0]); a += lean * smooth(u / 0.20) * (1 - smooth((u - 0.80) / 0.22)); }); return a; }

  /* ---------- the landing ----------
     err: the tap, in seconds early (minus) or late (plus). Early sinks too soon and sits back; late lands stiff and is thrown forward. */
  var GRADES = [{ id: 'perfect', say: 'Perfect landing', in: 0.085 }, { id: 'clean', say: 'Clean landing', in: 0.16 }, { id: 'good', say: 'Good landing', in: 0.26 }, { id: 'deep', say: 'Held on to it', in: 0.38 }, { id: 'hand', say: 'Hand down', in: 0.56 }, { id: 'fall', say: 'Down in the powder', in: 1e9 }];
  // there is less time after the snow than before it, so a late tap is judged on a shorter rule; dead on is the same width either way
  function grade(err) { if (err === null || err === undefined || err > LATE) return 5; var a = err > 0.085 ? 0.085 + (err - 0.085) * 0.475 / (LATE - 0.085) : Math.abs(err), i = 0; while (a > GRADES[i].in) i++; return i; }

  function Jump(plan) {
    var self = this, k = this.trick = Object.assign({}, typeof plan.trick === 'string' ? TRICKS[plan.trick] : plan.trick), v = k.v, i, n, h = 1 / 240, s, w, t;
    k.track = null; this.plan = plan; this.wait = plan.wait === undefined ? 1.3 : plan.wait; this.seed = plan.seed || 1; this.err = null; this.told = false; this.quiet = false; this.heard = 0; this.h = h; this.vLip = v;
    // the run: down the slope to the speed this jump needs and no more, across the flat, then the curve of the ramp, paid for in speed
    var enter = Math.sqrt(v * v + 2 * G * -TABLE), S0 = GATE, S1 = SLOPE, S2 = hill.foot, a = 10.5, top = enter * 1.02;
    this.brakes = enter < 13.5; this.run = [{ t: 0, s: S0, v: 0 }]; s = S0; w = 2.8; t = 0;
    while (s < hill.lipS) {
      if (s < S1) w += a * h * clamp((top - w) / 1.5, 0, 1); else if (s < S2) { if (!this.t1) { this.t1 = t; this.v1 = w; } w = lerp(this.v1, enter, smooth((s - S1) / (S2 - S1))); } else { if (!this.t2) this.t2 = t; w = Math.sqrt(Math.max(1, enter * enter - 2 * G * (at(UP, 's', s).y - TABLE))); }
      s += w * h; t += h; this.run.push({ t: t, s: s, v: w });
    }
    this.runs = t;
    // the flight: one throw, one gravity
    var p0 = poseAt(k, 0), off = joints(p0), meet = joints(POSE.meet); this.phi0 = LIP - p0.lean * D; var f = turn(this.phi0, [off.com[0] - off.sole[0], off.com[1] - off.sole[1]]);
    this.c0 = [f[0] * B, f[1] * B]; this.v0 = [v * Math.cos(LIP), v * Math.sin(LIP)]; this.phiT = k.flips * TAU - FALL - POSE.meet.lean * D;
    var g = turn(this.phiT, [meet.sole[0] - meet.com[0], meet.sole[1] - meet.com[1]]), above = function (t) { var c = self.com(t); return c[1] + g[1] * B - at(DOWN, 'x', c[0] + g[0] * B).y; }, lo = this.v0[1] / G, hi = 8;
    for (i = 0; i < 50; i++) { t = (lo + hi) / 2; if (above(t) > 0) lo = t; else hi = t; }
    this.air = lo; this.apex = this.v0[1] / G; this.high = this.com(this.apex)[1];
    // the turning: momentum is kept, so the time spent on each part of the turn goes as the body's resistance there. Tucked is quick; opened out is slow.
    // The difference is drawn larger than life (SHOW), and most of all in the opening before the snow (EASE, for one, two and three turns), so that everybody can see it coming.
    n = 400; var tab = [0], In = [], tot = 0; for (i = 0; i <= n; i++) In.push(Math.pow(joints(poseAt(k, i / n)).I / 0.12, SHOW) * (1 + EASE[k.flips] * smooth((i / n - 1 + openAt(k)) / openAt(k) / 0.55))); for (i = 1; i <= n; i++) { tot += (In[i] + In[i - 1]) / 2; tab.push(tot); }
    this.turned = tab.map(function (q) { return q / tot * self.air; }); this.L = (this.phiT - this.phi0) * (tot / n) / this.air;
    // time runs a little slowly over the top of a very high jump, and is true again long before the snow
    var slow = clamp((this.high - 6.2) / 2.6, 0, 1) * 0.32, T0 = this.wait + this.runs; this.clock = [0]; t = 0;
    while (t < T0 + this.air + 14) { var u = t - T0 - this.apex; t += h * (1 - slow * Math.exp(-Math.pow(u / 0.34, 2))); this.clock.push(t); }
    // after the snow: on down the slope, then a long brake to the same place for everybody
    var c = this.com(this.air), hit = this.hit = at(DOWN, 'x', c[0] + g[0] * B), vy = this.v0[1] - G * this.air, stopS = at(DOWN, 'x', STOPX).s, br = null;
    this.vDown = -vy; w = this.vOut = this.v0[0] * Math.cos(FALL) - vy * Math.sin(FALL); s = hit.s; t = 0; this.out = [{ t: 0, s: s, v: w }];
    while (t < 12 && w > 0) { var q = at(DOWN, 's', s); if (q.a < -0.30) w += G * Math.sin(-q.a) * 0.5 * h; else { if (br === null) br = w * w / 2 / Math.max(6, stopS - s); w = Math.max(0, w - br * h); } s += w * h; t += h; this.out.push({ t: t, s: s, v: w }); }
    this.rest = t; this.touch = this.show(T0 + this.air); this.lift = this.show(T0); this.over = this.touch + this.rest + 1.8; this.snow = null;
  }
  var J = Jump.prototype;
  J.time = function (shown) { var i = clamp(shown / this.h, 0, this.clock.length - 1.001), j = Math.floor(i); return lerp(this.clock[j], this.clock[j + 1], i - j); };                 // time in the jump at this moment of the show
  J.show = function (t) { var lo = 0, hi = this.clock.length - 1, m; while (hi - lo > 1) { m = (lo + hi) >> 1; if (this.clock[m] > t) hi = m; else lo = m; } return (lo + (t - this.clock[lo]) / (this.clock[hi] - this.clock[lo])) * this.h; };
  J.com = function (t) { return [this.c0[0] + this.v0[0] * t, this.c0[1] + this.v0[1] * t - G * t * t / 2]; };
  J.land = function (err) { this.err = err; this.told = true; this.snow = null; return grade(err); };
  // a tap while they are still high in the air is nerves, not an answer, and costs nothing; and only the first answer counts
  J.tap = function (shown) { return this.told || shown < this.touch - SOON || shown > this.touch + LATE ? null : this.land(shown - this.touch); };
  J.grade = function () { return grade(this.told ? this.err : null); };
  function row(tab, t) { var i = clamp(t / (tab[1].t - tab[0].t), 0, tab.length - 1.001), j = Math.floor(i), a = tab[j], b = tab[j + 1]; return { s: lerp(a.s, b.s, i - j), v: lerp(a.v, b.v, i - j) }; }
  function stood(Q, s, pose, extra, plant) {                // standing on the snow at this place along a path
    var g = at(Q, 's', s), N = joints(pose), phi = g.a - pose.lean * D + (extra || 0), o = turn(phi, plant === 0 ? N.sole0 : N.sole); return { x: g.x - o[0] * B, y: g.y - o[1] * B, phi: phi, psi: 0, tilt: 0, pose: pose, J: N, ground: g };
  }

  // where everything is, `shown` seconds into the show
  J.at = function (shown) {
    var t = this.time(shown) - this.wait, k = this.trick, o, p, r;
    if (t < 0) { o = stood(UP, GATE, mix(POSE.ready, POSE.stand, 0.18 * (Math.sin(shown * 2.6) * 0.5 + 0.5) + 0.5 * smooth((t + 0.55) / 0.5))); o.phase = 'wait'; o.v = 0; }
    else if (t < this.runs) {
      r = row(this.run, t); var easy = this.brakes ? POSE.stand : POSE.tuck, fall = POSE.press;
      o = stood(UP, r.s, keys([[0, mix(POSE.ready, POSE.stand, 0.5)], [0.28, POSE.push], [0.62, POSE.stand], [1.15, easy], [this.t1 - 0.15, easy], [this.t1 + 0.12, this.brakes ? POSE.nerves : POSE.stand], [this.t2 + 0.05, fall], [this.runs - 0.20, fall], [this.runs, poseAt(k, 0)]], t)); o.phase = 'run'; o.v = r.v;
    } else if (t < this.runs + this.air) {
      t -= this.runs; var T = this.turned, lo = 0, hi = T.length - 1, m; while (hi - lo > 1) { m = (lo + hi) >> 1; if (T[m] > t) hi = m; else lo = m; }
      p = (lo + (t - T[lo]) / (T[hi] - T[lo])) / (T.length - 1);
      var pose = poseAt(k, p), soon = this.told && this.err < 0 ? smooth((shown - this.touch - this.err) / 0.3) * clamp(-this.err * 2.2, 0, 0.8) : 0; if (soon) pose = mix(pose, POSE.sink, soon);
      var c = this.com(t), N = joints(pose); o = { phi: lerp(this.phi0, this.phiT, p), psi: twistAt(k, p), tilt: tiltAt(k, p), pose: pose, J: N, phase: 'air', p: p, com: c, v: Math.hypot(this.v0[0], this.v0[1] - G * t) };
      var q = turn(o.phi, N.com); o.x = c[0] - q[0] * B; o.y = c[1] - q[1] * B;
    } else o = this.after(t - this.runs - this.air);
    o.t = t; return o;
  };
  // quiet: this is somebody else's jump, and word of their landing has not come. They stand it up plainly, down and up and nothing more, which any landing but a
  // fall can still turn into. heard: how long after the snow word did come (0: in time, as it nearly always is).
  J.after = function (t) {
    if (!this.told && this.quiet) return this.ride(t, QUIET, 1); if (this.told && this.heard > 0.1) { if (t < this.heard) return this.ride(t, QUIET, 1); if (t < this.heard + 0.35) return blend(this.ride(t, QUIET, 1), this.truth(t), smooth((t - this.heard) / 0.35)); }
    return this.truth(t);
  };
  J.truth = function (t) {
    var err = this.told ? this.err : null, g = grade(err); if (err !== null && err < 0) return g === 5 ? this.fall(t, t, true) : this.ride(t, err, g);
    var held = this.ride(t, Math.min(0.05 + t, LATE), 3);                  // no tap yet, but it may still come: stiff-legged, tipping further forward all the time
    if (g === 5) return t < LATE ? held : blend(held, this.fall(t, t - LATE + 0.12, false), smooth((t - LATE) / 0.18));
    return t < err ? held : blend(held, this.ride(t, err, g), smooth((t - err) / 0.15));
  };
  // Staying up. The five have to be told apart in half a second, from across a room:
  // perfect: deep and silent, then both arms go up at once. Clean: down and up, tall, the arms opening low. Good: a ski comes off the snow.
  // Held on to it: sitting back, the arms going round like a mill, one up while the other is down. Hand down: just that. full: how deep; hold: how long down there; up: how long to rise; tip: degrees off balance.
  var RIDE = [{ low: 'stuck', full: 1, hold: 0.16, up: 0.42, tip: 0 }, { low: 'sink', full: 0.78, hold: 0, up: 0.70, tip: 4 }, { low: 'sink', full: 0.62, hold: 0, up: 0.80, tip: 24 }, { low: 'sag', full: 1, hold: 0.60, up: 0.70, tip: 16 }, { low: 'dab', full: 1, hold: 0.62, up: 0.6, tip: 30 }];
  J.ride = function (t, err, g) {
    var back = err < 0, side = back ? -1 : 1, q = RIDE[g], r = row(this.out, t), from = back ? sunk(-err) : 0, plant = null, a, h;
    var sink = t < 0.20 ? lerp(from, q.full, Math.sin(t / 0.20 * Math.PI / 2)) : q.full * (1 - smooth((t - 0.20 - q.hold) / q.up)), pose = mix(mix(POSE.meet, POSE.rise, smooth(t / 0.7)), mix(POSE.sink, POSE[q.low], smooth(t / 0.16)), clamp(sink, 0, 1)), tip = -side * q.tip * D * smooth(t / 0.18) * (1 - smooth((t - 0.30 - q.hold) / 0.6));
    if (g === 0) { a = smooth((t - 0.24) / 0.30) * (1 - smooth((t - this.rest + 0.9) / 0.5)); pose = mix(pose, Object.assign({}, POSE.cheer, { e0: 146, e1: 214, a0: 16, a1: 16, k0: 4, k1: 4, hd: -10 }), a * (1 - 0.3 * clamp(sink, 0, 1))); }          // up tall at once, both arms wide: nobody has to ask
    if (g === 1) { a = smooth((t - 0.26) / 0.34) * (1 - smooth((t - this.rest + 0.9) / 0.5)); pose = mix(pose, Object.assign({}, POSE.cheer, { lean: 3, e0: 58, e1: -52, a0: 20, a1: 20, k0: 4, k1: 4, hd: -6 }), a * (1 - 0.3 * clamp(sink, 0, 1))); }
    if (g === 2) { h = smooth((t - 0.06) / 0.18) * (1 - smooth((t - 0.66) / 0.34)); pose = mix(pose, POSE.lift, h); tip += Math.sin(t * 9) * 7 * D * h; }
    if (g === 3 && t < 1.55) { h = smooth(t / 0.14) * (1 - smooth((t - 1.15) / 0.4)); a = 720 * smooth((t - 0.06) / 1.45); pose = mix(pose, Object.assign({}, pose, { lean: 4, hf0: 88, hf1: 80, kf0: 92, kf1: 88, hd: -22, e0: 150, e1: -30, k0: 2, k1: 2, a0: 26, a1: 26 }), h); pose.e0 += a; pose.e1 += a; tip += (back ? -14 : 10) * D * h * (0.6 + 0.4 * Math.sin(t * 11)); }      // twice round, and home
    if (g === 4) { h = smooth(t / 0.16) * (1 - smooth((t - 0.78) / 0.35)); if (!back) { pose.e1 = lerp(pose.e1, 96, h); pose.e0 = lerp(pose.e0, -100, h); } tip += (back ? 12 : -12) * D * h; }
    var turnIn = smooth((t - this.rest + 0.75) / 0.7), joy = smooth((t - this.rest + 0.25) / 0.45), edge = Math.sin(turnIn * Math.PI) * 14; pose = mix(pose, g > 2 ? POSE.shrug : POSE.cheer, joy);
    if (joy && g < 3) { var b = Math.sin((t - this.rest) * 9) * 7 * joy; pose.e0 += b; pose.e1 -= b; } pose.hf0 += edge; pose.hf1 += edge; pose.kf0 += edge * 1.4; pose.kf1 += edge * 1.4;
    var o = stood(DOWN, r.s, pose, tip * (1 - joy)); if (g === 2 && h > 0) { a = turn(o.phi, o.J.sole0); o.x = lerp(o.x, o.ground.x - a[0] * B, h); o.y = lerp(o.y, o.ground.y - a[1] * B, h); }       // standing on the far ski
    o.psi = turnIn * 62 * D; o.phase = 'out'; o.v = r.v; o.grade = g; return this.settle(o, t, back);
  };
  function sunk(early) { return clamp(early * 2.2, 0, 0.8) * smooth(early / 0.3); }        // how far into the knees an early tap has got by the time the snow arrives
  // sink too soon and the legs are short when the snow arrives: the last of the drop is made good in a tenth of a second
  J.settle = function (o, t, back) { if (!back || t > 0.16) return o; var c = this.com(this.air), q = turn(this.phiT, joints(mix(POSE.meet, POSE.sink, sunk(-this.err))).com), k = 1 - smooth(t / 0.16), dx = this.vOut * t; o.x = lerp(o.x, c[0] - q[0] * B + dx * Math.cos(FALL), k); o.y = lerp(o.y, c[1] - q[1] * B - dx * Math.sin(FALL), k); o.phi = lerp(o.phi, -FALL - POSE.meet.lean * D, k); return o; };
  function blend(a, b, k) { if (k >= 1) return b; var o = Object.assign({}, b); o.x = lerp(a.x, b.x, k); o.y = lerp(a.y, b.y, k); o.phi = lerp(a.phi, b.phi, k); o.pose = mix(a.pose, b.pose, k); o.J = joints(o.pose); return o; }
  // the tumble: once over in a cloud of powder, a slide sitting down, and a wave. One ski goes on without them. t: since the snow; u: since they lost it
  J.fall = function (t, u, back) {
    var r = row(this.out, t), w = clamp(u / 0.95, 0, 1), s = this.slid(t, u), g = at(DOWN, 's', s), first = -FALL - POSE.meet.lean * D, last = g.a - (back ? 8 : -8) * D + (back ? 1 : -1) * TAU, phi = lerp(first, last, 1 - Math.pow(1 - w, 1.7));
    var sat = smooth((u - 0.72) / 0.3), up = smooth((t - this.rest * 0.8) / 0.4), start = back ? mix(POSE.meet, POSE.sink, sunk(-this.err)) : POSE.meet, pose = mix(keys([[0, start], [0.14, POSE.sink], [0.36, POSE.ball], [0.74, POSE.ball], [1.05, POSE.sit]], u), POSE.wave, up), fl = Math.sin(u * 17) * 38 * (1 - sat) * smooth(u / 0.15);
    pose.e0 += fl; pose.e1 -= fl; pose.hf0 += fl * 0.4; pose.kf1 += fl * 0.4; pose.a1 += Math.sin((t - this.rest) * 8) * 14 * up;
    var N = joints(pose), low = 9; [['sole0', 0.02], ['sole1', 0.02], ['knee0', 0.05], ['knee1', 0.05], ['hip', 0.095], ['sho', 0.10], ['head', 0.085], ['hand0', 0.03], ['hand1', 0.03]].forEach(function (n) { low = Math.min(low, turn(phi - g.a, N[n[0]])[1] - n[1]); });
    var h = (-low + Math.sin(clamp((u - 0.30) / 0.42, 0, 1) * Math.PI) * 0.16) * B, z = smooth(u / 0.12), st = stood(DOWN, s, pose);
    return this.settle({ x: lerp(st.x, g.x - Math.sin(g.a) * h, z), y: lerp(st.y, g.y + Math.cos(g.a) * h, z), phi: phi, psi: sat * 24 * D, tilt: 0, pose: pose, J: N, ground: g, phase: 'out', v: r.v, grade: 5, lost: u > 0.22, ski: u > 0.22 ? this.stray(t, u) : null }, t, back);
  };
  J.slid = function (t, u) { return this.hit.s + (row(this.out, t).s - this.hit.s) * lerp(1, 0.80, smooth(u / 2)); };
  J.stray = function (T, u) { var t = Math.max(0, u - 0.22), r = row(this.out, T), g = at(DOWN, 's', r.s + 4.6 * (1 - Math.exp(-t))); return { x: g.x, y: g.y + Math.abs(Math.sin(t * 5.2)) * 1.5 * Math.exp(-t * 1.9), a: g.a + Math.sin(t * 9) * 0.9 * Math.exp(-t * 1.6) }; };

  /* ---------- snow: every flake is thrown once and then falls, so it too is only a sum ---------- */
  J.flakes = function () {
    if (this.snow) return this.snow; var r = rng(this.seed * 7919 + 13), L = this.snow = [], i, g = this.told ? this.grade() : 0, bad = 0.3, T0 = this.wait, t, q, p;
    var add = function (t0, x, y, vx, vy, life, size, soft, z) { L.push({ t0: t0, x: x, y: y, vx: vx, vy: vy, l: life, r: size, soft: soft, z: z }); };
    for (t = 0.5; t < this.runs; t += 0.022) { q = row(this.run, t); p = at(UP, 's', q.s); var d = q.v / 16, hard = this.brakes && t > this.t1 && t < this.t2 ? 2.4 : 1; if (r() < d * hard) add(T0 + t, p.x - 0.6, p.y + 0.05, q.v * Math.cos(p.a) * 0.45 + r() * 1.4, q.v * Math.sin(p.a) * 0.45 + r() * 1.7 * d * hard, 0.35 + r() * 0.4, 0.03 + r() * 0.06, false, (r() - 0.5) * 1.6); }
    for (i = 0; i < 26; i++) add(T0 + this.runs + r() * 0.05, -0.2 - r() * 0.8, -0.1 - r() * 0.9, 1.5 + r() * 4, 3 + r() * 5.5, 0.5 + r() * 0.6, 0.03 + r() * 0.06, r() < 0.2, (r() - 0.5) * 2);
    var ca = Math.cos(FALL), sa = -Math.sin(FALL), T1 = T0 + this.runs + this.air, big = 0.75 + this.vDown / 40, n = Math.round(lerp(120, 170, bad) * big);
    for (i = 0; i < n; i++) { var fwd = this.vOut * (0.25 + 0.6 * r()), up = (1.2 + r() * r() * 7.5) * big * lerp(1, 1.25, bad), soft = r() < 0.36, l0 = r() * 0.16; q = row(this.out, l0); p = at(DOWN, 's', q.s - 0.8 + r() * 1.6); add(T1 + l0, p.x, p.y + 0.05, fwd * ca - up * sa * 0.35, fwd * sa + up * ca, soft ? 0.9 + r() * 0.9 : 0.5 + r() * 0.8, soft ? 0.22 + r() * 0.42 : 0.03 + r() * 0.075, soft, (r() - 0.5) * 3); }
    for (t = 0.15; t < this.rest; t += 0.020) { q = row(this.out, t); p = at(DOWN, 's', g === 5 ? this.slid(t, t) : q.s); var stop = t > this.rest - 0.8 ? 1.7 : g === 5 ? 2.4 : 0.75; if (r() < q.v / 15 * stop) add(T1 + t, p.x - 0.4, p.y + 0.05, q.v * Math.cos(p.a) * (stop > 1.5 ? 1.0 : 0.4) + r(), q.v * Math.sin(p.a) * 0.4 + r() * 2.4 * stop, 0.4 + r() * 0.5, 0.03 + r() * 0.07, r() < (g === 5 ? 0.3 : 0.08), (r() - 0.5) * 2.4); }
    // what this landing adds of its own: a clean ring for a perfect one, the tails dragging when they nearly sit down, a furrow where the hand goes in
    if (this.told && g !== 5) { var late = Math.max(0, this.err), some = [46, 0, 0, 90, 60][g], span = [0.05, 0, 0, 0.9, 0.7][g], side; for (i = 0; i < some; i++) { l0 = late + 0.03 + r() * span; q = row(this.out, l0); p = at(DOWN, 's', q.s - (g === 3 ? 1.0 : 0.2)); side = i % 2 ? 1 : -1; if (g === 0) add(T1 + l0, p.x, p.y + 0.05, q.v * 0.55 * ca + side * (2.2 + r() * 2.4), q.v * 0.55 * sa + 3.4 + r() * 2.2, 0.7 + r() * 0.4, 0.05 + r() * 0.06, false, side * 1.2); else add(T1 + l0, p.x, p.y + 0.05, q.v * 0.35 + r() * 1.5, 1.4 + r() * 3.4 * (g === 3 ? 1 : 0.7), 0.5 + r() * 0.5, r() < 0.3 ? 0.2 + r() * 0.2 : 0.04 + r() * 0.07, r() < 0.3, (r() - 0.5) * 2); } }
    return L;
  };

  /* ---------- the jumps by worth: what the answers earned, 0 to 90. Jumps on one line are worth the same and fly as high ---------- */
  var TIERS = [[0, ['daffy', 'eagle', 'scratch', 'kosak', 'tail']], [20, ['heli', 'bT']], [30, ['bL']], [38, ['bF', 'bTT']], [47, ['bLT', 'bTL']], [56, ['bLF', 'bFL', 'bTF']], [65, ['bFF', 'bLD', 'bDL']], [74, ['bFD', 'bDF', 'bLTF']], [82, ['bLFF', 'bFTF', 'bLDL']], [90, ['bFRF', 'bDFF', 'bLRF']]];

  /* ---------- what mattered in this jump, best first: the one list both replays are chosen from ----------
     from, to: seconds of the jump as it was shown; rate: how fast it is played; mid: the instant that must not be lost if it is trimmed (0 to 1). */
  function moments(j) {
    var g = j.grade(), k = j.trick, L = [], a = j.lift, b = j.touch, air = b - a, turns = 0, most = null, T = k.turns || [], lost = j.told && j.err < 0 ? b : b + LATE;
    var when = function (p) { return j.show(j.wait + j.runs + j.turned[Math.round(clamp(p, 0, 1) * 400)]); }; T.forEach(function (q) { turns += q[2]; if (!most || q[2] / (q[1] - q[0]) >= most[2] / (most[1] - most[0])) most = q; });
    if (T.length) { var f = Math.max(a + 0.1, when(T[0][0])), e = when(T[T.length - 1][1]); L.push({ what: 'twist', from: f, to: e, rate: 0.8, mid: clamp((when((most[0] + most[1]) / 2) - f) / (e - f), 0, 1), weight: 1 + turns * 0.8 }); }
    else L.push({ what: 'shape', from: a + air * 0.12, to: a + air * 0.62, rate: 0.8, mid: 0.5, weight: k.flips ? 1.6 : 1.5 });
    L.push({ what: 'whole', from: a - 0.35, to: b + 0.25, rate: 0.95, mid: 0.5, weight: 1.2 + Math.max(0, j.high - 6.5) * 0.45 });
    if (g === 5) L.push({ what: 'tumble', from: lost - 0.45, to: lost + 1.35, rate: 0.62, mid: 0.45, weight: 9 }, { what: 'sit', from: b + j.rest * 0.80, to: b + j.rest * 0.80 + 2.1, rate: 0.9, mid: 0.4, weight: 8 });
    else L.push({ what: g === 4 ? 'hand' : 'snow', from: b - 0.35, to: b + 1.0, rate: g === 4 ? 0.55 : 0.62, mid: 0.45, weight: [3.2, 1.2, 1.7, 4, 6][g] });
    L.forEach(function (m) { m.long = (m.to - m.from) / m.rate; }); return L.sort(function (x, y) { return y.weight - x.weight; });
  }
  function still(x, y, pose, psi) { var N = joints(pose), phi = -pose.lean * D, o = turn(phi, N.sole); return { x: x - o[0] * B, y: y - o[1] * B, phi: phi, psi: psi * D, tilt: 0, pose: pose, J: N, ground: at(DOWN, 'x', x), phase: 'out', v: 0 }; }       // somebody just standing there
  root.AerialJump = { TIERS: TIERS, SOON: SOON, QUIET: QUIET, moments: moments, still: still, LATE: LATE, Jump: Jump, TRICKS: TRICKS, GRADES: GRADES, POSE: POSE, hill: hill, joints: joints, mix: mix, turn: turn, B: B, G: G, grade: grade };
})(typeof window !== 'undefined' ? window : globalThis);
if (typeof module !== 'undefined') module.exports = globalThis.AerialJump;
