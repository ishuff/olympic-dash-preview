/* Olympics Dash: the landscapes and athletes. Everything is drawn here in code; there are no image files.
   Distant layers are painted once into wide tiles that repeat, then slid past at different speeds. */
(function () {
  'use strict';

  var SKIES = {
    winter: [
      { id: 'alpenglow', ink: 'dark', sky: ['#3f5f8c', '#7f9cbf', '#e3b9ab', '#fbdcbc'], sun: '#fff0cf', glow: '255,214,170', sunAt: [0.78, 0.60],
        far: ['#a3aecb', '#f5cdbb'], mid: ['#7588b0', '#f9dccb'], hill: '#566c97', near: '#2f4870', haze: '#e6c6c0', tree: '#1d3355', snowOn: '#fbe6dc',
        ground: ['#fff6ee', '#f1ecf0', '#dde6f2', '#cfdcec'], back: ['#e9dfe6', '#cfd6e6'], shadow: '74,98,150', body: '#15243f', flake: '255,255,255' },
      { id: 'morning', ink: 'dark', sky: ['#3f83b4', '#86bbd4', '#cfe4e2', '#fcebc9'], sun: '#fffbe8', glow: '255,240,200', sunAt: [0.74, 0.46],
        far: ['#aec8da', '#fff3e0'], mid: ['#7fa5c4', '#fffaf1'], hill: '#5b88a6', near: '#33607d', haze: '#d9e8ea', tree: '#1c4058', snowOn: '#ffffff',
        ground: ['#ffffff', '#f3f8fb', '#e2edf5', '#d3e3ef'], back: ['#e6eff4', '#c9dcea'], shadow: '70,120,165', body: '#12293f', flake: '255,255,255' },
      { id: 'aurora', ink: 'light', night: true, sky: ['#0a1330', '#13294f', '#235272', '#6fa9a8'], sun: '#eaf6ee', glow: '150,220,205', sunAt: [0.89, 0.34],
        far: ['#2f5073', '#7fb0bd'], mid: ['#213f66', '#6a9db4'], hill: '#183358', near: '#0f2446', haze: '#4d8593', tree: '#081730', snowOn: '#9cc4d2',
        ground: ['#c4dde6', '#7fa5c0', '#345782', '#1d3560'], back: ['#6f9ab2', '#3f648c'], shadow: '14,34,74', body: '#07142b', flake: '225,240,250' }
    ],
    summer: [
      { id: 'sunrise', ink: 'light', sky: ['#315a83', '#6f9cb0', '#efc898', '#fce4b8'], sun: '#fff5d8', glow: '255,220,160', sunAt: [0.90, 0.60],
        far: ['#90a6b6', '#f0c8a2'], mid: ['#66858f', '#dfb795'], hill: '#4b6f78', near: '#2a4b52', haze: '#ecc9a0', tree: '#14313a', snowOn: '#e9b987',
        ground: ['#f0cc9c', '#8fafa9', '#295a66', '#123b47'], shadow: '10,40,52', body: '#0c2530', flake: '255,238,205' },
      { id: 'dusk', ink: 'light', sky: ['#28275a', '#6d4a7f', '#dd7c6c', '#fbc188'], sun: '#ffe2ad', glow: '255,180,120', sunAt: [0.72, 0.74],
        far: ['#94709a', '#eda08c'], mid: ['#65507f', '#c97f86'], hill: '#473e6c', near: '#2b2750', haze: '#e08d78', tree: '#17173a', snowOn: '#e08a78',
        ground: ['#f5af82', '#a8678a', '#40366a', '#1c1d45'], shadow: '18,16,50', body: '#100f2c', flake: '255,214,170' },
      { id: 'noon', ink: 'light', sky: ['#2472a8', '#66adcb', '#b9dcd8', '#f1f2d8'], sun: '#fffdee', glow: '255,250,215', sunAt: [0.89, 0.40],
        far: ['#97bac8', '#f3f2e2'], mid: ['#5f929c', '#a9c7b4'], hill: '#3f7f78', near: '#23594f', haze: '#cfe4d8', tree: '#103b38', snowOn: '#7fb08c',
        ground: ['#cfe8df', '#5fa9b5', '#185f74', '#0e4256'], shadow: '8,50,66', body: '#0a2a36', flake: '255,255,235' }
    ]
  };

  // the Maple Leaf, from the public-domain drawing of the national flag
  var LEAF_D = 'M-90 2030l45-863a95 95 0 0 0-111-98l-859 151 116-320a65 65 0 0 0-20-73l-941-762 212-99a65 65 0 0 0 34-79l-186-572 542 115a65 65 0 0 0 73-38l105-247 423 454a65 65 0 0 0 111-57l-204-1052 327 189a65 65 0 0 0 91-27l332-652 332 652a65 65 0 0 0 91 27l327-189-204 1052a65 65 0 0 0 111 57l423-454 105 247a65 65 0 0 0 73 38l542-115-186 572a65 65 0 0 0 34 79l212 99-941 762a65 65 0 0 0-20 73l116 320-859-151a95 95 0 0 0-111 98l45 863z', LEAF = new Path2D(LEAF_D);
  var RED = '#d6303a', CREAM = '#fff6ea', MEDAL = { bronze: '#c98350', silver: '#c9d3dc', gold: '#f0bd4a' };
  var PX = 11;                 // screen pixels for one metre of the course
  var TAU = Math.PI * 2;
  var FONT = 'Jost, "Avenir Next", sans-serif';

  function rng(seed) {
    var a = seed >>> 0;
    return function () { a = (a + 0x6D2B79F5) | 0; var t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  function hash(n) { return rng(Math.imul(n | 0, 2654435761 | 0) ^ 0x9E37)(); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function mod(a, b) { return ((a % b) + b) % b; }
  function rgba(hex, a) { var n = parseInt(hex.slice(1), 16); return 'rgba(' + (n >> 16) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')'; }
  function rgbOf(hex) { var n = parseInt(hex.slice(1), 16); return (n >> 16) + ',' + ((n >> 8) & 255) + ',' + (n & 255); }
  function smooth(t) { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }

  function makeTile(w, h, dpr, draw) {
    var c = document.createElement('canvas'); c.width = Math.ceil(w * dpr); c.height = Math.ceil(h * dpr);
    var x = c.getContext('2d'); x.scale(dpr, dpr); draw(x); c.w = w; c.h = h; return c;
  }
  function vgrad(x, y0, y1, stops) { var g = x.createLinearGradient(0, y0, 0, y1); stops.forEach(function (s) { g.addColorStop(s[0], s[1]); }); return g; }
  function poly(x, pts) { x.beginPath(); pts.forEach(function (p, i) { if (i) x.lineTo(p[0], p[1]); else x.moveTo(p[0], p[1]); }); x.closePath(); x.fill(); }

  /* ---------- landscape pieces ---------- */
  function mountain(x, r, px, base, h, shade, lit, haze) {
    var wl = h * lerp(0.95, 1.45, r()), wr = h * lerp(0.95, 1.45, r()), N = 13, L = [], R = [], i, t, y, j;
    for (i = 0; i <= N; i++) {
      t = i / N; j = (i === 0 || i === N) ? 0 : (r() - 0.5) * h * 0.055;
      L.push([px - wl * (1 - t), base - h * Math.pow(t, 1.32) + j]);
      j = (i === 0 || i === N) ? 0 : (r() - 0.5) * h * 0.055;
      R.push([px + wr * (1 - t), base - h * Math.pow(t, 1.32) + j]);
    }
    x.fillStyle = vgrad(x, base - h, base, [[0, shade], [0.45, shade], [1, haze]]);
    poly(x, L.concat(R.slice().reverse()));
    // the sunlit face: down the right-hand ridge, then back up a wandering spine
    var spine = [], sx, steps = 9, drift = lerp(-0.10, 0.16, r());
    for (i = 1; i <= steps; i++) {
      t = i / steps; y = base - h * (1 - t);
      sx = px + h * drift * t + (i % 2 ? 1 : -1) * h * lerp(0.03, 0.10, r()) * Math.sqrt(t);
      spine.push([sx, y]);
    }
    x.fillStyle = vgrad(x, base - h, base, [[0, lit], [0.35, lit], [0.95, rgba(haze, 0)]]);
    poly(x, R.slice().reverse().concat(spine.slice().reverse()));
    // gullies on the lit face, light catching the shaded one
    for (i = 0; i < 4; i++) {
      t = lerp(0.14, 0.62, (i + r() * 0.8) / 4); y = base - h * (1 - t);
      var spread = 1 - Math.pow(1 - t, 1 / 1.32), gx = px + wr * spread * lerp(0.35, 0.8, r()), len = h * lerp(0.12, 0.26, r());
      x.fillStyle = vgrad(x, y, y + len, [[0, rgba(shade, 0.62)], [1, rgba(shade, 0)]]);
      poly(x, [[gx, y], [gx + len * 0.20, y + len * 0.34], [gx + len * 0.34, y + len * 0.95], [gx + len * 0.12, y + len * 0.62], [gx + len * 0.02, y + len * 1.1], [gx - len * 0.05, y + len * 0.4]]);
      var lx = px - wl * spread * lerp(0.2, 0.75, r());
      x.fillStyle = vgrad(x, y, y + len, [[0, rgba(lit, 0.42)], [1, rgba(lit, 0)]]);
      poly(x, [[lx, y], [lx + len * 0.05, y + len * 0.42], [lx - len * 0.06, y + len * 1.1], [lx - len * 0.12, y + len * 0.6], [lx - len * 0.30, y + len * 0.95], [lx - len * 0.15, y + len * 0.32]]);
    }
  }
  function range(x, r, TW, n, base, hMin, hMax, shade, lit, haze) {
    var list = [];
    for (var i = 0; i < n; i++) list.push({ p: (i + 0.5 + (r() - 0.5) * 0.7) * TW / n, h: lerp(hMin, hMax, Math.pow(r(), 1.2)), s: Math.floor(r() * 1e9) });
    list.sort(function (a, b) { return b.h - a.h; });
    list.forEach(function (m) { [-TW, 0, TW].forEach(function (o) { mountain(x, rng(m.s), m.p + o, base, m.h, shade, lit, haze); }); });
  }
  function rolling(r, TW, amp) {
    var a = [r() * TAU, r() * TAU, r() * TAU];
    return function (px) { var u = px / TW * TAU; return amp * (0.55 * Math.sin(u * 2 + a[0]) + 0.3 * Math.sin(u * 5 + a[1]) + 0.15 * Math.sin(u * 11 + a[2])); };
  }
  function hillFill(x, TW, H, f, color) { x.fillStyle = color; x.beginPath(); x.moveTo(-2, H); for (var i = -2; i <= TW + 6; i += 6) x.lineTo(i, f(i)); x.lineTo(TW + 6, H); x.closePath(); x.fill(); }

  function spruce(x, px, y, h, w, r) {
    var n = clamp(Math.round(h / 7), 5, 11);
    var side = function (s) {
      var pts = [];
      for (var i = 1; i <= n; i++) {
        var t = i / n, half = w * Math.pow(t, 0.88) * lerp(0.82, 1.12, r()) / 2, yy = y - h + h * 0.95 * t;
        pts.push([px + s * half, yy + h * 0.018], [px + s * half * lerp(0.42, 0.56, r()), yy - h * 0.012]);
      }
      return pts;
    };
    var R = side(1), L = side(-1).reverse();
    x.beginPath(); x.moveTo(px, y - h);
    R.forEach(function (p) { x.lineTo(p[0], p[1]); });
    x.lineTo(px + w * 0.05, y - h * 0.05); x.lineTo(px + w * 0.05, y + 2); x.lineTo(px - w * 0.05, y + 2); x.lineTo(px - w * 0.05, y - h * 0.05);
    L.forEach(function (p) { x.lineTo(p[0], p[1]); });
    x.closePath(); x.fill();
  }
  function forest(x, r, TW, f, color, count, hMin, hMax, clump) {
    x.fillStyle = color;
    for (var i = 0; i < count; i++) {
      var px = r() * TW, dense = 0.5 + 0.5 * Math.sin(px / TW * TAU * 3 + clump);
      if (r() > 0.25 + dense * 0.8) continue;
      var h = lerp(hMin, hMax, r() * 0.6 + dense * 0.4), s = Math.floor(r() * 1e9);
      for (var o = -TW; o <= TW; o += TW) if (px + o > -60 && px + o < TW + 60) spruce(x, px + o, f(px) + 3, h, h * 0.40, rng(s));
    }
  }
  function mist(x, TW, H, y0, y1, color, a) { x.save(); x.globalCompositeOperation = 'source-atop'; x.fillStyle = vgrad(x, y0, y1, [[0, rgba(color, 0)], [1, rgba(color, a)]]); x.fillRect(0, 0, TW, H); x.restore(); }

  function cabin(x, px, y, dark, snow, glow) {
    x.fillStyle = dark; x.fillRect(px, y - 13, 26, 15);
    poly(x, [[px - 4, y - 12], [px + 7, y - 24], [px + 24, y - 24], [px + 31, y - 12]]);
    x.fillRect(px + 18, y - 30, 4, 8);
    if (snow) { x.fillStyle = snow; poly(x, [[px - 5, y - 12], [px + 7, y - 25.5], [px + 24, y - 25.5], [px + 32, y - 12], [px + 28, y - 13.5], [px + 22, y - 21], [px + 9, y - 21], [px, y - 13]]); }
    x.fillStyle = glow; x.fillRect(px + 5, y - 9, 5, 5); x.fillRect(px + 15, y - 9, 5, 5);
  }
  function moose(x, px, y, s, color) {
    x.save(); x.translate(px, y); x.scale(s, s); x.fillStyle = color; x.strokeStyle = color; x.lineCap = 'round';
    x.beginPath(); x.moveTo(-15, -19); x.bezierCurveTo(-13, -25, -4, -24, 1, -27); x.bezierCurveTo(6, -31, 11, -29, 13, -25);
    x.lineTo(19, -27); x.bezierCurveTo(22, -28, 24, -26, 27, -21); x.bezierCurveTo(28, -18, 25, -17, 23, -19); x.lineTo(18, -20.5);
    x.lineTo(17, -16); x.lineTo(14, -18); x.bezierCurveTo(10, -12, 3, -12, -4, -13); x.bezierCurveTo(-10, -12, -15, -12, -15, -19); x.fill();
    x.lineWidth = 2.1; [[-12, -15, -13, -7, -12, 0], [-9, -15, -8, -7, -9, 0], [7, -15, 8, -7, 7, 0], [11, -16, 12, -8, 12, 0]].forEach(function (l) { x.beginPath(); x.moveTo(l[0], l[1]); x.lineTo(l[2], l[3]); x.lineTo(l[4], l[5]); x.stroke(); });
    x.beginPath(); x.moveTo(19, -26); x.bezierCurveTo(14, -29, 9, -33, 9, -38); x.lineTo(12, -35); x.lineTo(13, -39); x.lineTo(15, -35); x.lineTo(18, -38); x.lineTo(18.5, -33); x.bezierCurveTo(20, -30, 21, -28, 21, -26); x.fill();
    x.beginPath(); x.moveTo(20, -26); x.bezierCurveTo(23, -29, 27, -31, 29, -36); x.lineTo(27, -34); x.lineTo(26, -37); x.lineTo(24, -33); x.lineTo(22, -35); x.lineTo(21, -30); x.fill();
    x.restore();
  }
  // a wind-bent pine on bare rock, the way northern lakes have them
  function windPine(x, px, y, h, r, dark) {
    x.strokeStyle = dark; x.fillStyle = dark; x.lineCap = 'round';
    var lean = h * 0.16, i, at = function (t) { return [px - lean * t * t * 1.6 + h * 0.05 * Math.sin(t * 4), y - h * t]; };
    for (i = 0; i < 12; i++) { var a = at(i / 12), b = at((i + 1) / 12); x.lineWidth = lerp(h * 0.05, h * 0.012, i / 12); x.beginPath(); x.moveTo(a[0], a[1]); x.lineTo(b[0], b[1]); x.stroke(); }
    // heavy boughs, flat beneath and domed above, streaming to the lee side
    for (i = 0; i < 6; i++) {
      var t = lerp(0.40, 1.0, i / 5), p = at(t), len = h * lerp(0.44, 0.15, Math.pow(i / 5, 1.2)) * lerp(0.82, 1.12, r());
      for (var s = -1; s <= 1; s += 2) {
        var L = len * (s < 0 ? 1.2 : (i % 2 ? 0.62 : 0.34)), th = h * lerp(0.085, 0.06, i / 5) * (s < 0 ? 1 : 0.8), y0 = p[1] + h * 0.02, tip = [p[0] + s * L, y0 - h * 0.02];
        x.beginPath(); x.moveTo(p[0] - s * h * 0.03, y0 + h * 0.03);
        x.lineTo(p[0] - s * h * 0.02, y0 - th * 0.7); x.quadraticCurveTo(p[0] + s * L * 0.18, y0 - th * 1.5, p[0] + s * L * 0.36, y0 - th * 0.85); x.quadraticCurveTo(p[0] + s * L * 0.52, y0 - th * 1.5, p[0] + s * L * 0.68, y0 - th * 0.75); x.quadraticCurveTo(p[0] + s * L * 0.84, y0 - th * 1.15, tip[0], tip[1]);
        x.quadraticCurveTo(p[0] + s * L * 0.8, y0 + th * 0.18, p[0] + s * L * 0.62, y0 - th * 0.02); x.quadraticCurveTo(p[0] + s * L * 0.42, y0 + th * 0.42, p[0] + s * L * 0.26, y0 + th * 0.06); x.closePath(); x.fill();
      }
    }
  }

  /* ---------- athletes ---------- */
  function limb(x, a, wa, b, wb) {
    var dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1, an = Math.atan2(dy, dx), k = Math.asin(clamp((wa - wb) / d, -1, 1));
    x.beginPath(); x.arc(a[0], a[1], wa, an + Math.PI / 2 - k, an - Math.PI / 2 + k); x.arc(b[0], b[1], wb, an - Math.PI / 2 + k, an + Math.PI / 2 - k); x.closePath(); x.fill();
  }
  function between(a, b, t) { return [lerp(a[0], b[0], t), lerp(a[1], b[1], t)]; }
  // joints in units of about one body height, y down
  var SKI = {
    glide: { ank: [0.00, -0.05], knee: [0.13, -0.27], hip: [-0.07, -0.47], sho: [0.09, -0.80], head: [0.17, -0.96], elb: [0.24, -0.66], hand: [0.36, -0.56], pole: [-0.02, -0.10], elb2: [0.17, -0.62], hand2: [0.31, -0.50] },
    tuck: { ank: [0.00, -0.05], knee: [0.18, -0.25], hip: [-0.17, -0.37], sho: [0.17, -0.55], head: [0.31, -0.62], elb: [0.30, -0.40], hand: [0.44, -0.47], pole: [-0.42, -0.38], elb2: [0.27, -0.38], hand2: [0.41, -0.45] },
    wobble: { ank: [0.00, -0.05], knee: [0.10, -0.28], hip: [-0.14, -0.46], sho: [-0.17, -0.82], head: [-0.13, -0.99], elb: [0.04, -0.98], hand: [0.17, -1.13], pole: [0.52, -0.86], elb2: [-0.36, -0.78], hand2: [-0.50, -0.92] },
    cheer: { ank: [0.00, -0.05], knee: [0.05, -0.30], hip: [-0.02, -0.53], sho: [0.01, -0.87], head: [0.05, -1.05], elb: [0.15, -1.04], hand: [0.20, -1.24], pole: [0.44, -1.62], elb2: [-0.13, -1.03], hand2: [-0.20, -1.23] }
  };
  // Science mode puts everyone in a lab coat: white, open at the back, its tails in the wind, and safety glasses.
  var COAT = '#fdfefe', FOLD = 'rgba(40,62,96,.30)', GLASS = '#8fe0e6', FAR = '#c3d0e2';
  function tails(x, a, b, back, len, flap, s) {        // from the waist: a the front edge, b the back edge, back: which way the wind takes it
    var e = back * (0.10 + 0.035 * flap) * s, f = [b[0] + e, b[1] + len], g = [a[0] + e * 0.25, a[1] + len * 0.92]; x.fillStyle = COAT; x.beginPath(); x.moveTo(a[0], a[1]); x.quadraticCurveTo(a[0] + e * 0.05, a[1] + len * 0.5, g[0], g[1]); x.quadraticCurveTo((f[0] + g[0]) / 2, (f[1] + g[1]) / 2 + 0.03 * s * flap, f[0], f[1]); x.quadraticCurveTo(b[0] + e * 0.35, b[1] + len * 0.45, b[0], b[1]); x.closePath(); x.fill();
    x.strokeStyle = FOLD; x.lineWidth = 0.010 * s; x.beginPath(); x.moveTo((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + len * 0.15); x.lineTo((f[0] + g[0]) / 2, (f[1] + g[1]) / 2 - len * 0.06); x.stroke();
  }
  function skier(x, s, w, t, col, ghost) {
    var coat = Scene.lab && !ghost;
    var p = {}, k, n, bob = Math.sin(t * 2.1) * 0.006;
    for (k in SKI.glide) { p[k] = [0, 0]; for (n in w) { p[k][0] += SKI[n][k][0] * w[n] * s; p[k][1] += SKI[n][k][1] * w[n] * s; } if (k !== 'ank' && k !== 'knee') p[k][1] += bob * s; }
    x.fillStyle = x.strokeStyle = col; x.lineCap = 'round'; x.lineJoin = 'round';
    x.lineWidth = 0.034 * s; x.beginPath(); x.moveTo(-0.62 * s, 0); x.lineTo(0.55 * s, 0); x.quadraticCurveTo(0.70 * s, -0.005 * s, 0.76 * s, -0.075 * s); x.stroke();
    x.lineWidth = 0.016 * s; x.beginPath(); x.moveTo(p.hand2[0], p.hand2[1]); x.lineTo(p.hand2[0] + (p.pole[0] - p.hand[0]) * lerp(1, -0.9, w.cheer), p.hand2[1] + p.pole[1] - p.hand[1]); x.stroke();
    limb(x, p.elb2, 0.042 * s, p.hand2, 0.034 * s); if (coat) { x.fillStyle = FAR; limb(x, p.elb2, 0.050 * s, between(p.elb2, p.hand2, 0.72), 0.044 * s); } limb(x, p.sho, (coat ? 0.064 : 0.055) * s, p.elb2, (coat ? 0.050 : 0.042) * s); x.fillStyle = col;        // the far arm, its sleeve in shade
    limb(x, [p.ank[0] + 0.01 * s, p.ank[1]], 0.045 * s, [p.ank[0] + 0.07 * s, -0.035 * s], 0.036 * s);
    limb(x, p.knee, 0.068 * s, p.ank, 0.046 * s); limb(x, p.hip, 0.098 * s, p.knee, 0.070 * s);
    limb(x, p.hip, 0.092 * s, p.sho, 0.108 * s);
    if (coat) { tails(x, [p.hip[0] + 0.085 * s, p.hip[1] - 0.02 * s], [p.hip[0] - 0.095 * s, p.hip[1] - 0.04 * s], -1, 0.23 * s, Math.sin(t * 7), s); x.fillStyle = COAT; limb(x, p.hip, 0.098 * s, p.sho, 0.110 * s); x.fillStyle = RED; limb(x, between(p.hip, p.sho, 0.93), 0.062 * s, between(p.hip, p.sho, 1.10), 0.058 * s); x.fillStyle = col; }
    else if (!ghost) { x.fillStyle = RED; limb(x, between(p.hip, p.sho, 0.42), 0.093 * s, between(p.hip, p.sho, 0.88), 0.101 * s); x.fillStyle = col; }
    if (coat) { x.fillStyle = FOLD; limb(x, p.sho, 0.070 * s, p.elb, 0.056 * s); x.fillStyle = col; limb(x, p.elb, 0.046 * s, p.hand, 0.036 * s); x.fillStyle = COAT; } limb(x, p.sho, 0.062 * s, p.elb, 0.050 * s); if (coat) { limb(x, p.elb, 0.050 * s, between(p.elb, p.hand, 0.72), 0.044 * s); x.fillStyle = col; } else limb(x, p.elb, 0.046 * s, p.hand, 0.036 * s);
    x.lineWidth = 0.018 * s; x.beginPath(); x.moveTo(p.hand[0], p.hand[1]); x.lineTo(p.pole[0], p.pole[1]); x.stroke();
    // head, toque and pompom
    var r = 0.082 * s, an = Math.atan2(p.head[1] - p.sho[1], p.head[0] - p.sho[0]) + Math.PI / 2;
    limb(x, coat ? between(p.sho, p.head, 0.62) : p.sho, 0.05 * s, p.head, 0.045 * s); x.beginPath(); x.ellipse(p.head[0], p.head[1], r * 0.92, r * 1.06, an * 0.4, 0, TAU); x.fill();
    x.save(); x.translate(p.head[0], p.head[1]); x.rotate(an * 0.5); x.fillStyle = ghost ? col : RED;
    x.beginPath(); x.moveTo(r * 1.02, -r * 0.18); x.bezierCurveTo(r * 0.98, -r * 1.25, -r * 0.35, -r * 1.62, -r * 0.95, -r * 0.85); x.bezierCurveTo(-r * 1.15, -r * 0.5, -r * 1.08, -r * 0.1, -r * 1.02, r * 0.08); x.closePath(); x.fill();
    if (!ghost) { x.strokeStyle = x.fillStyle = CREAM; x.lineWidth = r * 0.34; x.beginPath(); x.moveTo(r * 0.98, -r * 0.16); x.lineTo(-r, r * 0.06); x.stroke(); }
    x.beginPath(); x.arc(-r * 0.72, -r * 1.42, r * 0.36, 0, TAU); x.fill(); if (coat) { x.fillStyle = GLASS; x.beginPath(); x.ellipse(r * 0.62, r * 0.20, r * 0.42, r * 0.24, 0.05, 0, TAU); x.fill(); } x.restore();
  }
  // A single sculler. The boat goes right; the rower sits facing left, as rowers do.
  function sculler(x, s, phase, cheer, col, ghost) {
    var c = mod(phase, 1), drive = c < 0.40, u = drive ? smooth(c / 0.40) : 1 - smooth((c - 0.40) / 0.60);   // 0 at the catch, 1 at the finish of the stroke
    var seat = lerp(-0.13, 0.20, smooth(u * 1.5)), swing = lerp(-0.42, 0.34, smooth(u * 1.25 - 0.18)), arm = smooth(u * 1.9 - 0.85);
    seat = lerp(seat, 0.14, cheer); swing = lerp(swing, 0.10, cheer);
    var hip = [seat * s, -0.12 * s], sho = [hip[0] + Math.sin(swing) * 0.40 * s, hip[1] - Math.cos(swing) * 0.40 * s];
    var foot = [-0.56 * s, -0.10 * s], d = Math.hypot(hip[0] - foot[0], hip[1] - foot[1]), L = 0.385 * s, kh = Math.sqrt(Math.max(0, L * L - d * d / 4));
    var knee = [(hip[0] + foot[0]) / 2, (hip[1] + foot[1]) / 2 - kh], reach = lerp(0.42, 0.10, arm) * s;
    var hand = [sho[0] - reach * 0.93, lerp(-0.265, -0.325, u) * s + (drive ? 0 : 0.035 * s)], wave = Math.sin(phase * TAU * 0.5) * 0.03 * s;
    hand = [lerp(hand[0], sho[0] - 0.20 * s, cheer), lerp(hand[1], sho[1] - 0.44 * s + wave, cheer)];
    var hd = [sho[0] - 0.035 * s, sho[1] - 0.165 * s], piv = [-0.10 * s, -0.17 * s], hx = lerp(lerp(-0.62, -0.02, u), -0.20, cheer) * s;
    var bx = piv[0] - (hx - piv[0]) * 1.75, lift = lerp(drive && c > 0.02 && c < 0.38 ? 0 : 1, 0, cheer), nearY = (lift ? 0.07 : 0.165) * s, farY = (lift ? -0.17 : -0.10) * s;
    x.lineCap = 'round';
    var oar = function (y, w, k) {
      x.strokeStyle = col; x.lineWidth = w; x.beginPath(); x.moveTo(hx, -0.24 * s); x.lineTo(piv[0], piv[1]); x.lineTo(bx * k, y); x.stroke();
      x.save(); x.translate(bx * k, y); x.rotate(Math.atan2(y - piv[1], bx * k - piv[0])); x.fillStyle = ghost ? col : RED; x.beginPath(); x.ellipse(0.06 * s, 0, 0.115 * s, (lift ? 0.020 : 0.042) * s, 0, 0, TAU); x.fill(); x.restore();
    };
    oar(farY, 0.014 * s, 0.86);
    x.fillStyle = col; x.beginPath(); x.moveTo(-1.62 * s, -0.045 * s); x.quadraticCurveTo(-0.7 * s, -0.115 * s, 0, -0.105 * s); x.quadraticCurveTo(0.9 * s, -0.110 * s, 1.72 * s, -0.050 * s); x.quadraticCurveTo(0.8 * s, 0.045 * s, 0, 0.045 * s); x.quadraticCurveTo(-0.9 * s, 0.045 * s, -1.62 * s, -0.045 * s); x.fill();
    if (!ghost) {
      x.fillStyle = CREAM; x.beginPath(); x.moveTo(-1.5 * s, -0.048 * s); x.quadraticCurveTo(0, -0.085 * s, 1.6 * s, -0.052 * s); x.quadraticCurveTo(0, -0.045 * s, -1.5 * s, -0.048 * s); x.fill();
      x.fillStyle = RED; x.beginPath(); x.arc(1.72 * s, -0.052 * s, 0.032 * s, 0, TAU); x.fill(); x.fillStyle = col;
    }
    limb(x, knee, 0.058 * s, foot, 0.040 * s); limb(x, hip, 0.085 * s, knee, 0.062 * s); limb(x, hip, 0.082 * s, sho, 0.094 * s);
    var coat = Scene.lab && !ghost; if (coat) { tails(x, [hip[0] - 0.05 * s, hip[1] - 0.02 * s], [hip[0] + 0.082 * s, hip[1] - 0.05 * s], 1, 0.075 * s, Math.sin(phase * TAU), s); x.fillStyle = COAT; limb(x, hip, 0.086 * s, sho, 0.097 * s); x.fillStyle = RED; limb(x, between(hip, sho, 0.94), 0.054 * s, between(hip, sho, 1.10), 0.050 * s); x.fillStyle = col; }
    else if (!ghost) { x.fillStyle = RED; limb(x, between(hip, sho, 0.32), 0.080 * s, between(hip, sho, 0.9), 0.088 * s); x.fillStyle = col; }
    var elb = [lerp(sho[0], hand[0], 0.5) + arm * 0.16 * s * (1 - cheer), lerp(sho[1], hand[1], 0.5) + (0.03 + arm * 0.05) * s * (1 - cheer)];
    if (coat) { x.fillStyle = FOLD; limb(x, sho, 0.060 * s, elb, 0.048 * s); x.fillStyle = col; limb(x, elb, 0.038 * s, hand, 0.030 * s); x.fillStyle = COAT; } limb(x, sho, 0.052 * s, elb, 0.042 * s); if (coat) { limb(x, elb, 0.042 * s, between(elb, hand, 0.72), 0.037 * s); x.fillStyle = col; } else limb(x, elb, 0.038 * s, hand, 0.030 * s);
    if (cheer > 0.2) { var e2 = [sho[0] + 0.15 * s, sho[1] - 0.18 * s * cheer], h2 = [sho[0] + 0.20 * s, lerp(sho[1], sho[1] - 0.42 * s - wave, cheer)]; if (coat) x.fillStyle = COAT; limb(x, sho, 0.050 * s, e2, 0.038 * s); x.fillStyle = col; limb(x, e2, 0.036 * s, h2, 0.030 * s); }
    limb(x, coat ? between(sho, hd, 0.55) : sho, 0.045 * s, hd, 0.042 * s); x.beginPath(); x.ellipse(hd[0], hd[1], 0.072 * s, 0.084 * s, 0, 0, TAU); x.fill();
    x.fillStyle = ghost ? col : CREAM; x.beginPath(); x.arc(hd[0], hd[1] - 0.018 * s, 0.080 * s, Math.PI, 0); x.lineTo(hd[0] - 0.135 * s, hd[1] - 0.010 * s); x.closePath(); x.fill(); if (coat) { x.fillStyle = GLASS; x.beginPath(); x.ellipse(hd[0] - 0.050 * s, hd[1] + 0.012 * s, 0.030 * s, 0.018 * s, 0, 0, TAU); x.fill(); }
    oar(nearY, 0.018 * s, 1);
    return { bx: bx, by: nearY, dip: !lift };
  }

  /* ---------- the scene ---------- */
  function Scene(canvas, opts) {
    this.c = canvas; this.x = canvas.getContext('2d', { alpha: false }); this.reduced = !!(opts && opts.reduced);
    this.cap = 2; this.t = 0; this.gy = this.gyT = 300; this.w = { glide: 1, tuck: 0, wobble: 0, cheer: 0 }; this.phase = 0; this.slow = 0.016; this.frames = 0; this.flakes = [];
    for (var i = 0; i < 70; i++) this.flakes.push([hash(i + 1), hash(i + 101), lerp(0.4, 1, hash(i + 201))]);
    this.reset(); this.resize();
  }
  Scene.SKIES = SKIES; Scene.MEDAL = MEDAL; Scene.LEAF = LEAF_D;
  Scene.kit = { rng: rng, hash: hash, lerp: lerp, clamp: clamp, mod: mod, rgba: rgba, smooth: smooth, tile: makeTile, poly: poly, limb: limb, spruce: spruce, windPine: windPine, range: range, RED: RED, CREAM: CREAM, FONT: FONT };   // for above.js
  var S = Scene.prototype;

  S.reset = function () { this.cam = 0; this.vel = 0; this.gates = []; this.parts = []; this.trail = []; this.move = null; this.finishX = null; this.finished = false; this.dist = 0; this.wT = 'glide'; this.wob = 0; };
  S.resize = function () {
    var b = this.c.getBoundingClientRect(), dpr = Math.min(window.devicePixelRatio || 1, this.cap);
    if (!b.width || !b.height || (this.W === b.width && this.H === b.height && this.dpr === dpr)) return;
    var rebuild = this.dpr !== dpr; this.W = b.width; this.H = b.height; this.dpr = dpr; this.c.width = Math.round(b.width * dpr); this.c.height = Math.round(b.height * dpr);
    this.ax = Math.min(this.W * 0.36, 420); this.size = clamp(this.W * 0.165, 56, 80);
    if (this.world && rebuild) this.build();
  };
  S.setWorld = function (world, skyIndex, seed) { this.world = world; this.pal = SKIES[world][skyIndex % SKIES[world].length]; this.seed = seed || 7; this.reset(); this.build(); };
  S.build = function () {
    var P = this.pal, d = this.dpr, r = rng(this.seed * 977 + 5), win = this.world === 'winter', self = this, FW = 1500, NW = 2100, i;
    this.L = {};
    this.L.far = makeTile(FW, 260, d, function (x) { range(x, r, FW, 8, 262, 110, win ? 246 : 215, P.far[0], P.far[1], P.haze); });
    this.L.mid = makeTile(FW, 210, d, function (x) { range(x, r, FW, 11, 212, 60, win ? 186 : 140, P.mid[0], P.mid[1], P.haze); });
    this.L.hill = makeTile(FW, 130, d, function (x) {
      var f0 = rolling(r, FW, 20), f = function (p) { return 58 + f0(p); }; hillFill(x, FW, 130, f, P.hill); forest(x, r, FW, f, P.hill, 420, 9, 21, 1); mist(x, FW, 130, 34, 122, P.haze, 0.75);
    });
    this.L.near = makeTile(NW, 170, d, function (x) {
      var f0 = rolling(r, NW, win ? 20 : 11), f = function (p) { return (win ? 92 : 122) + f0(p); };
      hillFill(x, NW, 170, f, P.near); forest(x, r, NW, f, P.near, win ? 230 : 330, 24, win ? 66 : 62, 2.2);
      if (win) cabin(x, NW * 0.72, f(NW * 0.72 + 12) + 6, P.tree, P.snowOn, '#ffd27a'); else cabin(x, NW * 0.46, f(NW * 0.46) + 24, P.tree, null, '#ffd27a');
      mist(x, NW, 170, win ? 70 : 96, 168, P.haze, win ? 0.55 : 0.30);
    });
    this.sun = makeTile(420, 420, 1, function (x) {
      var g = x.createRadialGradient(210, 210, 0, 210, 210, 210); g.addColorStop(0, 'rgba(' + P.glow + ',.95)'); g.addColorStop(0.12, 'rgba(' + P.glow + ',.55)'); g.addColorStop(0.42, 'rgba(' + P.glow + ',.18)'); g.addColorStop(1, 'rgba(' + P.glow + ',0)'); x.fillStyle = g; x.fillRect(0, 0, 420, 420);
    });
    this.trees = []; this.treeShade = [];
    [0, 1, 2, 3, 4].forEach(function (i) {
      var h = lerp(74, 128, hash(i + 40 + self.seed)), w = h * lerp(0.36, 0.46, hash(i + 60));
      var draw = function (color, snow) {
        return makeTile(w + 16, h + 8, d, function (x) {
          x.fillStyle = color; spruce(x, w / 2 + 8, h + 3, h, w, rng(i * 31 + 3)); if (!snow) return;
          x.globalCompositeOperation = 'source-atop'; x.lineCap = 'round'; var q = rng(i * 77 + 9), n = Math.round(h / 8);
          for (var k = 1; k <= n; k++) for (var s = -1; s <= 1; s += 2) {
            var t = k / n, hw = w * Math.pow(t, 0.88) / 2, yy = 3 + h * 0.95 * t, mx = w / 2 + 8;
            x.strokeStyle = rgba(P.snowOn, s > 0 ? 0.95 : 0.34); x.lineWidth = lerp(1.6, 4.2, t) * (s > 0 ? 1 : 0.7);
            x.beginPath(); x.moveTo(mx + s * hw * 0.14, yy - h * 0.055 + q() * 2); x.quadraticCurveTo(mx + s * hw * 0.6, yy - h * 0.04, mx + s * hw * 1.02, yy + h * 0.008); x.stroke();
          }
        });
      };
      self.trees.push(draw(P.tree, win)); self.treeShade.push(draw('rgb(' + P.shadow + ')', false));
    });
    if (!win) this.isles = [0, 1, 2].map(function (i) {
      return makeTile(230, 150, d, function (x) {
        var q = rng(i * 91 + self.seed), cx = 115; x.fillStyle = P.tree;
        x.beginPath(); x.moveTo(18, 141); x.bezierCurveTo(40, 128, 62, 131, 80, 124); x.bezierCurveTo(104, 116, 132, 120, 152, 127); x.bezierCurveTo(176, 129, 196, 134, 214, 141); x.closePath(); x.fill();
        x.fillStyle = rgba(P.snowOn, 0.5); x.beginPath(); x.moveTo(118, 121); x.bezierCurveTo(140, 121, 150, 128, 170, 130); x.bezierCurveTo(186, 132, 198, 136, 210, 140); x.bezierCurveTo(180, 138, 150, 137, 118, 121); x.fill();
        windPine(x, cx - 6, 125, lerp(82, 112, q()), q, P.tree); if (i !== 1) windPine(x, cx + 34, 129, lerp(46, 64, q()), q, P.tree); if (i === 2) windPine(x, cx - 44, 131, 50, q, P.tree);
      });
    });
    if (P.night) { this.stars = []; for (i = 0; i < 90; i++) this.stars.push([hash(i + 500), Math.pow(hash(i + 700), 1.4), hash(i + 900)]); }
  };

  S.profile = function (wx) { return 9 * Math.sin(wx / 190) + 5 * Math.sin(wx / 83 + 1); };
  S.groundAt = function (sx) { return this.world === 'winter' ? this.gy + (sx - this.ax) * 0.115 + this.profile(this.cam + sx) - this.profile(this.cam + this.ax) : this.gy; };
  S.setGround = function (y, now) { this.gyT = y; if (now || this.reduced) this.gy = y; };

  S.pose = function (k) { this.wT = k; };

  // Carry the athlete `metres` forward. Coloured flags stand exactly where the medal lines are crossed.
  S.surge = function (from, metres, lines) {
    var self = this, x0 = this.cam; this.dist = from + metres;
    lines.forEach(function (l) { if (l.at > from && l.at <= from + metres) self.gates.push({ x: x0 + (l.at - from) * PX + self.ax, kind: l.kind }); });
    if (this.reduced) { this.cam = x0 + metres * PX; this.gates = []; return; }
    this.move = { t: 0, d: 2.7, x0: x0, dx: metres * PX }; this.wT = 'tuck';
  };
  S.stumble = function () { this.wT = 'wobble'; this.wob = 1.5; if (!this.reduced) this.burst(this.ax, this.gy, 18, this.pal.flake, 1); };
  S.finish = function (gold) {
    this.finishX = this.cam + this.ax + (this.reduced ? 40 : 300); this.gold = gold; this.finished = true;
    if (this.reduced) { this.wT = 'cheer'; return; }
    this.move = { t: 0, d: 3.0, x0: this.cam, dx: 340, end: true }; this.wT = 'tuck';
  };
  S.burst = function (x, y, n, rgb, k) { for (var i = 0; i < n && this.parts.length < 150; i++) this.parts.push({ x: this.cam + x, y: y - this.gy, vx: this.vel * 0.6 + (Math.random() - 0.5) * 130 * k, vy: -Math.random() * 120 * k - 20, l: 1, d: lerp(0.9, 1.9, Math.random()), r: lerp(1, 3, Math.random()), c: rgb, g: 160 }); };
  S.confetti = function () { var cs = ['214,48,58', '255,250,240', '240,189,74']; for (var i = 0; i < 80; i++) this.parts.push({ x: this.cam + Math.random() * this.W, y: -this.gy - Math.random() * 170, vx: (Math.random() - 0.5) * 30, vy: 40 + Math.random() * 50, l: 1, d: 0.15, r: 2.6 + Math.random() * 1.6, c: cs[i % 3], g: 8, flat: Math.random() * 6 }); };

  S.step = function (dt) {
    var self = this, k, tot = 0, before = this.cam; this.t += dt;
    this.gy += (this.gyT - this.gy) * (1 - Math.exp(-dt * 5));
    if (this.move) {
      var m = this.move; m.t += dt; var u = clamp(m.t / m.d, 0, 1), e = m.end ? 1 - Math.pow(1 - u, 2.4) : (u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2);
      this.cam = m.x0 + m.dx * e;
      if (u >= 1) { this.move = null; this.wT = m.end ? 'cheer' : 'glide'; if (m.end && this.gold) this.confetti(); }
    } else if (!this.reduced && !this.finished) this.cam += (this.world === 'winter' ? 34 : 24) * dt;
    this.vel = dt ? (this.cam - before) / dt : 0;
    if (this.wob > 0) { this.wob -= dt; if (this.wob <= 0 && this.wT === 'wobble') this.wT = 'glide'; }
    for (k in this.w) { this.w[k] += ((k === this.wT ? 1 : 0) - this.w[k]) * (this.reduced ? 1 : 1 - Math.exp(-dt * 7)); tot += this.w[k]; }
    for (k in this.w) this.w[k] /= tot;
    if (!this.reduced) this.phase += dt * (this.move && !this.move.end ? 0.95 : this.wT === 'wobble' ? 0.15 : 0.36);
    if (!this.reduced) {
      if (this.world === 'winter' && this.vel > 90) { var n = this.vel > 300 ? 4 : 1; while (n-- && this.parts.length < 150) this.parts.push({ x: this.cam + this.ax - 24 - Math.random() * 14, y: -2, vx: this.vel * 0.45 + Math.random() * 60, vy: -14 - Math.random() * Math.min(80, this.vel * 0.18), l: 1, d: 1.7, r: 0.8 + Math.random() * 2.1, c: this.pal.flake, g: 90 }); }
      this.gates.forEach(function (g) { if (!g.done && self.cam + self.ax >= g.x) { g.done = true; self.burst(self.ax, self.gy - 24, 26, rgbOf(MEDAL[g.kind]), 1.3); } });
    }
    this.parts = this.parts.filter(function (p) { p.l -= p.d * dt; p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; return p.l > 0; });
  };

  function strip(x, tile, off, y, W) { for (var s = -mod(off, tile.w); s < W; s += tile.w) x.drawImage(tile, s, y, tile.w, tile.h); }

  S.draw = function () {
    var x = this.x, W = this.W, H = this.H, P = this.pal, gy = this.gy, win = this.world === 'winter', cam = this.cam, t = this.t;
    x.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    var hor = win ? gy + 6 : gy - 46;      // where the far layers meet the snow, or the far shore
    x.fillStyle = vgrad(x, 0, hor - 40, [[0, P.sky[0]], [0.42, P.sky[1]], [0.80, P.sky[2]], [1, P.sky[3]]]); x.fillRect(0, 0, W, hor + 40);
    if (P.night) this.night(x, W, hor, t);
    var sx = W * P.sunAt[0], sy = hor * P.sunAt[1], g = Math.max(330, W * 0.5);
    x.drawImage(this.sun, sx - g / 2, sy - g / 2, g, g); x.fillStyle = P.sun; x.beginPath();
    if (P.night) { x.arc(sx, sy, 12, -1.9, 1.9); x.arc(sx - 6.5, sy, 11.6, 1.38, -1.38, true); } else x.arc(sx, sy, 17, 0, TAU);
    x.fill();
    this.clouds(x, W, hor, t);
    strip(x, this.L.far, cam * 0.035, hor - 252, W);
    strip(x, this.L.mid, cam * 0.075 + 300, hor - 198, W);
    this.geese(x, W, hor, t);
    strip(x, this.L.hill, cam * 0.15, hor - (win ? 116 : 84), W);
    if (win) { strip(x, this.L.near, cam * 0.32, hor - 128, W); this.snowfield(x, W, H, P, gy, cam); }
    else this.lake(x, W, H, P, gy, hor, cam, t);
    this.props(x, W, P, cam, t, win);
    var ax = this.ax, ay = this.groundAt(ax), o, sz;
    if (win) {
      var slope = Math.atan2(this.groundAt(ax + 14) - this.groundAt(ax - 14), 28);
      x.save(); x.translate(ax, ay + 2); x.transform(1, 0.115, 1.5, -0.38, 0, 0); x.globalAlpha = 0.26; skier(x, this.size, this.w, t, 'rgb(' + P.shadow + ')', true); x.restore();
      x.save(); x.translate(ax, ay); x.rotate(slope - this.w.wobble * 0.10 * Math.sin(t * 9)); skier(x, this.size, this.w, t, P.body, false); x.restore();
    } else {
      var bob = this.reduced ? 0 : Math.sin(t * 1.3) * 1.2, che = smooth(this.w.cheer); sz = this.size * 0.86;
      x.save(); x.translate(ax, ay + bob + 5); x.scale(1, -0.72); x.globalAlpha = 0.30; sculler(x, sz, this.phase, che, P.body, true); x.restore();
      x.save(); x.translate(ax, ay + bob); x.rotate(this.w.wobble * 0.05 * Math.sin(t * 8)); o = sculler(x, sz, this.phase, che, P.body, false); x.restore();
      this.wake(x, ax, ay, sz, o, P);
    }
    this.particles(x, gy, cam);
    this.air(x, W, H, gy, t, P, win);
  };

  S.night = function (x, W, hor, t) {
    for (var i = 0; i < this.stars.length; i++) { var s = this.stars[i], z = s[2] > 0.8 ? 1.8 : 1.1; x.fillStyle = 'rgba(235,245,255,' + (0.35 + 0.4 * s[2] + (this.reduced ? 0 : 0.18 * Math.sin(t * (0.6 + s[2]) + i))) + ')'; x.fillRect(s[0] * W, s[1] * hor * 0.75, z, z); }
    x.save(); x.globalCompositeOperation = 'lighter'; if (this.reduced) t = 4;
    [[0.34, 92, '80,230,170', 0.26, 0], [0.24, 74, '90,200,215', 0.16, 2.1], [0.42, 60, '150,120,220', 0.11, 4]].forEach(function (a) {
      var step = 9; for (var px = -step; px < W + step; px += step) {
        var y = hor * a[0] + Math.sin(px / 88 + a[4] + t * 0.13) * 20 + Math.sin(px / 37 + t * 0.21 + a[4]) * 7, h = a[1] * (0.65 + 0.35 * Math.sin(px / 51 + t * 0.3 + a[4])), al = a[3] * (0.55 + 0.45 * Math.sin(px / 67 - t * 0.17 + a[4]));
        x.fillStyle = vgrad(x, y - h, y + 14, [[0, 'rgba(' + a[2] + ',0)'], [0.8, 'rgba(' + a[2] + ',' + al + ')'], [1, 'rgba(' + a[2] + ',0)']]); x.fillRect(px, y - h, step, h + 14);
      }
    }); x.restore();
  };
  S.clouds = function (x, W, hor, t) {
    if (this.pal.night) return; x.fillStyle = rgba(this.pal.sky[3], 0.30);
    for (var i = 0; i < 6; i++) { var span = W + 340, px = mod(hash(i + 31) * span + (this.reduced ? 0 : t * (2 + i * 0.5)) - this.cam * 0.012, span) - 170, y = hor * lerp(0.24, 0.66, hash(i + 51)), w = lerp(70, 160, hash(i + 71)); x.beginPath(); x.ellipse(px, y, w, 2.6, 0, 0, TAU); x.fill(); x.beginPath(); x.ellipse(px + w * 0.35, y + 6, w * 0.6, 2, 0, 0, TAU); x.fill(); }
  };
  S.geese = function (x, W, hor, t) {
    if (this.pal.night) return; var span = W + 600, px = mod(t * 13 + this.seed * 131, span) - 100, y = hor * 0.40 + Math.sin(t * 0.3) * 5;
    if (this.reduced) { px = W * 0.3; t = 1; } x.strokeStyle = rgba(this.pal.body, 0.62); x.lineWidth = 1.5; x.lineCap = 'round';
    [[0, 0], [-13, -6], [-13, 7], [-26, -12], [-27, 14], [-40, -17], [-41, 22]].forEach(function (g, i) { var f = Math.sin(t * 6 + i * 0.9) * 3.2, gx = px + g[0], g_ = y + g[1] * 0.8; x.beginPath(); x.moveTo(gx - 5, g_ - f); x.quadraticCurveTo(gx - 1, g_ - f * 0.2 - 1, gx, g_); x.quadraticCurveTo(gx + 2, g_ - f * 0.2 - 1, gx + 4, g_ - f); x.moveTo(gx - 2, g_ + 0.4); x.lineTo(gx + 5, g_ - 0.2); x.stroke(); });
  };
  S.snowfield = function (x, W, H, P, gy, cam) {
    var self = this, px, i, c2 = cam * 0.6, f = function (sx) { var w = c2 + sx; return gy - 20 + (sx - self.ax) * 0.075 + 11 * Math.sin(w / 170 + 2) + 5 * Math.sin(w / 71); };
    // a farther roll of snow with its own trees, and now and then a moose on the crest
    var mc = 1500, m = Math.floor((c2 + W) / mc), mx = (m + 0.3) * mc - c2; if (mx > -50 && mx < W + 50) moose(x, mx, f(mx) + 3, 1.05, P.tree);
    this.stand(x, W, c2, 118, 0.62, 0.50, f, 9000, 0.86);
    x.fillStyle = vgrad(x, gy - 50, gy + 50, [[0, P.back[0]], [1, P.back[1]]]); x.beginPath(); x.moveTo(0, H); for (px = 0; px <= W + 10; px += 10) x.lineTo(px, f(px)); x.lineTo(W + 10, H); x.fill();
    this.stand(x, W, cam, 172, 0.66, 1.0, function (s) { return self.groundAt(s) + 1; }, 100, 1);
    var top = gy - 40; x.fillStyle = vgrad(x, top, H, [[0, P.ground[0]], [clamp((P.ink === 'light' ? 46 : 74) / (H - top), 0, 0.19), P.ground[1]], [clamp((P.ink === 'light' ? 84 : 150) / (H - top), 0.2, 0.7), P.ground[2]], [1, P.ground[3]]]);
    x.beginPath(); x.moveTo(0, H); for (px = 0; px <= W + 8; px += 8) x.lineTo(px, this.groundAt(px)); x.lineTo(W + 8, H); x.fill();
    this.shadows(x, W, cam, 172, 0.66, 100);
    x.strokeStyle = 'rgba(' + P.shadow + ',.30)'; x.lineWidth = 1.3; [2.5, 5].forEach(function (o) { x.beginPath(); x.moveTo(-4, self.groundAt(-4) + o); for (px = 4; px <= self.ax - 16; px += 8) x.lineTo(px, self.groundAt(px) + o); x.stroke(); });
    x.fillStyle = 'rgba(' + P.shadow + ',.055)'; for (i = 0; i < 3; i++) { x.beginPath(); x.moveTo(0, H); for (px = 0; px <= W + 16; px += 16) x.lineTo(px, gy + 62 + i * 74 + (px - this.ax) * 0.09 + 12 * Math.sin((cam * (1.15 + i * 0.15) + px) / (150 + i * 40) + i * 2)); x.lineTo(W + 16, H); x.fill(); }
  };
  S.eachTree = function (W, cam, cell, chance, salt, scale, fn) {
    for (var c = Math.floor((cam - 300) / cell); c <= (cam + W + 260) / cell; c++) {
      if (hash(c + salt + this.seed * 13) > chance) continue;
      for (var k = 0; k < 2; k++) { var h = hash(c * 3 + k + salt * 2); if (k && h > 0.55) continue; fn((c + hash(c * 7 + k + salt)) * cell - cam, Math.floor(h * 4.99), scale * lerp(0.62, 1.06, hash(c * 11 + k + salt))); }
    }
  };
  S.stand = function (x, W, cam, cell, chance, scale, f, salt, alpha) { var self = this; x.globalAlpha = alpha; this.eachTree(W, cam, cell, chance, salt, scale, function (sx, i, s) { var T = self.trees[i]; if (sx < -80 || sx > W + 80) return; x.drawImage(T, sx - T.w * s / 2, f(sx) - T.h * s + 4, T.w * s, T.h * s); }); x.globalAlpha = 1; };
  S.shadows = function (x, W, cam, cell, chance, salt) { var self = this; x.globalAlpha = this.pal.night ? 0.22 : 0.17; this.eachTree(W, cam, cell, chance, salt, 1, function (sx, i, s) { var T = self.treeShade[i]; x.save(); x.translate(sx, self.groundAt(sx) + 2); x.transform(1, 0.115, 1.5, -0.42, 0, 0); x.drawImage(T, -T.w * s / 2, -T.h * s + 4, T.w * s, T.h * s); x.restore(); }); x.globalAlpha = 1; };

  S.lake = function (x, W, H, P, gy, hor, cam, t) {
    var near = this.L.near, i, px, y, u, w, gl = this.reduced ? 0 : t, top = hor - 2;
    strip(x, near, cam * 0.30, hor - 146, W);
    x.fillStyle = vgrad(x, top, H, [[0, P.ground[0]], [clamp(42 / (H - top), 0, 0.19), P.ground[1]], [clamp(84 / (H - top), 0.2, 0.6), P.ground[2]], [1, P.ground[3]]]); x.fillRect(0, top, W, H - top);
    // the shore and the far peaks, turned over in the water
    x.save(); x.beginPath(); x.rect(0, top, W, 130); x.clip(); x.translate(0, top); x.scale(1, -0.62); x.globalAlpha = 0.20; strip(x, this.L.mid, cam * 0.075 + 300, -196, W); x.globalAlpha = 0.42; strip(x, near, cam * 0.30, -144, W); x.restore();
    x.fillStyle = vgrad(x, top, top + 5, [[0, rgba(P.sky[3], 0.75)], [1, rgba(P.sky[3], 0)]]); x.fillRect(0, top, W, 5);
    var sx = W * P.sunAt[0]; x.fillStyle = P.sun;   // sunlight on the water
    for (i = 0; i < 46; i++) { u = i / 46; var f = Math.sin(gl * (1.1 + hash(i) * 1.6) + i * 2.4); if (f < -0.3) continue; y = top + 4 + Math.pow(u, 1.25) * 112; w = (5 + hash(i + 9) * 17) * (0.6 + u); x.globalAlpha = (0.62 - u * 0.52) * (0.5 + 0.5 * f); x.beginPath(); x.ellipse(sx + (hash(i + 33) - 0.5) * (14 + u * 88), y, w, 0.9 + u * 0.7, 0, 0, TAU); x.fill(); }
    x.globalAlpha = 1;
    var c2 = cam * 0.52, cell = 520;                // small islands with bent pines
    for (var c = Math.floor((c2 - 240) / cell); c <= (c2 + W + 240) / cell; c++) {
      if (hash(c + 71 + this.seed) > 0.72) continue; var T = this.isles[Math.floor(hash(c + 17) * 2.99)], s = lerp(0.62, 0.92, hash(c + 23)); px = (c + 0.2 + hash(c + 5) * 0.6) * cell - c2; y = hor + 13;
      x.save(); x.translate(px, y + 1); x.scale(1, -0.55); x.globalAlpha = 0.34; x.drawImage(T, -115 * s, -141 * s, 230 * s, 150 * s); x.restore();
      x.drawImage(T, -115 * s + px, y - 141 * s, 230 * s, 150 * s);
    }
    for (i = 0; i < 34; i++) { u = i / 34; y = hor + 14 + Math.pow(u, 1.15) * (H - hor); px = mod(hash(i + 301) * (W + 160) - cam * lerp(0.55, 1.5, u), W + 160) - 80; w = lerp(12, 62, hash(i + 77)) * (0.6 + u); x.strokeStyle = rgba(P.sky[3], lerp(0.24, 0.035, u)); x.lineWidth = 1 + u * 0.6; x.beginPath(); x.moveTo(px - w / 2, y); x.quadraticCurveTo(px, y - 1.6 + Math.sin(gl + i) * 1.1, px + w / 2, y); x.stroke(); }
    x.fillStyle = vgrad(x, hor - 26, hor + 20, [[0, rgba(P.haze, 0)], [0.55, rgba(P.haze, 0.42)], [1, rgba(P.haze, 0)]]); x.fillRect(0, hor - 26, W, 46);
    // lane buoys, near and far
    [[gy - 15, 0.94, 96, 1.7], [gy + 33, 1.12, 116, 3.0]].forEach(function (b, k) { var o = cam * b[1], n = Math.floor(o / b[2]); for (px = -mod(o, b[2]); px < W + 20; px += b[2], n++) { var by = b[0] + Math.sin(gl * 1.4 + n) * 0.9; x.fillStyle = mod(n, 5) === 0 ? RED : '#fff3e2'; x.globalAlpha = k ? 1 : 0.8; x.beginPath(); x.arc(px, by, b[3], Math.PI, 0); x.fill(); x.globalAlpha = 0.25; x.fillRect(px - b[3], by + 1, b[3] * 2, 1.2); } x.globalAlpha = 1; });
    this.loon(x, W, P, gy, cam, gl);
  };
  S.loon = function (x, W, P, gy, cam, t) {
    var cell = 1700, c = Math.floor((cam * 0.8 + W) / cell), px = (c + 0.2) * cell - cam * 0.8, y = gy - 27 + Math.sin(t * 1.1); if (px < -60 || px > W + 60) return;
    x.save(); x.translate(px, y); x.fillStyle = P.body; x.beginPath(); x.moveTo(-13, -1); x.bezierCurveTo(-10, -7, 2, -8, 8, -4); x.bezierCurveTo(9, -8, 8, -12, 11, -14); x.bezierCurveTo(14, -15, 15, -13, 15.5, -12); x.lineTo(21, -11); x.lineTo(15.5, -10); x.bezierCurveTo(13, -9, 13, -5, 12, -1); x.quadraticCurveTo(0, 2, -13, -1); x.fill(); x.fillStyle = '#fff3e2'; x.fillRect(9, -7, 3.4, 1.3); for (var i = 0; i < 5; i++) x.fillRect(-7 + i * 3, -4.5 + (i % 2), 1.2, 1.2); x.restore();
  };
  S.wake = function (x, ax, ay, sz, o, P) {
    var self = this, v = clamp(this.vel / 500, 0, 1); x.strokeStyle = rgba(P.sky[3], 0.42); x.lineWidth = 1.2;
    for (var i = 0; i < 4; i++) { var l = sz * (0.8 + v * 2.2) * (0.5 + i * 0.35); x.globalAlpha = (1 - i / 4) * (0.45 + v * 0.55); x.beginPath(); x.moveTo(ax - sz * 1.4, ay + 1 + i * 2.6); x.lineTo(ax - sz * 1.4 - l, ay + 2 + i * 4.2); x.stroke(); }
    if (!this.reduced) {                            // puddles left by the blades drift astern
      if (o.dip) this.dipAt = [this.cam + ax + o.bx, ay + o.by - this.gy]; else if (this.dipAt) { this.trail.push({ x: this.dipAt[0], y: this.dipAt[1], l: 1 }); this.dipAt = null; }
      this.trail = this.trail.filter(function (p) { p.l -= 0.007; var px = p.x - self.cam; if (p.l <= 0 || px < -40) return false; x.globalAlpha = p.l * 0.5; x.beginPath(); x.ellipse(px, p.y + self.gy, 4 + (1 - p.l) * 26, 1.2 + (1 - p.l) * 4, 0, 0, TAU); x.stroke(); return true; });
    } x.globalAlpha = 1;
  };
  S.flag = function (x, px, y, w, h, t) {           // a small Maple Leaf flag moving in the wind
    var n = 12, wave = function (u) { return Math.sin(u * 4 - t * 5) * h * 0.09 * u; };
    for (var i = 0; i < n; i++) { var u = i / n, v = Math.min(1, (i + 1.1) / n); x.fillStyle = u < 0.25 || u >= 0.75 ? RED : '#fffaf2'; poly(x, [[px + u * w, y + wave(u)], [px + v * w, y + wave(v)], [px + v * w, y + h + wave(v)], [px + u * w, y + h + wave(u)]]); }
    x.save(); x.translate(px + w * 0.5, y + h * 0.5 + wave(0.5)); x.scale(h / 5200, h / 5200); x.fillStyle = RED; x.fill(LEAF); x.restore();
  };
  S.props = function (x, W, P, cam, t, win) {
    var self = this, i; if (this.reduced) t = 0.6; x.lineCap = 'round';
    if (win) for (var cell = 430, c = Math.floor((cam - 40) / cell); c <= (cam + W + 40) / cell; c++) {   // course gates
      var p = (c + 0.62) * cell - cam, y1 = this.groundAt(p), y2 = this.groundAt(p + 24), col = mod(c, 2) ? RED : '#2f6fb0';
      if (this.finishX !== null && Math.abs(p + cam - this.finishX - 25) < 130) continue;
      x.strokeStyle = x.fillStyle = col; x.lineWidth = 1.8; x.beginPath(); x.moveTo(p, y1 + 2); x.lineTo(p + 1, y1 - 34); x.moveTo(p + 24, y2 + 2); x.lineTo(p + 25, y2 - 34); x.stroke(); poly(x, [[p + 1, y1 - 33], [p + 25, y2 - 33], [p + 25, y2 - 20], [p + 1, y1 - 20]]);
    }
    this.gates.forEach(function (g) {
      var px = g.x - cam; if (px < -60 || px > W + 60) return; var y = self.groundAt(px);
      x.strokeStyle = P.body; x.lineWidth = 2.2; x.beginPath(); x.moveTo(px, y + 3); x.lineTo(px, y - 92); x.stroke();
      x.fillStyle = MEDAL[g.kind]; var pts = []; for (i = 0; i <= 8; i++) pts.push([px + i * 4.4, y - 91 + Math.sin(i * 0.7 - t * 5) * i * 0.35]); for (i = 8; i >= 0; i--) pts.push([px + i * 4.4, y - 64 - i * 0.9 + Math.sin(i * 0.7 - t * 5) * i * 0.35]); poly(x, pts);
      x.beginPath(); x.arc(px, y - 95, 3.6, 0, TAU); x.fill();
    });
    if (this.finishX === null || this.bare) return;
    var a = this.finishX - cam, b = a + 78, ya = this.groundAt(a), yb = this.groundAt(b), topY = Math.min(ya, yb) - 120; if (a > W + 80 || b < -80) return;
    x.strokeStyle = P.body; x.lineWidth = 3; x.beginPath(); x.moveTo(a, ya + 3); x.lineTo(a, topY - 17); x.moveTo(b, yb + 3); x.lineTo(b, topY - 17); x.stroke();
    x.fillStyle = RED; x.fillRect(a, topY, 78, 27); x.fillStyle = '#fffaf2'; x.font = '600 10px ' + FONT; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('ARRIV\u00c9E', (a + b) / 2, topY + 8.5); x.fillText('FINISH', (a + b) / 2, topY + 19.5);
    this.flag(x, a, topY - 18, 27, 14, t); this.flag(x, b, topY - 18, 27, 14, t + 0.7);
  };
  S.particles = function (x, gy, cam) {
    for (var i = 0; i < this.parts.length; i++) {
      var p = this.parts[i], q; x.globalAlpha = clamp(p.l * 1.4, 0, 1) * 0.8; x.fillStyle = 'rgb(' + p.c + ')';
      if (p.flat !== undefined) { q = Math.cos(this.t * 4 + p.flat); x.save(); x.translate(p.x - cam, p.y + gy); x.rotate(p.flat + this.t * 2); x.fillRect(-p.r, -p.r * 0.5 * q, p.r * 2, p.r * q); x.restore(); }
      else { x.beginPath(); x.arc(p.x - cam, p.y + gy, p.r, 0, TAU); x.fill(); }
    } x.globalAlpha = 1;
  };
  S.air = function (x, W, H, gy, t, P, win) {       // snow in the air, or motes in low sun; it thins out over the words
    if (this.reduced) t = 3; var n = win ? this.flakes.length : 16, base = gy + 50; x.fillStyle = 'rgb(' + P.flake + ')';
    for (var i = 0; i < n; i++) { var f = this.flakes[i], z = f[2], px = mod(f[0] * (W + 40) - this.cam * z * 0.9 + Math.sin(t * 0.7 + i) * 9, W + 40) - 20, y = win ? (f[1] * H + t * 26 * z) % H : f[1] * gy + Math.sin(t * 0.5 + i) * 10, fade = y > base ? clamp(1 - (y - base) / 90, 0, 1) : 1; if (fade <= 0) continue; x.globalAlpha = (win ? 0.75 : 0.4) * z * fade; x.beginPath(); x.arc(px, y, (win ? 1.7 : 1.2) * z, 0, TAU); x.fill(); } x.globalAlpha = 1;
  };
  S.frame = function (now) {
    var dt = this.last ? (now - this.last) / 1000 : 0.016; this.last = now; if (!this.world || !this.W) return;
    if (this.frames++ > 40 && dt < 0.2) { this.slow = this.slow * 0.97 + dt * 0.03; if (this.frames % 90 === 0 && this.slow > 0.026 && this.cap > 1.25) { this.cap -= 0.5; this.slow = 0.016; this.resize(); } }
    this.step(Math.min(dt, 0.05)); this.draw();
  };
  window.Scene = Scene;
})();
