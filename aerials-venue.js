/* Olympics Dash, Aerials: the picture. One evening on the same mountains, drawn with the brushes of art.js; the movement comes from aerials-jump.js.
   The hill is a true side elevation. Things farther from us are slid up and to the left by the same small amount for every metre
   (VIEW, the sine of the angle we stand off the elevation), like an architect's shallow oblique. At 0 it is a pure elevation. */
(function () {
  'use strict';
  var Q = Scene.kit, A = AerialJump, hill = A.hill, hash = Q.hash, rng = Q.rng, lerp = Q.lerp, clamp = Q.clamp, mod = Q.mod, rgba = Q.rgba, smooth = Q.smooth, tile = Q.tile, poly = Q.poly, limb = Q.limb, RED = Q.RED, CREAM = Q.CREAM, TAU = Math.PI * 2, B = A.B, BLUE = '#2f6fb0';
  var P = { id: 'evening', sky: ['#1d2a5e', '#4a5593', '#b07c97', '#f3b795', '#ffd9a8'], glow: '255,206,150', far: ['#6d74a8', '#f0b9a6'], mid: ['#48528c', '#c490a0'], hill: '#384279', near: '#222c5c', haze: '#c795a0', tree: '#111a40', snowOn: '#f0d4cc',
    lit: '#fff3df', lit2: '#fbe0cc', cut: ['#d9c3d3', '#a3a3cd', '#5f6cab', '#2b3873', '#182350'], shadow: '52,56,120', body: '#0f1738', flake: '255,246,232', window: '#ffd27a' };
  function mix(a, b, t) { var p = parseInt(a.slice(1), 16), q = parseInt(b.slice(1), 16), c = function (s) { return Math.round(lerp((p >> s) & 255, (q >> s) & 255, t)); }; return '#' + ((1 << 24) + (c(16) << 16) + (c(8) << 8) + c(0)).toString(16).slice(1); }
  function vgrad(x, y0, y1, stops) { var g = x.createLinearGradient(0, y0, 0, y1); stops.forEach(function (s) { g.addColorStop(s[0], s[1]); }); return g; }

  // the hill's own line, without the ramp: every 70 cm along the ground
  var LINE = []; hill.up.forEach(function (p, i) { if (p.s < hill.foot && i % 14 === 0) LINE.push([p.x, p.y]); }); hill.down.forEach(function (p, i) { if (i % 14 === 0) LINE.push([p.x, p.y]); }); LINE.unshift([-60, LINE[0][1] + 1.5]); LINE.push([95, LINE[LINE.length - 1][1] + 1]);
  var RAMP = []; hill.up.forEach(function (p, i) { if (p.s >= hill.foot && (i % 6 === 0)) RAMP.push([p.x, p.y]); }); RAMP.push([0, 0]);
  function groundY(x) { for (var i = 1; i < LINE.length; i++) if (LINE[i][0] >= x) { var a = LINE[i - 1], b = LINE[i]; return lerp(a[1], b[1], (x - a[0]) / (b[0] - a[0])); } return LINE[LINE.length - 1][1]; }

  function Venue(canvas, opts) { opts = opts || {}; this.c = canvas; this.x = canvas.getContext('2d', { alpha: false }); this.cap = 2; this.reduced = !!opts.reduced; this.view(opts.angle === undefined ? 10 : opts.angle); this.resize(); }
  var V = Venue.prototype; Venue.P = P;
  V.view = function (deg) { var k = Math.sin(deg * Math.PI / 180); this.kx = -0.55 * k; this.ky = 0.95 * k; this.angle = deg; };
  V.resize = function () {
    var b = this.c.getBoundingClientRect(), dpr = Math.min(window.devicePixelRatio || 1, this.cap); if (!b.width || !b.height || (this.W === b.width && this.H === b.height && this.dpr === dpr)) return;
    this.W = b.width; this.H = b.height; this.dpr = dpr; this.c.width = Math.round(b.width * dpr); this.c.height = Math.round(b.height * dpr); this.u = clamp(Math.min(this.W / 390, this.H / 700), 0.78, 1.8); this.PX = 24 * this.u; this.build(); if (this.jump) this.film(this.jump);
  };

  /* ---------- painted once: the distance ---------- */
  function rolls(r, amp) { var a = r() * TAU, b = r() * TAU, c = r() * TAU; return function (px) { return amp * (0.55 * Math.sin(px / 210 + a) + 0.3 * Math.sin(px / 83 + b) + 0.15 * Math.sin(px / 34 + c)); }; }
  function fillUnder(x, w, h, f, color) { x.fillStyle = color; x.beginPath(); x.moveTo(-2, h); for (var i = -2; i <= w + 6; i += 6) x.lineTo(i, f(i)); x.lineTo(w + 6, h); x.closePath(); x.fill(); }
  function woods(x, r, w, f, color, n, h0, h1, gap) { x.fillStyle = color; for (var i = 0; i < n; i++) { var px = r() * w, d = 0.5 + 0.5 * Math.sin(px / 120 + gap), h = lerp(h0, h1, r() * 0.6 + d * 0.4), s = Math.floor(r() * 1e9); if (r() > 0.3 + d * 0.8) continue; Q.spruce(x, px, f(px) + 3, h, h * 0.40, rng(s)); } }
  function mist(x, w, h, y0, y1, color, a) { x.save(); x.globalCompositeOperation = 'source-atop'; x.fillStyle = vgrad(x, y0, y1, [[0, rgba(color, 0)], [1, rgba(color, a)]]); x.fillRect(0, 0, w, h); x.restore(); }
  function house(x, px, y, w, h, lit, r) {           // the cabin of the start screen, smaller and in company
    x.fillStyle = P.tree; x.fillRect(px, y - h, w, h + 2); poly(x, [[px - 2, y - h + 1], [px + w * 0.24, y - h - w * 0.42], [px + w * 0.76, y - h - w * 0.42], [px + w + 2, y - h + 1]]);
    x.fillStyle = P.snowOn; poly(x, [[px - 3, y - h + 1], [px + w * 0.24, y - h - w * 0.50], [px + w * 0.76, y - h - w * 0.50], [px + w + 3, y - h + 1], [px + w, y - h - 0.5], [px + w * 0.72, y - h - w * 0.34], [px + w * 0.28, y - h - w * 0.34], [px, y - h - 0.5]]);
    x.fillStyle = P.window; for (var i = 0; i < lit; i++) if (r() < 0.8) x.fillRect(px + 2.5 + i * (w - 4) / lit, y - h * 0.66, 2.4, 2.8);
  }
  V.build = function () {
    var d = this.dpr, r = rng(411), self = this, FW = 1500;
    this.L = {};
    this.L.far = tile(FW, 250, d, function (x) { Q.range(x, r, FW, 7, 252, 90, 214, P.far[0], P.far[1], P.haze); });
    this.L.mid = tile(FW, 190, d, function (x) { Q.range(x, r, FW, 9, 192, 50, 150, P.mid[0], P.mid[1], P.haze); });
    this.L.hill = tile(FW, 170, d, function (x) {     // the ski hill across the valley, its runs lit for the evening
      var f0 = rolls(r, 24), f = function (p) { return 46 + f0(p); }; fillUnder(x, FW, 170, f, P.hill); woods(x, r, FW, f, P.hill, 420, 8, 19, 1);
      [[250, 1], [330, -1], [560, 1], [980, -1], [1070, 1]].forEach(function (run, k) {
        var px = run[0], L = [], R = [], i, y, w; for (i = 0; i <= 14; i++) { y = f(px) + 3 + i * 7.6; w = 2 + i * 0.55; var cx = px + Math.sin(i * 0.42 + k * 1.7) * (5 + i * 1.1) * run[1] + run[1] * i * 2.2; L.push([cx - w, y]); R.push([cx + w, y]); }
        x.fillStyle = vgrad(x, f(px), f(px) + 110, [[0, rgba(P.lit, 0.72)], [0.6, rgba(P.lit2, 0.42)], [1, rgba(P.lit2, 0)]]); poly(x, L.concat(R.reverse()));
        x.fillStyle = '#fff1cf'; for (i = 1; i < 13; i += 2) { x.beginPath(); x.arc(L[i][0] - 2, L[i][1], 1.1, 0, TAU); x.fill(); }
      });
      mist(x, FW, 170, 60, 160, P.haze, 0.62);
    });
    this.L.vale = tile(FW, 200, d, function (x) {     // the near side of the valley, and the village
      var f0 = rolls(r, 13), f = function (p) { return 74 + f0(p) + 10 * Math.exp(-Math.pow((p - 470) / 120, 2)); }; fillUnder(x, FW, 200, f, mix(P.near, P.hill, 0.45)); woods(x, r, FW, f, mix(P.near, P.hill, 0.45), 210, 18, 44, 2.2);
      var q = rng(88), v = 452, base = function (p) { return f(p) + 20; };
      var g = x.createRadialGradient(v, base(v) - 4, 4, v, base(v) - 4, 105); g.addColorStop(0, 'rgba(255,190,120,.26)'); g.addColorStop(1, 'rgba(255,196,120,0)'); x.save(); x.globalCompositeOperation = 'source-atop'; x.fillStyle = g; x.fillRect(v - 120, 0, 240, 200); x.restore();
      [[-78, 15, 8, 2], [-56, 19, 10, 3], [-30, 15, 9, 2], [-3, 22, 12, 3], [40, 17, 9, 2], [62, 14, 8, 2]].forEach(function (h) { house(x, v + h[0], base(v + h[0]) - 4 + q() * 3, h[1], h[2], h[3], q); });
      x.fillStyle = P.tree; x.fillRect(v + 25, base(v) - 24, 8, 24); poly(x, [[v + 23, base(v) - 23], [v + 29, base(v) - 45], [v + 35, base(v) - 23]]); x.fillStyle = P.window; x.fillRect(v + 27.6, base(v) - 18, 2.8, 5);
      [[-66, 17, 10, 2], [-42, 21, 11, 3], [-14, 18, 10, 2], [10, 15, 9, 2], [34, 23, 12, 3], [66, 18, 10, 2]].forEach(function (h) { house(x, v + h[0], base(v + h[0]) + 13 + q() * 3, h[1], h[2], h[3], q); });
      x.fillStyle = P.tree; [-92, -84, -20, 6, 60, 88, 96, 106].forEach(function (o, i) { Q.spruce(x, v + o, base(v + o) + 17 + (i % 3) * 2, 20 + (i % 4) * 6, 10 + (i % 4) * 2, rng(i + 3)); });
      mist(x, FW, 200, 104, 196, P.haze, 0.34);
    });
    this.glow = tile(420, 420, 1, function (x) { var g = x.createRadialGradient(210, 210, 0, 210, 210, 210); g.addColorStop(0, 'rgba(' + P.glow + ',.80)'); g.addColorStop(0.3, 'rgba(' + P.glow + ',.34)'); g.addColorStop(1, 'rgba(' + P.glow + ',0)'); x.fillStyle = g; x.fillRect(0, 0, 420, 420); });
    this.lampGlow = tile(200, 200, 1, function (x) { var g = x.createRadialGradient(100, 100, 0, 100, 100, 100); g.addColorStop(0, 'rgba(255,240,205,.95)'); g.addColorStop(0.10, 'rgba(255,232,186,.55)'); g.addColorStop(0.4, 'rgba(255,222,170,.16)'); g.addColorStop(1, 'rgba(255,214,160,0)'); x.fillStyle = g; x.fillRect(0, 0, 200, 200); });
    this.puff = tile(64, 64, 1, function (x) { var g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(' + P.flake + ',.85)'); g.addColorStop(0.55, 'rgba(' + P.flake + ',.42)'); g.addColorStop(1, 'rgba(' + P.flake + ',0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); });
    this.trees = [0, 1, 2, 3, 4].map(function (i) {   // the start screen's spruces, with the floodlight on their left
      var h = 150, w = h * lerp(0.36, 0.46, hash(i + 60)); return tile(w + 16, h + 8, d, function (x) {
        x.fillStyle = P.tree; Q.spruce(x, w / 2 + 8, h + 3, h, w, rng(i * 31 + 3)); x.globalCompositeOperation = 'source-atop'; x.lineCap = 'round'; var q = rng(i * 77 + 9), n = Math.round(h / 8);
        for (var k = 1; k <= n; k++) for (var s = -1; s <= 1; s += 2) { var t = k / n, hw = w * Math.pow(t, 0.88) / 2, yy = 3 + h * 0.95 * t, mx = w / 2 + 8; x.strokeStyle = rgba(s < 0 ? P.lit2 : '#8f97c6', s < 0 ? 0.92 : 0.40); x.lineWidth = lerp(1.6, 4.2, t) * (s < 0 ? 1 : 0.7); x.beginPath(); x.moveTo(mx + s * hw * 0.14, yy - h * 0.055 + q() * 2); x.quadraticCurveTo(mx + s * hw * 0.6, yy - h * 0.04, mx + s * hw * 1.02, yy + h * 0.008); x.stroke(); }
      });
    });
    this.treeShade = [0, 1, 2, 3, 4].map(function (i) { return tile(100, 206, 1, function (x) { x.fillStyle = 'rgba(12,20,60,.26)'; Q.spruce(x, 50, 203, 200, 80, rng(i * 31 + 3)); }); });
    this.plain = [0, 1, 2, 3, 4].map(function (i) { return tile(76, 158, d, function (x) { x.fillStyle = P.near; Q.spruce(x, 38, 153, 150, 60, rng(i * 17 + 5)); }); });
    this.stars = []; for (var i = 0; i < 46; i++) this.stars.push([hash(i + 500), Math.pow(hash(i + 700), 1.3), hash(i + 900)]);
    this.air = []; for (i = 0; i < 54; i++) this.air.push([hash(i + 1), hash(i + 101), lerp(0.4, 1, hash(i + 201))]);
  };

  /* ---------- the camera: worked out for the whole jump beforehand, so it can look ahead ---------- */
  V.film = function (j, fell) {        // fell: nobody tapped, and the wait for it is over
    this.jump = j; var h = 1 / 60, n = Math.ceil((j.over + 6) / h), T = [], u = this.u, H = this.H, W = this.W, px = this.PX, t, i, x, y, s, self = this, c = null, wide = clamp(this.W / 46, 8, 30);
    var where = function (t) { var q = j.time(t) - j.wait, o; if (q < j.runs + j.air) { o = j.at(t); return o.com ? [o.com[0], o.com[1]] : [o.ground.x, o.ground.y + 1.1]; } q -= j.runs + j.air; var s = fell || j.told && j.grade() === 5 ? j.slid(q, Math.max(0, j.told && j.err < 0 ? q : q - A.LATE)) : sLerp(j.out, q), g = hill.down, p = near(g, s); return [p.x, p.y + 1.0]; };
    var high = clamp((j.high - 3.5) / 6, 0, 1), room = W / px;       // how much hill the phone shows across
    for (i = 0; i <= n; i++) {
      t = i * h; var p = where(t), a = t - j.lift, b = t - j.touch, z, ax, ay, look = 0; ax = 0.40; ay = 0.50; z = 1;
      if (t < j.wait) { z = 1.18; ax = 0.34; ay = 0.47; }
      else if (a < 0) { z = 1.18; ax = lerp(0.34, 0.44, smooth((t - j.wait) / 1.6)); ay = lerp(0.47, 0.60, smooth((t - j.wait - 0.8) / 2)); }
      else if (b < 0) { var f = a / (j.touch - j.lift); z = lerp(1.18, lerp(1.32, 1.56, high), smooth(f / 0.40) * (1 - smooth((f - 0.44) / 0.34)));       // a slow breath in while they turn, and out again to the slope and the shadow long before the snow
        ax = f < 0.45 ? lerp(0.44, lerp(0.44, 0.52, high), smooth(f / 0.40)) : lerp(lerp(0.44, 0.52, high), 0.42, smooth((f - 0.45) / 0.5)); ay = f < 0.42 ? lerp(0.60, lerp(0.46, 0.36, high), smooth(f / 0.42)) : lerp(lerp(0.46, 0.36, high), 0.575, smooth((f - 0.46) / 0.46)); }
      else { var home = smooth((b - 0.7) / 1.5), gap = END[0] - p[0]; if (gap > 0) { var most = 0.20 * W / (px * 1.18) / gap; home = home * most / Math.pow(Math.pow(home, 4) + Math.pow(most, 4), 0.25); }       // but never so soon that the athlete is left behind
        p = [lerp(p[0], END[0], home), lerp(p[1], END[1], home)]; ax = lerp(0.42, 0.5, home); ay = lerp(0.575, 0.56, home); z = 1.18; }        // everybody ends in the same picture: the judges in the middle, the athlete to the right of them
      s = px * z; x = p[0] + (0.5 - ax) * W / s; y = p[1] + (ay - 0.5) * H / s;
      if (!c) c = { x: x, y: y, s: s, vx: 0, vy: 0 };
      // a camera with a little weight: it follows by a spring that never overshoots, and is told the subject's own speed so it does not trail behind
      var w = 7.5, k = i ? (p[0] - c.p[0]) / h : 0, m = i ? (p[1] - c.p[1]) / h : 0; c.p = p; if (i) { c.x += (x - c.x) * (1 - Math.exp(-w * h)) + k * h * 0.92; c.y += (y - c.y) * (1 - Math.exp(-w * 0.8 * h)) + m * h * 0.80; c.s += (s - c.s) * (1 - Math.exp(-4 * h)); }
      T.push([c.x, c.y, c.s]);
    }
    for (var pass = 0; pass < 2; pass++) { var U = T.map(function (q, i) { var o = [0, 0, 0], n = 0; for (var d = -7; d <= 7; d++) { var e = T[clamp(i + d, 0, T.length - 1)], g = 8 - Math.abs(d); o[0] += e[0] * g; o[1] += e[1] * g; o[2] += e[2] * g; n += g; } return [o[0] / n, o[1] / n, o[2] / n]; }); T = U; }
    this.reel = T;
  };
  var END = [43.5, hill.on(43.5).y + 2.7];

  /* ---------- the replays: each is one picture, composed first, that something then happens in ----------
     Either the frame is still, or it glides level at one even speed. It never follows, never zooms, and is always square on or nearly so.
     m: a moment from AerialJump.moments. u: how far through it, 0 to 1. Returns the camera; draw with it at time m.from + u (m.to - m.from). */
  V.plate = function (m, u) {
    var j = this.jump, W = this.W, H = this.H, px = this.PX, self = this, key = m.what + m.from, c = this.plates && this.plates.key === key && this.plates.j === j && this.plates.W === W ? this.plates : null;
    if (!c) {
      var place = function (t) { var o = j.at(t), q = A.turn(o.phi, o.J.com); return [o.x + q[0] * B, o.y + q[1] * B]; }, L = [], i, x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (i = 0; i <= 24; i++) { var q = place(lerp(m.from, m.to, i / 24)); L.push(q); x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); y0 = Math.min(y0, q[1]); y1 = Math.max(y1, q[1]); }
      c = this.plates = { key: key, j: j, W: W }; var a = L[0], b = L[24], s;
      if (m.what === 'whole') { s = Math.min(W * 0.86 / (j.hit.x + 4), H * 0.46 / (j.high - j.hit.y)); c.angle = 10; c.a = c.b = { x: j.hit.x / 2 + 0.8, y: j.hit.y + 0.14 * H / s, s: s }; }                         // the entire flight in one still picture, very small under a great sky
      else if (m.what === 'twist' || m.what === 'shape') { s = Math.min(px * 2.05, H * 0.34 / Math.max(1, y1 - y0)); c.angle = 0; var y = (y0 + y1) / 2 - 0.05 * H / s; c.a = { x: a[0], y: y, s: s }; c.b = { x: b[0], y: y, s: s }; }         // level, at the athlete's own pace: they rise and sink through it, turning
      else if (m.what === 'tumble') { s = px * 1.08; c.angle = 0; var pass = 0.58 * W / s; c.a = { x: a[0] + pass / 2, y: a[1] - 0.02 * H / s, s: s }; c.b = { x: b[0] - pass / 2, y: b[1] + 0.02 * H / s, s: s }; }                                      // they tumble right across it; the frame goes on at its own even pace, as if nothing had happened
      else if (m.what === 'sit') { s = px * 1.7; c.angle = 10; c.a = c.b = { x: b[0] + 0.5, y: b[1] + 0.10 * H / s, s: s }; }
      else { s = px * 1.75; c.angle = 14; c.a = { x: a[0] + 0.4, y: a[1] + 0.02 * H / s, s: s }; c.b = { x: b[0] + 0.4, y: b[1] + 0.02 * H / s, s: s }; }
    }
    return { angle: c.angle, x: lerp(c.a.x, c.b.x, u), y: lerp(c.a.y, c.b.y, u), s: c.a.s };
  };
  // the venue with nobody in the air. what: 'dawn' (while the questions are on: the mountains, hardly moving), 'arrive' (0 to 1: from the sky down to the gate), 'end' (the finish)
  V.empty = function (what, u) {
    var g = hill.along(hill.gate), px = this.PX, H = this.H, top = { x: g.x + (0.5 - 0.34) * this.W / (px * 1.18), y: g.y + 1.1 + (0.47 - 0.5) * H / (px * 1.18), s: px * 1.18 };
    if (what === 'end') return { x: END[0], y: END[1] - 2.7 - (0.5 - (u || 0.44)) * H / px / 1.18, s: px * 1.18 };       // u: how far down the picture the snow is
     if (what === 'dawn') return { x: 2 + u, y: 6.5, s: px * 0.62 };
    var k = u * u * u * (u * (u * 6 - 15) + 10), a = { x: 16, y: 9.5, s: px * 0.66 }; return { x: lerp(a.x, top.x, k), y: lerp(a.y, top.y, k), s: a.s * Math.pow(top.s / a.s, k) };
  };
  function sLerp(tab, t) { var i = clamp(t * 240, 0, tab.length - 1.001), j = Math.floor(i); return lerp(tab[j].s, tab[j + 1].s, i - j); }
  function near(G, s) { var lo = 0, hi = G.length - 1, m; if (s >= G[hi].s) return G[hi]; while (hi - lo > 1) { m = (lo + hi) >> 1; if (G[m].s > s) hi = m; else lo = m; } var t = (s - G[lo].s) / (G[hi].s - G[lo].s); return { x: lerp(G[lo].x, G[hi].x, t), y: lerp(G[lo].y, G[hi].y, t) }; }
  // the landing is known: if it changes where they end up, ease the camera over to the new path from this moment
  V.landed = function (t) { var old = this.reel; this.film(this.jump, !this.jump.told); this.reel = this.reel.map(function (q, i) { var k = smooth((i / 60 - t) / 0.7), o = old[Math.min(i, old.length - 1)]; return [lerp(o[0], q[0], k), lerp(o[1], q[1], k), lerp(o[2], q[2], k)]; }); };
  V.shot = function (t) { var i = clamp(t * 60, 0, this.reel.length - 1.001), j = Math.floor(i), a = this.reel[j], b = this.reel[j + 1]; return { x: lerp(a[0], b[0], i - j), y: lerp(a[1], b[1], i - j), s: lerp(a[2], b[2], i - j) }; };
  V.X = function (x, z) { return this.W / 2 + (x + this.kx * z - this.cam.x) * this.cam.s; };
  V.Y = function (y, z) { return this.H / 2 - (y + this.ky * z - this.cam.y) * this.cam.s; };

  /* ---------- one frame ---------- */
  // who: { main: the athlete's colour }. cam: a camera of your own; with an angle of its own, if it has one. empty: nobody on the hill
  V.draw = function (t, who, cam, empty) {
    var x = this.x, W = this.W, H = this.H, j = empty ? null : this.jump, self = this, was = this.angle; this.none = !!empty; this.cam = cam || this.shot(t); this.t = t; if (cam && cam.angle !== undefined) this.view(cam.angle);
    x.setTransform(this.dpr, 0, 0, this.dpr, 0, 0); this.sky(x); this.distance(x); this.woodsBehind(x); this.lights(x, false); this.stand(x); this.snowTop(x); this.judges(x);
    var o = j ? j.at(t) : null; if (o) this.shade(x, o); this.ramp(x, o);
    if (o) { this.flakes(x, t, true); this.athlete(x, o, who || { main: RED }); this.flakes(x, t, false); }
    this.snowFront(x); this.lights(x, true); if (this.guests) this.guests(x); this.front(x, t); this.snowAir(x, t); if (this.angle !== was) this.view(was); return o;
  };
  V.sky = function (x) {
    var W = this.W, H = this.H, c = this.cam, i, hz = this.hz = H * 0.70 + (c.y - 4.4) * this.PX * 0.03; x.fillStyle = vgrad(x, 0, hz, [[0, P.sky[0]], [0.34, P.sky[1]], [0.66, P.sky[2]], [0.86, P.sky[3]], [1, P.sky[4]]]); x.fillRect(0, 0, W, H);
    for (i = 0; i < this.stars.length; i++) { var s = this.stars[i], z = s[2] > 0.8 ? 1.8 : 1.1; x.fillStyle = 'rgba(240,240,255,' + (0.20 + 0.5 * s[2]) * (1 - s[1]) + ')'; x.fillRect(s[0] * W, s[1] * hz * 0.5, z, z); }
    var g = Math.max(560, W); x.drawImage(this.glow, W * 0.70 - g / 2 - c.x * 0.4, hz - g * 0.56, g, g);
    x.fillStyle = '#ffeed2'; x.beginPath(); var mx = W * 0.82 - c.x * 0.3, my = Math.max(80, H * 0.135 + (c.y - 4) * 1.2) + (this.moon || 0); x.arc(mx, my, 11, -1.9, 1.9); x.arc(mx - 6, my, 10.6, 1.38, -1.38, true); x.fill();
    x.fillStyle = rgba(P.sky[4], 0.30); for (i = 0; i < 6; i++) { var w = lerp(70, 160, hash(i + 71)), px = mod(hash(i + 31) * (W + 340) + (this.reduced ? 0 : this.t * (2 + i * 0.5)) - c.x * 0.8, W + 340) - 170, y = hz * lerp(0.40, 0.76, hash(i + 51)); x.beginPath(); x.ellipse(px, y, w, 2.4, 0, 0, TAU); x.fill(); x.beginPath(); x.ellipse(px + w * 0.35, y + 6, w * 0.6, 1.8, 0, 0, TAU); x.fill(); }
  };
  V.distance = function (x) {
    var W = this.W, H = this.H, c = this.cam, px = this.PX, z = Math.pow(c.s / px, 0.22) * lerp(1, this.u, 0.6), self = this;
    [['far', 0.030, 250, 40, 0], ['mid', 0.055, 186, 330, 6], ['hill', 0.095, 120, 60, 10], ['vale', 0.16, 104, 60, 26]].forEach(function (l) {
      var T = self.L[l[0]], y = H * 0.70 + (c.y - 4.4) * px * l[1] + l[4], off = c.x * px * l[1] + l[3], w = T.w * z, sx; for (sx = -mod(off * z - (W / 2) * (z - 1), w); sx < W; sx += w) x.drawImage(T, sx, y - l[2] * z, w, T.h * z);
      if (l[0] === 'vale') { x.fillStyle = mix(mix(P.near, P.hill, 0.45), P.haze, 0.34); x.fillRect(0, y + (T.h - l[2]) * z - 3, W, H); }
    });
  };
  // the forest that comes down the mountain beside the hill
  V.woodsBehind = function (x) {
    var self = this, W = this.W, k = 0.86, c = this.cam, s = c.s, X = function (v) { return W / 2 + (v - c.x) * s * k + self.kx * 16 * s; }, Y = function (v) { return self.H / 2 - (v - c.y) * s * k - self.ky * 16 * s; };
    var line = function (v) { return groundY(v) * 0.94 + 0.4 - 0.7 * smooth((v + 12) / 14) + 0.55 * Math.sin(v / 5.1) + 0.3 * Math.sin(v / 2.3); }, a = c.x - W / s / k * 0.62 - 6, b = c.x + W / s / k * 0.62 + 10, v, col = P.near;
    x.fillStyle = vgrad(x, Y(line(c.x)) - 60, Y(line(c.x)) + 260, [[0, mix(P.near, P.haze, 0.10)], [1, P.near]]); x.beginPath(); x.moveTo(X(a), this.H + 5); for (v = a; v <= b; v += 1) x.lineTo(X(v), Y(line(v))); x.lineTo(X(b), this.H + 5); x.fill();
    for (var i = Math.floor(a / 1.15); i < b / 1.15; i++) { var r = hash(i + 4000); v = (i + r) * 1.15; var open = smooth((v + 9) / 5); if (r < 0.16 + open * (v > 28 ? 0.62 : 0.42)) continue; var h = lerp(2.6, 6.6, hash(i + 4100)) * lerp(1, 0.52, open), T = this.trees[Math.floor(hash(i + 4200) * 4.99)], q = h * s * k / T.h; if (hash(i + 4300) < 0.45) { x.drawImage(T, X(v) - T.w * q / 2, Y(line(v)) - T.h * q + 4, T.w * q, T.h * q); } else { T = this.plain[Math.floor(hash(i + 4200) * 4.99)]; q = h * s * k / T.h; x.drawImage(T, X(v) - T.w * q / 2, Y(line(v)) - T.h * q + 4, T.w * q, T.h * q); } }
  };
  V.band = function (x, z0, z1, from, to, style, lift) {        // a strip of the hill's surface between two depths
    var i, p, n = [], f = [], a = this.cam.x - this.W / this.cam.s, b = this.cam.x + this.W / this.cam.s; lift = lift || 0;
    for (i = 0; i < LINE.length; i++) { p = LINE[i]; if (p[0] < from || p[0] > to || p[0] < a - 40 || p[0] > b + 40) continue; n.push([this.X(p[0], z0), this.Y(p[1] + lift, z0)]); f.push([this.X(p[0], z1), this.Y(p[1] + lift, z1)]); } if (n.length < 2) return; x.fillStyle = style; poly(x, n.concat(f.reverse()));
  };
  var NEAR = -6.5, FAR = 11;
  V.snowTop = function (x) {
    var self = this, s = this.cam.s, i, v, W = this.W, yc = this.Y(groundY(this.cam.x), 0);
    this.band(x, NEAR - 0.5, FAR, -60, 95, P.lit2); this.band(x, NEAR + 2.5, FAR - 3.5, -60, 95, P.lit);
    if (this.ky) { // the shade that gives the snow its form: the brow of the hill, the hollow at its foot
      x.save(); [[-19, -13.5, 0.16], [3.5, 7.5, 0.10], [24, 41, 0.13]].forEach(function (q) { var g = x.createLinearGradient(self.X(q[0], 0), 0, self.X(q[1], 0), 0); g.addColorStop(0, 'rgba(' + P.shadow + ',0)'); g.addColorStop(0.5, 'rgba(' + P.shadow + ',' + q[2] + ')'); g.addColorStop(1, 'rgba(' + P.shadow + ',0)'); self.band(x, NEAR, FAR, q[0], q[1], g); }); x.restore();
    }
    // blue lines across the landing, as they paint them so the athletes can judge the snow
    x.lineCap = 'butt'; x.strokeStyle = 'rgba(47,111,176,.42)'; x.lineWidth = Math.max(1, 0.06 * s); for (v = 6.5; v < 25; v += 3) { x.beginPath(); x.moveTo(this.X(v, NEAR + 2), this.Y(groundY(v), NEAR + 2)); x.lineTo(this.X(v, FAR - 3), this.Y(groundY(v), FAR - 3)); x.stroke(); if (!this.ky) { x.fillStyle = 'rgba(47,111,176,.55)'; x.fillRect(this.X(v, 0) - 1.5, this.Y(groundY(v), 0), 3, 3); } }
    // panels along the far edge of the finish, and the gate at the top
    for (v = 33; v < 80; v += 2.6) this.panel(x, v, FAR + 0.4, 2.5, 0.72, Math.round((v - 33) / 2.6)); this.hut(x);
  };
  V.panel = function (x, v, z, w, h, i) { var a = this.X(v, z), b = this.X(v + w, z), ya = this.Y(groundY(v), z), yb = this.Y(groundY(v + w), z), k = h * this.cam.s; if (b < -20 || a > this.W + 20) return; x.fillStyle = mod(i, 3) === 1 ? '#e9dcd8' : mod(i, 3) ? '#2a4a93' : '#2f5aa6'; poly(x, [[a, ya - k], [b, yb - k], [b, yb], [a, ya]]); if (mod(i, 3) === 1) { flight(x, (a + b) / 2, (ya + yb) / 2 - k / 2, k * 0.62, '#2a4a93', CORAL); } };
  // Nothing here names a place: any mountain town could be the host. A plain pennant moves in the wind, and the event's one mark is a flight: up, over and down, and somebody at the top of it.
  var CORAL = '#e8623f', GOLD = '#f2b84b', TEAL = '#58b7b0';
  function flight(x, px, py, k, line, dot) { x.strokeStyle = line; x.lineWidth = Math.max(0.8, 0.15 * k); x.lineCap = 'round'; x.beginPath(); x.moveTo(px - 0.95 * k, py + 0.42 * k); x.quadraticCurveTo(px - 0.1 * k, py - 0.85 * k, px + 1.05 * k, py + 0.42 * k); x.stroke(); x.fillStyle = dot; x.beginPath(); x.arc(px, py - 0.44 * k, Math.max(0.9, 0.23 * k), 0, TAU); x.fill(); }
  function pennant(x, px, y, w, h, t, i) { var n = 12, k, C = [[GOLD, CORAL], [TEAL, GOLD], [CORAL, GOLD]][mod(i || 0, 3)], at = function (u, v) { return [px + u * w, y + h * (0.5 + (v - 0.5) * (1 - 0.94 * u)) + Math.sin(u * 4 - t * 4) * h * 0.10 * u]; }; for (k = 0; k < n; k++) { var a = k / n, b = Math.min(1, (k + 1.1) / n); x.fillStyle = a < 0.30 ? C[1] : C[0]; poly(x, [at(a, 0), at(b, 0), at(b, 1), at(a, 1)]); } }
  V.hut = function (x) {          // where they wait: a small shelter behind, a start wand, and a pennant
    var g = hill.along(hill.gate), z = 5, s = this.cam.s, a = this.X(g.x - 3.6, z), y = this.Y(g.y, z), w = 3.3 * s, h = 2.5 * s; if (a > this.W + 80 || a + w < -80) return;
    x.fillStyle = P.tree; x.fillRect(a, y - h, w, h); x.fillStyle = '#ffd9a0'; x.fillRect(a + w * 0.60, y - h * 0.78, w * 0.26, h * 0.40); x.fillRect(a + w * 0.16, y - h * 0.78, w * 0.26, h * 0.40); x.fillStyle = P.lit2; poly(x, [[a - 0.3 * s, y - h], [a + 0.1 * s, y - h - 0.55 * s], [a + w + 0.1 * s, y - h - 0.35 * s], [a + w + 0.4 * s, y - h + 0.05 * s]]);
    x.strokeStyle = P.tree; x.lineWidth = Math.max(1.5, 0.08 * s); x.beginPath(); x.moveTo(a + w + 0.3 * s, y); x.lineTo(a + w + 0.3 * s, y - 4.6 * s); x.stroke(); pennant(x, a + w + 0.3 * s, y - 4.6 * s, 2.0 * s, 0.95 * s, this.reduced ? 0.6 : this.t, 0);
  };
  V.ramp = function (x) {
    var self = this, z0 = -2.5, z1 = 2.5, n, f, foot = RAMP[0], s = this.cam.s, base = this.Y(hill.table, z0); if (this.X(0.6, z0) < -20 || this.X(foot[0], z0) > this.W + 20) return;
    n = RAMP.map(function (p) { return [self.X(p[0], z0), self.Y(p[1], z0)]; }); f = RAMP.map(function (p) { return [self.X(p[0], z1), self.Y(p[1], z1)]; });
    var sh = [[self.X(0.5, z0), self.Y(hill.table, z0)], [self.X(0.5, z1), self.Y(hill.table, z1)], [self.X(3.4, z1 - 2), self.Y(groundY(3.4), z1 - 2)], [self.X(3.4, z0 - 2.5), self.Y(groundY(3.4), z0 - 2.5)]]; x.fillStyle = 'rgba(' + P.shadow + ',.30)'; poly(x, sh);      // its shadow on the table
    x.fillStyle = vgrad(x, this.Y(0, z1), base, [[0, '#fff8ea'], [0.55, P.lit], [1, P.lit2]]); poly(x, n.concat(f.slice().reverse()));                      // the running surface
    var side = n.concat([[this.X(0.16, z0), this.Y(-0.5, z0)], [this.X(0.42, z0), base]]); x.fillStyle = vgrad(x, this.Y(0, z0), base, [[0, P.cut[0]], [0.5, P.cut[1]], [1, mix(P.cut[1], P.cut[2], 0.5)]]); poly(x, side);                 // its cut side
    x.save(); x.beginPath(); side.forEach(function (p, i) { if (i) x.lineTo(p[0], p[1]); else x.moveTo(p[0], p[1]); }); x.clip(); x.strokeStyle = 'rgba(' + P.shadow + ',.16)'; x.lineWidth = 1; for (var y = hill.table + 0.55; y < 0; y += 0.55) { x.beginPath(); x.moveTo(this.X(-7, z0), this.Y(y, z0)); x.lineTo(this.X(1, z0), this.Y(y, z0)); x.stroke(); } x.restore();        // the courses it was cut in
    x.lineCap = 'round'; x.lineJoin = 'round'; x.strokeStyle = '#fffaf0'; x.lineWidth = Math.max(1.2, 0.07 * s); x.beginPath(); n.forEach(function (p, i) { if (i) x.lineTo(p[0], p[1]); else x.moveTo(p[0], p[1]); }); x.stroke();
    x.strokeStyle = BLUE; x.lineWidth = Math.max(1.6, 0.10 * s); [1, 0.90].forEach(function (k) { var q = RAMP[Math.round((RAMP.length - 1) * k)]; x.beginPath(); x.moveTo(self.X(q[0], z0), self.Y(q[1], z0)); x.lineTo(self.X(q[0], z1) + (self.ky ? 0 : 0.1), self.Y(q[1], z1)); x.stroke(); }); x.fillStyle = BLUE; x.beginPath(); x.arc(this.X(0, z0), this.Y(0, z0), Math.max(1.3, 0.07 * s), 0, TAU); x.fill();
  };
  V.snowFront = function (x) {   // the near side of the hill falls away from the lights into the blue
    var i, n = 40, W = this.W, H = this.H, pts = [], self = this, s = this.cam.s, a = this.cam.x - W / s, b = this.cam.x + W / s, z = NEAR; LINE.forEach(function (p, i) { if (p[0] > a && (LINE[Math.max(0, i - 1)][0] < b)) pts.push([self.X(p[0], z), self.Y(p[1], z)]); }); pts.unshift([Math.min(-5, pts[0][0] - 1), pts[0][1] + (LINE[0][0] > a ? 0 : 0)]);
    var stops = [[0, P.cut[0]], [0.10, P.cut[1]], [0.32, P.cut[2]], [0.68, P.cut[3]], [1, P.cut[4]]], deep = 11.5 * this.PX, at = function (t) { for (var i = 1; i < stops.length; i++) if (t <= stops[i][0]) return mix(stops[i - 1][1], stops[i][1], (t - stops[i - 1][0]) / (stops[i][0] - stops[i - 1][0])); return P.cut[4]; };
    var row = function (t) { var d = Math.pow(t, 1.5) * deep; return pts.map(function (p) { return [p[0], p[1] + d + Math.sin(p[0] / 97 + self.cam.x * s / 97 + t * 5) * d * 0.05]; }); }, top = row(0), low;
    for (i = 0; i < n; i++) { low = row((i + 1) / n); x.fillStyle = at(i / n); x.beginPath(); top.forEach(function (p, k) { if (k) x.lineTo(p[0], p[1]); else x.moveTo(p[0], p[1]); }); for (var k = low.length - 1; k >= 0; k--) x.lineTo(low[k][0], low[k][1] + 1.2); x.closePath(); x.fill(); top = low; }      // each band only once: painting them over one another costs a phone its smoothness
    x.fillStyle = at(1); x.beginPath(); x.moveTo(top[0][0], H + 9); top.forEach(function (p) { x.lineTo(p[0], p[1]); }); x.lineTo(top[top.length - 1][0], H + 9); x.closePath(); x.fill();
    x.strokeStyle = '#fff6e6'; x.lineWidth = Math.max(1, 0.06 * s); x.lineJoin = 'round'; x.beginPath(); pts.forEach(function (p, i) { if (i) x.lineTo(p[0], p[1]); else x.moveTo(p[0], p[1]); }); x.stroke();
  };

  /* ---------- the people and their lights ---------- */
  var TOWERS = [[-21, 15], [-9.5, 17], [29.5, 17], [50.6, 16], [68, 15]];
  V.lights = function (x, over) {
    var self = this, s = this.cam.s, z = FAR + 2.5; TOWERS.forEach(function (T) {
      var px = self.X(T[0], z), y0 = self.Y(groundY(T[0]), z), y1 = y0 - T[1] * s * 0.72, w = 0.95 * s; if (px < -260 || px > self.W + 260) return;
      if (!over) {
        x.strokeStyle = P.tree; x.lineCap = 'butt'; x.lineWidth = Math.max(1.3, 0.13 * s); x.beginPath(); x.moveTo(px - 0.22 * s, y0 + 4); x.lineTo(px - 0.10 * s, y1); x.moveTo(px + 0.22 * s, y0 + 4); x.lineTo(px + 0.10 * s, y1); x.stroke(); x.lineWidth = 1; x.beginPath(); for (var i = 0; i < 9; i++) { var a = lerp(y0, y1, i / 9), b = lerp(y0, y1, (i + 1) / 9), q = lerp(0.22, 0.10, i / 9) * s; x.moveTo(px + (i % 2 ? q : -q), a); x.lineTo(px + (i % 2 ? -q : q), b); } x.stroke();
        x.fillStyle = P.tree; x.fillRect(px - w, y1 - 0.75 * s, w * 2, 0.80 * s); x.fillStyle = '#fff4d6'; for (var r = 0; r < 2; r++) for (var c = 0; c < 4; c++) { x.beginPath(); x.arc(px - w + (c + 0.5) * w / 2, y1 - 0.55 * s + r * 0.37 * s, 0.145 * s, 0, TAU); x.fill(); }
        x.save(); x.globalCompositeOperation = 'lighter'; var g = 7.5 * s; x.drawImage(self.lampGlow, px - g / 2, y1 - 0.4 * s - g / 2, g, g); x.restore();
      } else {                     // the beam itself, only just there in the cold air
        x.save(); x.globalCompositeOperation = 'lighter'; var h = T[1] * s * 0.72; x.fillStyle = vgrad(x, y1, y1 + h, [[0, 'rgba(255,226,178,.075)'], [1, 'rgba(255,226,178,0)']]); [1, 0.62].forEach(function (k) { poly(x, [[px - w * 0.8 * k, y1 - 0.2 * s], [px + w * 0.8 * k, y1 - 0.2 * s], [px + h * 0.42 * k, y1 + h], [px - h * 0.50 * k, y1 + h]]); }); x.restore();
      }
    });
  };
  var COATS = ['#6f3557', '#3d4a86', '#5363a0', '#a98a97', '#2c356b', '#85445f', '#6670a6', '#b79fab'], HATS = ['#e8623f', CREAM, '#e0a75a', '#74b3b8', '#7d9fd6', '#b7445a'];
  function fan(x, px, y, s, i, up) { // one of the crowd: shoulders, a head, a toque
    x.fillStyle = COATS[mod(i * 7 + 3, 8)]; x.beginPath(); x.ellipse(px, y, 0.30 * s, 0.42 * s, 0, Math.PI, 0); x.fill(); if (up) { x.strokeStyle = x.fillStyle; x.lineWidth = 0.13 * s; x.lineCap = 'round'; x.beginPath(); x.moveTo(px - 0.2 * s, y - 0.25 * s); x.lineTo(px - 0.36 * s, y - (0.62 + 0.3 * up) * s); x.moveTo(px + 0.2 * s, y - 0.25 * s); x.lineTo(px + 0.36 * s, y - (0.62 + 0.3 * up) * s); x.stroke(); }
    x.fillStyle = '#e2b394'; x.beginPath(); x.arc(px, y - 0.54 * s, 0.155 * s, 0, TAU); x.fill(); x.fillStyle = HATS[mod(i * 5 + (i >> 2), 6)]; x.beginPath(); x.arc(px, y - 0.58 * s, 0.17 * s, Math.PI, 0); x.fill();
  }
  V.cheering = function () { var j = this.jump; if (this.party) return this.reduced ? 0 : 0.8; if (!j || this.none || this.reduced) return 0; var t = this.t - j.touch, g = j.grade(); return j.told && g < 4 ? smooth(t / 0.25) * (1 - smooth((t - 3.2) / 1.2)) * lerp(1, 0.45, g / 3) : 0; };
  V.stand = function (x) {        // two small stands, with the mountains left open between them
    var self = this, s = this.cam.s, rows = 4, joy = this.cheering(), gy = hill.on(50).y; [[32, 39.4], [52.5, 61]].forEach(function (S, k) {
      var x0 = S[0], x1 = S[1], y0 = hill.on(k ? 50 : 36).y, r, i; if (self.X(x0, FAR) > self.W + 60 || self.X(x1, FAR) < -60) return;
      for (r = rows - 1; r >= 0; r--) {
        var z = FAR + 2 + r * 1.3, y = y0 + 0.7 + r * 0.74, a = self.X(x0, z), b = self.X(x1, z), top = self.Y(y, z), low = self.Y(gy - 2, z); if (r === rows - 1) { x.fillStyle = P.tree; x.fillRect(a, top - 1.05 * s, b - a, low - top + 1.05 * s); for (i = 0; i < 3; i++) pennant(x, a + (b - a) * (0.12 + i * 0.36), top - 2.5 * s, 1.35 * s, 0.66 * s, self.reduced ? 0.6 : self.t + i, i + k), x.fillRect(a + (b - a) * (0.12 + i * 0.36) - 0.04 * s, top - 2.5 * s, 0.08 * s, 1.6 * s), x.fillStyle = P.tree; }
        for (i = 0; i < (x1 - x0) / 0.80; i++) { var h = hash(i * 13 + r * 101 + k * 977), px = self.X(x0 + 0.4 + i * 0.80 + (h - 0.5) * 0.25, z); if (h < 0.16 || px < -12 || px > self.W + 12) continue; var jump = joy && h > 0.45 ? joy * Math.abs(Math.sin(self.t * (5 + h * 3) + h * 20)) : 0; fan(x, px, top - jump * 0.14 * s, s * 0.90, i + r * 5, jump > 0.2 && h > 0.62 ? jump : 0); }
        x.fillStyle = mix(P.near, P.tree, 0.4); x.fillRect(a, top, b - a, low - top); x.fillStyle = rgba(P.lit2, 0.34); x.fillRect(a, top, b - a, Math.max(1, 0.05 * s));
      }
    });
  };
  // three of them, at a table beside the finish. this.marks: { v: [87, 91, 89], up: seconds since the first card, gap }. They look down, think, and lift a card each.
  V.judges = function (x) {
    var s = this.cam.s, z = FAR - 1.5, x0 = 40.6, y = hill.on(43).y, a = this.X(x0, z), yy = this.Y(y, z), i, w = 5.2 * s, M = this.marks; if (a > this.W + 40 || a + w < -40) return;
    x.fillStyle = 'rgba(' + P.shadow + ',.28)'; poly(x, [[a, yy], [a + w, yy], [a + w + 0.9 * s, yy + 0.35 * s], [a + 0.9 * s, yy + 0.35 * s]]); x.fillStyle = P.tree; x.fillRect(a - 0.1 * s, yy - 4.3 * s, 0.14 * s, 4.3 * s); x.fillRect(a + w - 0.04 * s, yy - 4.3 * s, 0.14 * s, 4.3 * s);
    x.fillStyle = P.lit; poly(x, [[a - 0.45 * s, yy - 4.25 * s], [a + 0.1 * s, yy - 4.75 * s], [a + w - 0.1 * s, yy - 4.75 * s], [a + w + 0.45 * s, yy - 4.25 * s]]); x.fillStyle = P.cut[1]; x.fillRect(a - 0.45 * s, yy - 4.27 * s, w + 0.9 * s, 0.14 * s);
    for (i = 0; i < 3 && !this.party; i++) {       // for the medals they have gone to congratulate somebody
      var up = M ? smooth((M.up - i * M.gap) / 0.42) : 0, look = M ? smooth((M.up + 0.7 - i * 0.12) / 0.4) * (1 - up) : 0, px = a + (0.95 + i * 1.65) * s, q = yy - 1.05 * s, col = ['#23306a', '#7c2f45', '#23306a'][i], hy = 0.93 - 0.06 * look; x.fillStyle = col; limb(x, [px, q + 0.2 * s], 0.34 * s, [px, q - 0.42 * s], 0.24 * s);
      if (up) { x.strokeStyle = col; x.lineCap = 'round'; x.lineWidth = 0.17 * s; [-1, 1].forEach(function (k) { x.beginPath(); x.moveTo(px + k * 0.24 * s, q - 0.40 * s); x.lineTo(px + k * lerp(0.42, 0.50, up) * s, q - lerp(0.1, 0.95, up) * s); x.lineTo(px + k * 0.44 * s, q - lerp(0.0, 1.42, up) * s); x.stroke(); }); }
      x.fillStyle = '#e2b394'; x.beginPath(); x.ellipse(px, q - hy * s, 0.17 * s, 0.20 * s, 0, 0, TAU); x.fill(); x.fillStyle = [CORAL, TEAL, GOLD][i]; x.beginPath(); x.arc(px, q - (hy + 0.05) * s, 0.205 * s, Math.PI, 0); x.fill(); x.fillStyle = i === 1 ? GOLD : CREAM; x.beginPath(); x.arc(px, q - (hy + 0.29) * s, 0.075 * s, 0, TAU); x.fill();
      if (up) { var cw = 1.52 * s, ch = 1.04 * s, cy = q - lerp(-0.6, 1.95, up) * s; x.save(); x.beginPath(); x.rect(px - cw, q - 6 * s, cw * 2, 6 * s); x.clip(); x.fillStyle = CREAM; x.fillRect(px - cw / 2, cy - ch / 2, cw, ch); x.strokeStyle = '#2a4a93'; x.lineWidth = Math.max(1, 0.055 * s); x.strokeRect(px - cw / 2 + 0.09 * s, cy - ch / 2 + 0.09 * s, cw - 0.18 * s, ch - 0.18 * s); x.fillStyle = '#15243f'; x.font = '600 ' + (0.74 * s).toFixed(1) + 'px Jost, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(M.v[i] === 100 ? '10' : (M.v[i] / 10).toFixed(1), px, cy + 0.045 * s); x.restore(); }
    }
    x.fillStyle = '#23306a'; x.fillRect(a, yy - 1.05 * s, w, 1.05 * s); x.fillStyle = CORAL; x.fillRect(a, yy - 0.93 * s, w, 0.10 * s); x.fillStyle = CREAM; x.fillRect(a, yy - 1.05 * s, w, 0.12 * s); flight(x, a + w / 2, yy - 0.42 * s, 0.36 * s, CREAM, GOLD);
  };
  // the medals: up to three steps (or more people on one, if they tied) in front of the judges' table. list: [{ main, place }]
  V.podium = function (list, t) {
    var self = this, AT = { 1: 0, 2: -2.7, 3: 2.7 }, TALL = { 1: 1.25, 2: 0.85, 3: 0.55 }, TIN = { 1: '#efb93f', 2: '#b4c0cb', 3: '#c07a45' }; this.party = !!list; this.guests = list ? function (x) {
      var s = self.cam.s, g = hill.on(END[0]).y; [2, 3, 1].forEach(function (pl) { var who = list.filter(function (p) { return p.place === pl; }), cx = END[0] + AT[pl], h = TALL[pl], w = 2.5; if (!who.length) return; w += (who.length - 1) * 0.6;
        var a = self.X(cx - w / 2, -1.2), b = self.X(cx + w / 2, -1.2), y = self.Y(g, -1.2), up = h * s, dx = self.X(0, 1.6) - self.X(0, 0), dy = self.Y(0, 1.6) - self.Y(0, 0); x.fillStyle = 'rgba(' + P.shadow + ',.30)'; poly(x, [[a, y], [b, y], [b + s, y + 0.4 * s], [a + s, y + 0.4 * s]]);
        x.fillStyle = '#fffaf0'; poly(x, [[a, y - up], [b, y - up], [b + dx, y - up + dy], [a + dx, y - up + dy]]); x.fillStyle = pl === 1 ? CORAL : '#2a4a93'; x.fillRect(a, y - up, b - a, up); x.fillStyle = CREAM; x.font = '600 ' + (Math.min(0.8, h * 0.72) * s).toFixed(1) + 'px Jost, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(pl, (a + b) / 2, y - up / 2 + 0.03 * s);
        who.forEach(function (p, i) { var k = A.mix(A.POSE.shrug, A.POSE.cheer, pl === 1 ? smooth((t - 0.9) / 0.6) : smooth((t - 1.5) / 0.7) * 0.8), wave = self.reduced ? 0 : Math.sin(t * 2.2 + pl) * 5; k.e0 += wave; k.e1 -= wave; var o = A.still(cx + (i - (who.length - 1) / 2) * 1.25, g + h, k, 62); o.lost = true; self.athlete(x, o, p); var c = [self.X(o.x, 0) , self.Y(o.y + 0.36 * B, 0)]; x.fillStyle = TIN[pl]; x.beginPath(); x.arc(c[0] + 0.02 * s, c[1], 0.20 * s, 0, TAU); x.fill(); x.strokeStyle = 'rgba(60,36,4,.35)'; x.lineWidth = Math.max(0.7, 0.03 * s); x.beginPath(); x.arc(c[0] + 0.02 * s, c[1], 0.14 * s, 0, TAU); x.stroke(); });
      });
    } : null;
  };
  V.front = function (x, t) {     // the nearest things of all: trees, and the backs of a few people who found a good place to watch
    var self = this, s = this.cam.s, z = -15, j = this.jump, joy = this.cheering(), k = 1.08, X = function (v) { return self.W / 2 + (v - self.cam.x) * s * k; }, base = function (v, d) { return self.Y(groundY(v) - d, NEAR); };
    [[-37, 6.5, 0, 6.4], [-31.5, 8, 3, 7.4], [-24, 8.5, 1, 6.6], [-20.5, 9.6, 2, 7.2], [-9, 8.6, 4, 5.4], [3.2, 9.5, 0, 6.6], [6.4, 11, 2, 7.8], [22, 10.6, 3, 6.6], [35, 9.6, 1, 6.2], [59, 7.4, 4, 6], [63, 8.4, 0, 7]].forEach(function (f) { var T2, q2, T = self.trees[f[2]], h = f[3] * s, q = h / T.h, px = X(f[0]); if (px < -160 || px > self.W + 90) return; var by = base(f[0], f[1]); x.save(); x.translate(px, by); x.transform(1, 0, -0.95, -0.80, 0, 0); T2 = self.treeShade[f[2]]; q2 = h / 200; x.drawImage(T2, -T2.w * q2 / 2, -203 * q2, T2.w * q2, T2.h * q2); x.restore(); x.drawImage(T, px - T.w * q / 2, by - h + 4, T.w * q, T.h * q); });
    var GROUPS = [[11.5, 5.6, 2], [18, 6.6, 3], [27.5, 5.8, 4], [38.5, 6.4, 3], [50, 5.7, 2], [56, 6.6, 3]], i, n = 0;
    GROUPS.forEach(function (g) { for (i = 0; i < g[2]; i++, n++) {
      var v = g[0] + i * 0.95 + hash(n + 70) * 0.35, small = hash(n + 74) < 0.3 ? 0.70 : 1, q = 1.02 * s * small, px = X(v), y = base(v, g[1] + hash(n + 72) * 0.5) + 1.7 * s; if (px < -40 || px > self.W + 40) continue; var up = joy && hash(n + 73) > 0.35 ? joy * (0.75 + 0.25 * Math.sin(t * 7 + n)) : 0, hop = up * Math.abs(Math.sin(t * 6 + n)) * 0.10 * q;
      x.fillStyle = 'rgba(12,20,60,.34)'; poly(x, [[px - 0.24 * q, y], [px + 0.24 * q, y], [px + 1.45 * q, y + 1.25 * q], [px + 1.0 * q, y + 1.3 * q]]); y -= hop;
      x.fillStyle = x.strokeStyle = P.body; x.lineCap = 'round'; limb(x, [px - 0.12 * q, y - 0.70 * q], 0.13 * q, [px - 0.14 * q, y - 0.05 * q], 0.095 * q); limb(x, [px + 0.12 * q, y - 0.70 * q], 0.13 * q, [px + 0.15 * q, y - 0.05 * q], 0.095 * q); limb(x, [px, y - 0.80 * q], 0.27 * q, [px, y - 1.28 * q], 0.215 * q);
      x.lineWidth = 0.15 * q; [-1, 1].forEach(function (k) { x.beginPath(); x.moveTo(px + k * 0.20 * q, y - 1.33 * q); x.lineTo(px + k * lerp(0.36, 0.40, up) * q, y - lerp(1.02, 1.62, up) * q); x.lineTo(px + k * lerp(0.30, 0.34, up) * q, y - lerp(0.76, 1.98, up) * q); x.stroke(); });
      x.beginPath(); x.arc(px, y - 1.68 * q, 0.175 * q, 0, TAU); x.fill(); x.fillStyle = mix(HATS[n % 6], P.body, 0.30); x.beginPath(); x.arc(px, y - 1.72 * q, 0.19 * q, Math.PI, 0); x.fill(); x.fillStyle = mix(CREAM, P.body, 0.20); x.fillRect(px - 0.19 * q, y - 1.74 * q, 0.38 * q, 0.06 * q); x.beginPath(); x.arc(px, y - 1.95 * q, 0.07 * q, 0, TAU); x.fill();
      if (n % 6 === 3) { x.strokeStyle = P.body; x.lineWidth = 0.05 * q; x.beginPath(); x.moveTo(px + 0.32 * q, y - 0.8 * q); x.lineTo(px + 0.42 * q, y - 2.7 * q); x.stroke(); pennant(x, px + 0.42 * q, y - 2.7 * q, 1.1 * q, 0.55 * q, self.reduced ? 0.6 : t + n, n); }
    } });
  };
  V.flakes = function (x, t, behind) {
    var L = this.jump.flakes(), T = this.jump.time(t), i, f, s = this.cam.s; if (this.reduced) return; x.fillStyle = 'rgb(' + P.flake + ')';
    for (i = 0; i < L.length; i++) { f = L[i]; var q = T - f.t0; if (q < 0 || q > f.l || (f.z > 0 || f.soft) !== behind) continue; var k = f.soft ? 3.2 : 1.5, e = (1 - Math.exp(-k * q)) / k, vx = f.x + f.vx * e, vy = f.y + f.vy * e - (f.soft ? 0.5 : 3.6) * q * q, u = q / f.l, px = this.X(vx, f.z), py = this.Y(vy, f.z);
      if (f.soft) { var r = f.r * (1 + 1.9 * u) * s * 1.5; x.globalAlpha = 0.62 * (1 - u) * (1 - u); x.drawImage(this.puff, px - r, py - r, r * 2, r * 2); } else { x.globalAlpha = clamp((1 - u) * 1.6, 0, 1) * 0.92; x.beginPath(); x.arc(px, py, Math.max(0.6, f.r * s), 0, TAU); x.fill(); } } x.globalAlpha = 1;
  };
  V.snowAir = function (x, t) { if (this.reduced) t = 3; var W = this.W, H = this.H, c = this.cam; x.fillStyle = 'rgb(' + P.flake + ')'; for (var i = 0; i < this.air.length; i++) { var f = this.air[i], z = f[2]; x.globalAlpha = 0.66 * z; x.beginPath(); x.arc(mod(f[0] * (W + 40) - c.x * this.PX * 0.30 * z + Math.sin(t * 0.7 + i) * 9, W + 40) - 20, mod(f[1] * H + t * 24 * z + c.y * this.PX * 0.30 * z, H), 1.6 * z, 0, TAU); x.fill(); } x.globalAlpha = 1; };

  /* ---------- the athlete: the start screen's skier, given a body that can turn over and round ---------- */
  V.shade = function (x, o) {      // the shadow on the snow: it comes up to meet the skis, and that is how you know when
    var s = this.cam.s, gx = o.com ? o.com[0] : o.x, up = o.com ? o.com[1] - (gx < 0.3 ? 0 : groundY(gx)) : 1, k = clamp(1 - (up - 1) / 13, 0.12, 1), g; if (o.phase === 'air' && gx < 0.6) return;
    if (o.phase === 'air') { gx += 0.05 * up; g = { x: gx, y: groundY(gx), a: hill.on(gx).a }; } else g = o.ground; x.save(); x.translate(this.X(g.x, -0.35), this.Y(g.y, -0.35)); x.rotate(-g.a); x.fillStyle = 'rgba(' + P.shadow + ',' + 0.46 * k * k + ')'; x.beginPath(); x.ellipse(0, 0, lerp(1.9, 1.05, k) * s, lerp(0.16, 0.13, k) * s + this.ky * 0.9 * s, 0, 0, TAU); x.fill(); x.restore();
  };
  var BASE = '#ffc861', BIB = '#fff6e4'; function bib(c) { var v = parseInt(c.slice(1), 16); return (v >> 16) + (v >> 8 & 255) + (v & 255) > 690 ? '#3a6fb8' : BIB; }          // an athlete in cream wears a blue one
  V.athlete = function (x, o, who) {
    var self = this, S = B * this.cam.s, J = o.J, cf = Math.cos(o.phi), sf = Math.sin(o.phi), ct = Math.cos(o.tilt), st = Math.sin(o.tilt), cp = Math.cos(o.psi), sp = Math.sin(o.psi), body = P.body, main = who.main, C = this.cam;
    var u = [-sf * ct, cf * ct, st], f0 = [cf, sf, 0], n = [-sf * st, cf * st, -ct], f = [f0[0] * cp + n[0] * sp, f0[1] * cp + n[1] * sp, n[2] * sp], r = [n[0] * cp - f0[0] * sp, n[1] * cp - f0[1] * sp, n[2] * cp];
    // in the air the figure alone is seen from a little more above than the hill is, so that skis pointing at us are still skis; on the snow the two agree
    var more = o.phase === 'air' ? smooth(o.p / 0.10) * (1 - smooth((o.p - 0.74) / 0.2)) : 0, kx = lerp(this.kx, -0.26, more), ky = lerp(this.ky, 0.36, more), hx = this.X(o.x, 0), hy = this.Y(o.y, 0), pt = function (v) { var a = v[0] * f[0] + v[1] * u[0] + v[2] * r[0], b = v[0] * f[1] + v[1] * u[1] + v[2] * r[1], c = v[0] * f[2] + v[1] * u[2] + v[2] * r[2]; return [hx + (a + kx * c) * S, hy - (b + ky * c) * S, c]; };
    var parts = [], add = function (z, fn) { parts.push([z, fn]); }, mid = function (a, b, t) { return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)]; }, col = function (c) { x.fillStyle = x.strokeStyle = self.rim || self.flat || c; }, wide = Math.abs(sp);
    [0, 1].forEach(function (i) {
      var s = i ? 1 : -1, hip = pt([0, 0, s * 0.045]), kn = pt(J['knee' + i]), an = pt(J['ank' + i]), so = J['sole' + i], pc = Math.cos(J['pitch' + i]), ps = Math.sin(J['pitch' + i]), sh = pt(J['sh' + i]), el = pt(J['elb' + i]), ha = pt(J['hand' + i]);
      var ski = function (d, h, w) { return pt([so[0] + pc * d - ps * h, so[1] + ps * d + pc * h, so[2] + w]); }, zs = (kn[2] + an[2]) / 2;
      if (!o.lost) add(zs + 0.004, function () { // a ski: dark on top, bright underneath, so it flashes as it goes over
        var up = -ps * f[2] + pc * u[2], W = 0.030, L = [[-0.42, 0.012], [-0.38, 0], [0.38, 0], [0.47, 0.018], [0.535, 0.066]], a = L.map(function (q) { return ski(q[0], q[1], -W); }), b = L.map(function (q) { return ski(q[0], q[1], W); }); col(up > 0.10 ? BASE : body); x.lineWidth = 0.026 * S; x.lineJoin = 'round'; x.beginPath(); a.concat(b.reverse()).forEach(function (q, i) { if (i) x.lineTo(q[0], q[1]); else x.moveTo(q[0], q[1]); }); x.closePath(); x.fill(); x.stroke();
      });
      add(zs, function () { col(body); limb(x, an, 0.050 * S, ski(0.055, 0.014, 0), 0.040 * S); limb(x, an, 0.050 * S, ski(-0.03, 0.014, 0), 0.036 * S); limb(x, kn, 0.066 * S, an, 0.048 * S); limb(x, hip, 0.090 * S, kn, 0.068 * S); if (!self.rim && !self.flat && r[2] * s < -0.25) { x.strokeStyle = main; x.lineWidth = 0.030 * S; x.lineCap = x.lineJoin = 'round'; x.beginPath(); x.moveTo(hip[0], hip[1]); x.lineTo(kn[0], kn[1]); x.lineTo(an[0], an[1]); x.stroke(); } });
      add((sh[2] + ha[2]) / 2 + (ha[2] < 0 ? -0.05 : 0.05), function () { col(who.coat ? '#fdfefe' : main); limb(x, sh, 0.058 * S, el, 0.047 * S); col(body); limb(x, el, 0.044 * S, ha, 0.036 * S); col(self.rim || mix(body, CREAM, 0.0)); x.beginPath(); x.arc(ha[0], ha[1], 0.042 * S, 0, TAU); x.fill(); });
    });
    add(0, function () { // hips and jacket: two ribs of it, so it broadens when the chest turns to us
      var a = pt([0, 0, -0.035]), b = pt([0, 0, 0.035]), c = pt([0.005, J.sho[1], -0.062]), d = pt([0.005, J.sho[1], 0.062]); col(body); limb(x, a, 0.088 * S, c, 0.085 * S); limb(x, b, 0.088 * S, d, 0.085 * S); poly(x, [a, b, d, c]); col(main); var e = mid(a, c, 0.26), g = mid(b, d, 0.26), h = mid(a, c, 0.94), i = mid(b, d, 0.94); limb(x, e, 0.090 * S, h, 0.094 * S); limb(x, g, 0.090 * S, i, 0.094 * S); poly(x, [e, g, i, h]);
      if (self.rim || self.flat) return; var chest = f[2] < 0, k = Math.abs(f[2]), q = chest ? 0.078 : -0.078, F = function (list) { return list.map(function (v) { return pt([q * (v[2] || 1), v[1], v[0]]); }); };
      // a light bib in front, a dark back with a bright yoke: whichever side is toward us, turning from edge on (nothing) to square (all of it)
      if (k > 0.10) { x.lineJoin = 'round'; x.lineWidth = 0.030 * S; if (chest) { col(who.trim || bib(main)); x.beginPath(); F([[-0.078, 0.31], [0.078, 0.31], [0.085, 0.09], [-0.085, 0.09]]).forEach(function (p, n) { if (n) x.lineTo(p[0], p[1]); else x.moveTo(p[0], p[1]); }); x.closePath(); x.fill(); x.stroke(); col(main); poly(x, F([[-0.045, 0.235], [0.045, 0.235], [0.045, 0.165], [-0.045, 0.165]])); }
        else { col(body); x.beginPath(); F([[-0.088, 0.215], [0.088, 0.215], [0.082, 0.06], [-0.082, 0.06]]).forEach(function (p, n) { if (n) x.lineTo(p[0], p[1]); else x.moveTo(p[0], p[1]); }); x.closePath(); x.fill(); x.stroke(); } }
    });
    var hd = pt(J.head), top = pt([J.head[0] + Math.sin(J.tip), J.head[1] + Math.cos(J.tip), 0]), face = pt([J.head[0] + Math.cos(J.tip), J.head[1] - Math.sin(J.tip), 0]);
    add(-0.012 * (u[2] < 0 ? 1 : 1) + (hd[2] - 0) * 0.5, function () { // head, toque and pompom
      var nk = pt([0, J.sho[1], 0]), R = 0.084 * S, an = Math.atan2(top[1] - hd[1], top[0] - hd[0]) + Math.PI / 2, c = clamp(((face[0] - hd[0]) * Math.cos(an) + (face[1] - hd[1]) * Math.sin(an)) / S, -1, 1); col(body); limb(x, nk, 0.05 * S, hd, 0.046 * S); x.save(); x.translate(hd[0], hd[1]); x.rotate(an); x.beginPath(); x.ellipse(0, 0, R * 0.94, R * 1.06, 0, 0, TAU); x.fill();
      col(main); x.beginPath(); x.moveTo(R * 1.02, -R * 0.13 * c - R * 0.05); x.bezierCurveTo(R * 1.02, -R * (1.35 - 0.1 * c), R * (0.45 - 0.70 * c), -R * 1.62, -R * 0.30 * c, -R * 1.52); x.bezierCurveTo(-R * (0.45 + 0.70 * c), -R * 1.62, -R * 1.02, -R * (1.35 + 0.1 * c), -R * 1.02, R * 0.13 * c - R * 0.05); x.closePath(); x.fill();
      col(who.trim || CREAM); x.lineWidth = R * 0.34; x.lineCap = 'round'; x.beginPath(); x.moveTo(R * 0.98, -R * 0.12 * c - R * 0.04); x.lineTo(-R * 0.98, R * 0.12 * c - R * 0.04); x.stroke(); x.beginPath(); x.arc(-R * 0.66 * c, -R * (1.62 - 0.14 * Math.abs(c)), R * 0.38, 0, TAU); x.fill(); x.restore();
    });
    parts.sort(function (a, b) { return b[0] - a[0]; });
    // the floodlight first: the whole figure a hair up and to the left, in the light's own colour; then the athlete over it
    x.save(); x.translate(-Math.max(0.8, 0.020 * S), -Math.max(0.8, 0.018 * S)); this.rim = this.flat || '#ffdcae'; parts.forEach(function (p) { p[1](); }); this.rim = null; x.restore(); parts.forEach(function (p) { p[1](); });
    if (o.ski) { x.save(); x.translate(this.X(o.ski.x, -0.6), this.Y(o.ski.y, -0.6)); x.rotate(-o.ski.a); x.strokeStyle = body; x.lineCap = 'round'; x.lineWidth = 0.045 * S; x.beginPath(); x.moveTo(-0.42 * S, -1); x.lineTo(0.42 * S, -1); x.quadraticCurveTo(0.5 * S, -1, 0.54 * S, -0.07 * S); x.stroke(); x.restore(); }
  };
  window.Venue = Venue;
})();
