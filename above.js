/* Olympics Dash, racing together: the same lake and the same snow as the start screen, with the camera risen straight up.
   Colours come from Scene.SKIES and the trees, pines and peaks from art.js, so the two views stay one place at one hour.
   Near your boat the picture is true to scale; farther off, rivals, lines and the finish are drawn closer than they are (never out
   of order), so everybody stays in the picture. The metres beside each name are the true gap. */
(function () {
  'use strict';
  var Q = Scene.kit, rng = Q.rng, hash = Q.hash, lerp = Q.lerp, clamp = Q.clamp, mod = Q.mod, rgba = Q.rgba, smooth = Q.smooth, tile = Q.tile, poly = Q.poly, limb = Q.limb, RED = Q.RED, CREAM = Q.CREAM, FONT = Q.FONT, GOLD = Scene.MEDAL.gold, TAU = Math.PI * 2;
  var VEST = ['#f2b84b', '#6fd0c0', '#f7f1e4', '#b99aef', '#7dbdf2', '#a9d46c', '#f29dc0', '#cdb083'];      // rivals differ in vest and blades only; red is always you
  var SCALE = { summer: 16, winter: 13 }, LAY = -2.05;     // pixels to a metre; the angle at which the low sun lays a tree's shadow down
  function pal(world, sky) { var a = Scene.SKIES[world]; return a[mod(sky || 0, a.length)]; }
  function mix(a, b, t) { var p = parseInt(a.slice(1), 16), q = parseInt(b.slice(1), 16), c = function (s) { return Math.round(lerp((p >> s) & 255, (q >> s) & 255, t)); }; return '#' + ((1 << 24) + (c(16) << 16) + (c(8) << 8) + c(0)).toString(16).slice(1); }
  function wrap(x, h, fn) { for (var o = -h; o <= h; o += h) { x.save(); x.translate(0, o); fn(); x.restore(); } }          // carries on across the seam of a repeating tile

  /* ---------- things seen from above ---------- */
  function treeTop(x, cx, cy, r, P, q, win) { // the side view's spruce looking down its trunk: tiers of uneven boughs, a sunlit side and a shaded side like the peaks
    var h = rng(q + 1), lit = win ? P.snowOn : mix(P.near, P.snowOn, 0.34), dim = win ? mix(P.tree, P.snowOn, 0.20) : mix(P.tree, P.near, 0.45), n = 13;
    for (var tier = 0; tier < 3; tier++) for (var i = 0; i < n; i++) {
      var a = (i + 0.3 * h() + tier * 0.5) / n * TAU, d = r * [1, 0.72, 0.42][tier] * lerp(0.74, 1, h()), sun = 0.5 + 0.5 * Math.cos(a + 0.75), w = 0.30, c = Math.cos, e = Math.sin;
      x.fillStyle = tier === 0 ? P.tree : mix(tier === 1 ? P.tree : dim, lit, smooth(clamp(sun * 1.5 - 0.55, 0, 1)) * (tier === 1 ? 0.75 : 1)); poly(x, [[cx, cy], [cx + c(a - w) * d * 0.55, cy + e(a - w) * d * 0.55], [cx + c(a) * d, cy + e(a) * d], [cx + c(a + w) * d * 0.55, cy + e(a + w) * d * 0.55]]);
    }
  }
  function loon(x, cx, cy, s, P, chick) {
    x.save(); x.translate(cx, cy); x.scale(s, s); x.strokeStyle = rgba(P.sky[3], 0.45); x.lineWidth = 0.9; x.beginPath(); x.moveTo(-3, 6); x.lineTo(-8, 18); x.moveTo(3, 6); x.lineTo(8, 18); x.stroke();
    x.fillStyle = P.body; x.beginPath(); x.moveTo(0, -7); x.bezierCurveTo(6, -5, 5.5, 5, 0, 12); x.bezierCurveTo(-5.5, 5, -6, -5, 0, -7); x.fill(); x.beginPath(); x.ellipse(0, -9.5, 2.5, 3.6, 0, 0, TAU); x.fill(); x.beginPath(); x.moveTo(-0.9, -12); x.lineTo(0, -17.5); x.lineTo(0.9, -12); x.fill();
    if (!chick) { x.fillStyle = '#fff3e2'; for (var i = 0; i < 4; i++) for (var k = -1; k <= 1; k += 2) x.fillRect(k * (1.5 + (i % 2)) - 0.6, -3 + i * 2.9, 1.2, 1.2); x.fillRect(-2.2, -7.2, 4.4, 1); } x.restore();
  }
  function canoe(x, cx, cy, s, an, P) {
    x.save(); x.translate(cx, cy); x.rotate(an); x.scale(s, s); x.fillStyle = 'rgba(' + P.shadow + ',.35)'; x.beginPath(); x.ellipse(-4, 3, 6, 26, 0, 0, TAU); x.fill();
    var hull = function (w, h) { x.beginPath(); x.moveTo(0, -h); x.quadraticCurveTo(w * 1.3, -6, w, 6); x.quadraticCurveTo(w * 0.7, h * 0.74, 0, h); x.quadraticCurveTo(-w * 0.7, h * 0.74, -w, 6); x.quadraticCurveTo(-w * 1.3, -6, 0, -h); x.fill(); };
    x.fillStyle = RED; hull(7, 27); x.fillStyle = P.body; hull(4.8, 22); x.strokeStyle = '#e6c999'; x.lineWidth = 1.1; [-12, 0, 12].forEach(function (y) { x.beginPath(); x.moveTo(-4.6, y); x.lineTo(4.6, y); x.stroke(); });
    [-8, 9].forEach(function (y, i) { x.fillStyle = i ? P.near : CREAM; x.beginPath(); x.ellipse(0, y, 4.8, 2.8, 0, 0, TAU); x.fill(); x.fillStyle = P.body; x.beginPath(); x.arc(0, y - 0.6, 2.2, 0, TAU); x.fill(); }); x.restore();
  }
  function cabin(x, cx, cy, s, P, win) { // dark walls and a lit window, as on the far shore
    x.save(); x.translate(cx, cy); x.scale(s, s); x.fillStyle = 'rgba(' + P.shadow + ',.30)'; poly(x, [[-15, -11], [-34, 1], [-30, 24], [12, 17]]); x.fillStyle = 'rgba(255,210,122,.30)'; poly(x, [[-13, 14], [13, 14], [20, 32], [-20, 32]]);
    x.fillStyle = P.tree; x.fillRect(-15, -11, 30, 26); if (win) { x.fillStyle = mix(P.snowOn, P.back[1], 0.55); x.fillRect(-16, -12, 32, 13); x.fillStyle = P.snowOn; x.fillRect(-16, 1, 32, 12); } else { x.fillStyle = P.near; x.fillRect(-15, 1, 30, 11); } x.fillStyle = P.tree; x.fillRect(6, -7, 5, 5); x.fillStyle = '#ffd27a'; x.fillRect(-9, 13.4, 6, 2.4); x.fillRect(3, 13.4, 6, 2.4); x.restore();
  }

  /* ---------- the athletes from above, heading up the screen ---------- */
  // The start screen's dark shell with its cream deck line and red bow ball. S: length of the shell. u: place in the stroke. The rower faces the stern.
  // A right answer is one stroke: catch, drive, release, and then the oars rest out flat like wings while the shell runs on. Three in a row: three quick ones.
  var TURN = Math.PI / 180, REST = { k: 0.86, th: -12 * TURN, feather: 1, wet: 0 }, SET = { k: 0.02, th: 55 * TURN, feather: 0, wet: 0 };
  function beat(push, win) { return push === 2 ? 0.47 : win ? 0.95 : 0.9; }
  function row(since, push) {
    var n = push === 2 ? 3 : 1, len = beat(push), j = Math.floor(since / len), q = since / len - j, a = push === 2 ? 0.12 : 0.20, z; if (push < 0 || j >= n) return REST;
    if (q < a) { if (j) return { k: 0, th: 56 * TURN, feather: 0, wet: 1 }; z = smooth(q / a); return { k: lerp(REST.k, 0, z), th: lerp(REST.th, 56 * TURN, z), feather: 1 - z, wet: 0 }; }
    if (q < 0.63) { z = smooth((q - a) / (0.63 - a)); return { k: z, th: lerp(56, -38, z) * TURN, feather: 0, wet: 1 }; }
    z = smooth((q - 0.63) / 0.37); return j === n - 1 ? { k: lerp(1, REST.k, z), th: lerp(-38 * TURN, REST.th, z), feather: Math.min(1, z * 2.2), wet: 0 } : { k: 1 - z, th: lerp(-38, 56, z) * TURN, feather: Math.sin(z * Math.PI), wet: 0 };
  }
  function strokes(since, push) { return push < 0 ? 0 : Math.min(push === 2 ? 3 : 1, Math.floor(since / beat(push) + 0.37)); }        // how many times the blades have left the water
  // Science mode: a white coat seen from above, its tails behind, with the racer's own colour at the collar and on the belt.
  var COAT = '#fdfefe';
  function coatTails(x, hip, w, len, edge) { [[1.14, edge], [1, COAT]].forEach(function (k) { x.fillStyle = k[1]; x.beginPath(); x.moveTo(hip[0] - w * k[0], hip[1] - w * 0.4); x.lineTo(hip[0] + w * k[0], hip[1] - w * 0.4); x.quadraticCurveTo(hip[0] + w * 1.25 * k[0], hip[1] + len * 0.6, hip[0] + w * 1.65 * k[0], hip[1] + len * k[0]); x.lineTo(hip[0] + w * 0.12, hip[1] + len * 0.88); x.lineTo(hip[0], hip[1] + len * 0.45); x.lineTo(hip[0] - w * 0.12, hip[1] + len * 0.88); x.lineTo(hip[0] - w * 1.65 * k[0], hip[1] + len * k[0]); x.quadraticCurveTo(hip[0] - w * 1.25 * k[0], hip[1] + len * 0.6, hip[0] - w * k[0], hip[1] - w * 0.4); x.closePath(); x.fill(); }); }
  function sculler(x, S, p, crab, c) {
    var k = p.k, D = TURN, th = p.th, pinX = 0.098 * S, Lo = 0.230 * S, Li = 0.112 * S, feather = p.feather;
    var hipY = lerp(0.060, -0.045, smooth(k * 1.35)) * S, shoY = hipY + lerp(0.080, -0.078, smooth(k * 1.2 - 0.12)) * S, w = Math.max(2.6, 0.037 * S);
    x.lineCap = 'round'; x.fillStyle = c.shade; x.beginPath(); x.ellipse(-0.045 * S, 0.035 * S, w * 1.1, S * 0.49, 0, 0, TAU); x.fill();
    var oar = function (s) {
      var a = crab ? lerp(th, (s > 0 ? -64 : 20) * D, crab) : th, px = s * pinX, bx = px + s * Lo * Math.cos(a), by = -Lo * Math.sin(a), hx = px - s * Li * Math.cos(a), hy = Li * Math.sin(a);
      if (feather > 0.1) { x.strokeStyle = c.shade; x.lineWidth = 0.02 * S; x.beginPath(); x.moveTo(px - 0.03 * S, 0.035 * S); x.lineTo(bx - 0.05 * S, by + 0.055 * S); x.stroke(); }
      x.strokeStyle = c.body; x.lineWidth = Math.max(1.1, 0.014 * S); x.beginPath(); x.moveTo(hx, hy); x.lineTo(bx, by); x.stroke(); x.save(); x.translate(bx, by); x.rotate(Math.atan2(by, bx - px));
      if (p.wet) { x.fillStyle = c.foam; x.beginPath(); x.ellipse(-0.01 * S, s * 0.034 * S, 0.056 * S, 0.024 * S, 0, 0, TAU); x.fill(); }         // squared, a blade is an edge from above; feathered, it shows its face
      x.fillStyle = c.main; x.beginPath(); x.ellipse(0, 0, 0.068 * S, lerp(0.015, 0.031, feather) * S, 0, 0, TAU); x.fill(); x.restore(); return [hx, hy];
    };
    x.strokeStyle = c.body; x.lineWidth = Math.max(0.9, 0.012 * S); [-1, 1].forEach(function (s) { x.beginPath(); x.moveTo(s * w * 0.6, -0.055 * S); x.lineTo(s * pinX, 0); x.lineTo(s * w * 0.6, 0.055 * S); x.stroke(); });
    x.fillStyle = c.body; x.beginPath(); x.moveTo(0, -0.5 * S); x.bezierCurveTo(w * 0.75, -0.30 * S, w, -0.12 * S, w, 0); x.bezierCurveTo(w, 0.14 * S, w * 0.7, 0.32 * S, 0, 0.5 * S); x.bezierCurveTo(-w * 0.7, 0.32 * S, -w, 0.14 * S, -w, 0); x.bezierCurveTo(-w, -0.12 * S, -w * 0.75, -0.30 * S, 0, -0.5 * S); x.fill();
    x.fillStyle = CREAM; [[-0.47, -0.13], [0.46, 0.20]].forEach(function (d) { x.beginPath(); x.moveTo(0, d[0] * S); x.quadraticCurveTo(w * 0.42, (d[0] * 0.4 + d[1] * 0.6) * S, 0, d[1] * S); x.quadraticCurveTo(-w * 0.42, (d[0] * 0.4 + d[1] * 0.6) * S, 0, d[0] * S); x.fill(); });
    x.fillStyle = RED; x.beginPath(); x.arc(0, -0.5 * S, Math.max(1.5, 0.019 * S), 0, TAU); x.fill();
    var hR = oar(1), hL = oar(-1), bend = 1 - smooth(k * 1.35), kneeY = lerp((hipY + 0.17 * S) / 2, hipY + 0.045 * S, bend * 0.6); x.fillStyle = c.body;
    [-1, 1].forEach(function (s) { var kn = [s * lerp(0.020, 0.052, bend) * S, kneeY]; limb(x, [s * 0.024 * S, hipY], 0.032 * S, kn, 0.027 * S); limb(x, kn, 0.026 * S, [s * 0.018 * S, 0.180 * S], 0.018 * S); });
    var coat = Scene.lab; if (coat) coatTails(x, [0, hipY], 0.044 * S, 0.095 * S, c.body); x.fillStyle = c.body; limb(x, [0, hipY], (coat ? 0.052 : 0.044) * S, [0, shoY], (coat ? 0.060 : 0.052) * S); [[-1, hL], [1, hR]].forEach(function (a) { var sh = [a[0] * 0.066 * S, shoY], el = [(sh[0] + a[1][0]) / 2 + a[0] * 0.034 * S * k, (sh[1] + a[1][1]) / 2 - 0.012 * S * k]; limb(x, sh, (coat ? 0.036 : 0.030) * S, el, (coat ? 0.031 : 0.024) * S); limb(x, el, (coat ? 0.029 : 0.023) * S, a[1], 0.018 * S); if (coat) { x.fillStyle = COAT; limb(x, sh, 0.028 * S, el, 0.023 * S); limb(x, el, 0.022 * S, [(el[0] + 2 * a[1][0]) / 3, (el[1] + 2 * a[1][1]) / 3], 0.018 * S); x.fillStyle = c.body; } });
    x.beginPath(); x.ellipse(0, shoY, 0.090 * S, 0.044 * S, 0, 0, TAU); x.fill(); if (coat) { x.fillStyle = COAT; limb(x, [0, hipY], 0.044 * S, [0, shoY], 0.053 * S); x.beginPath(); x.ellipse(0, shoY, 0.082 * S, 0.038 * S, 0, 0, TAU); x.fill(); x.fillStyle = c.main; x.fillRect(-0.040 * S, lerp(hipY, shoY, 0.25) - 0.010 * S, 0.080 * S, 0.020 * S); x.beginPath(); x.ellipse(0, shoY + 0.010 * S, 0.056 * S, 0.046 * S, 0, 0, TAU); x.fill(); } else { x.fillStyle = c.main; limb(x, [0, lerp(hipY, shoY, 0.2)], 0.040 * S, [0, shoY - 0.004 * S], 0.050 * S); x.beginPath(); x.ellipse(0, shoY, 0.074 * S, 0.043 * S, 0, 0, TAU); x.fill(); }        // the vest
    var hy2 = shoY + 0.012 * S; x.fillStyle = c.body; x.beginPath(); x.arc(0, hy2, 0.036 * S, 0, TAU); x.fill(); x.fillStyle = CREAM; x.beginPath(); x.arc(0, hy2, 0.031 * S, 0, TAU); x.fill(); x.beginPath(); x.ellipse(0, hy2 + 0.028 * S, 0.022 * S, 0.017 * S, 0, 0, TAU); x.fill();       // cream cap, its peak to the stern
  }
  // The same dark skier in toque and pack. A right answer is one double push with a skate step; then up tall, and a long glide on two parallel skis.
  function stride(since, push, side) {
    var n = push === 2 ? 3 : 1, len = beat(push, true), j = Math.floor(since / len), q = since / len - j, on = push >= 0 && j < n, z = on ? Math.sin(q * Math.PI) : 0, kick = (j + side) % 2 ? 1 : -1, reach = 0.50, lean = 0;
    if (on) { reach = q < 0.20 ? lerp(j ? 0.2 : 0.50, 0, smooth(q / 0.20)) : q < 0.62 ? smooth((q - 0.20) / 0.42) : lerp(1, j < n - 1 ? 0.2 : 0.50, smooth((q - 0.62) / 0.38)); lean = q < 0.3 ? smooth(q / 0.3) : 1 - smooth((q - 0.3) / 0.7); if (push === 2 && j < 2) lean = Math.max(lean, j ? 0.55 : q > 0.3 ? 0.55 : 0); }
    return { reach: reach, lean: lean, z: z, kick: kick, feet: [-1, 1].map(function (s) { var out = s === kick; return { on: !(on && out && q > 0.60 && q < 0.94), x: s * lerp(0.095, out ? 0.40 : 0.12, z), y: lerp(0.01, out ? 0.12 : -0.06, z), a: s * lerp(0.02, out ? 0.36 : 0.13, z) }; }) };
  }
  function skier(x, L, p, crab, c) {
    var f = p.feet.map(function (q) { return { on: q.on, x: q.x * L, y: q.y * L, a: q.a }; }), reach = p.reach, bx = -p.kick * 0.07 * p.z * L;
    var hip = [bx * 0.8, 0.06 * L], sho = [bx * 1.1, lerp(-0.055, -0.155, p.lean) * L]; if (crab) { sho[0] += Math.sin(crab * 9) * 0.10 * L * crab; sho[1] += 0.08 * L * crab; reach = lerp(reach, 0.75, crab); }
    x.lineCap = 'round'; if (c.under) { x.fillStyle = c.shade; x.save(); x.translate(bx, 0.06 * L); x.rotate(LAY); poly(x, [[-0.05 * L, 0], [0.05 * L, 0], [0.10 * L, -0.42 * L], [0.12 * L, -0.80 * L], [0.05 * L, -0.92 * L], [-0.05 * L, -0.92 * L], [-0.14 * L, -0.80 * L], [-0.10 * L, -0.42 * L]]); x.beginPath(); x.ellipse(0, -1.00 * L, 0.075 * L, 0.12 * L, 0, 0, TAU); x.fill(); x.restore(); return; }       // the skier's own long shadow
    f.forEach(function (p, i) { var s = i ? 1 : -1; x.save(); x.translate(p.x, p.y); x.rotate(p.a - (crab ? s * 0.5 * crab : 0)); if (!p.on) { x.strokeStyle = c.shade; x.lineWidth = 0.05 * L; x.beginPath(); x.moveTo(-0.07 * L, 0.52 * L); x.lineTo(-0.07 * L, -0.40 * L); x.stroke(); } x.strokeStyle = c.body; x.lineWidth = 0.050 * L; x.beginPath(); x.moveTo(0, 0.48 * L); x.lineTo(0, -0.50 * L); x.stroke(); x.fillStyle = c.body; x.beginPath(); x.ellipse(0, 0.02 * L, 0.050 * L, 0.095 * L, 0, 0, TAU); x.fill(); x.restore(); });
    x.fillStyle = c.body; f.forEach(function (p, i) { var s = i ? 1 : -1, kn = [(hip[0] + p.x) / 2 + s * 0.02 * L, (hip[1] + p.y) / 2 - 0.05 * L]; limb(x, [hip[0] + s * 0.045 * L, hip[1]], 0.070 * L, kn, 0.055 * L); limb(x, kn, 0.052 * L, [p.x, p.y + 0.02 * L], 0.038 * L); });
    var spread = crab ? 0.16 * crab : 0, hands = [-1, 1].map(function (s) { return [sho[0] + s * lerp(0.15, 0.23 + spread, reach) * L, sho[1] + lerp(-0.23, 0.24, reach) * L]; });
    x.strokeStyle = c.body; x.lineWidth = Math.max(0.9, 0.020 * L); hands.forEach(function (h, i) { var s = i ? 1 : -1; x.beginPath(); x.moveTo(h[0], h[1]); x.lineTo(h[0] + s * lerp(0.05, 0.13 + spread, reach) * L, h[1] + lerp(0.30, 0.52, reach) * L); x.stroke(); });
    var coat = Scene.lab; if (coat) coatTails(x, hip, 0.105 * L, 0.24 * L, c.body); x.fillStyle = c.body; limb(x, hip, (coat ? 0.116 : 0.100) * L, sho, (coat ? 0.134 : 0.120) * L); x.beginPath(); x.ellipse(sho[0], sho[1], 0.190 * L, 0.095 * L, bx / L * 0.8, 0, TAU); x.fill(); hands.forEach(function (h, i) { var s = i ? 1 : -1, a = [sho[0] + s * 0.145 * L, sho[1]], e = [(a[0] + h[0]) / 2 + s * 0.045 * L, (a[1] + h[1]) / 2 + 0.02 * L]; limb(x, a, (coat ? 0.074 : 0.062) * L, e, (coat ? 0.064 : 0.050) * L); limb(x, e, (coat ? 0.060 : 0.048) * L, h, 0.040 * L); if (coat) { x.fillStyle = COAT; limb(x, a, 0.058 * L, e, 0.050 * L); limb(x, e, 0.047 * L, [(e[0] + 2 * h[0]) / 3, (e[1] + 2 * h[1]) / 3], 0.040 * L); x.fillStyle = c.body; } });
    if (coat) { x.fillStyle = COAT; limb(x, hip, 0.101 * L, sho, 0.119 * L); x.beginPath(); x.ellipse(sho[0], sho[1], 0.174 * L, 0.080 * L, bx / L * 0.8, 0, TAU); x.fill(); x.fillStyle = c.main; x.fillRect(lerp(hip[0], sho[0], 0.2) - 0.085 * L, lerp(hip[1], sho[1], 0.2) - 0.022 * L, 0.170 * L, 0.044 * L); }
    else { x.fillStyle = c.main; limb(x, [lerp(hip[0], sho[0], 0.25), lerp(hip[1], sho[1], 0.25)], 0.092 * L, [lerp(hip[0], sho[0], 0.72), lerp(hip[1], sho[1], 0.72)], 0.104 * L); }                   // the pack
    var hy = sho[1] - 0.125 * L, hx = sho[0]; x.fillStyle = c.body; x.beginPath(); x.ellipse(hx, hy - 0.026 * L, 0.098 * L, 0.106 * L, 0, 0, TAU); x.fill(); x.fillStyle = CREAM; x.beginPath(); x.arc(hx, hy, 0.112 * L, 0, TAU); x.fill(); x.fillStyle = c.main; x.beginPath(); x.arc(hx, hy + 0.004 * L, 0.090 * L, 0, TAU); x.fill(); x.fillStyle = CREAM; x.beginPath(); x.arc(hx, hy + 0.034 * L, 0.036 * L, 0, TAU); x.fill();       // toque, band and pompom
  }

  /* ---------- the view ---------- */
  function Above(canvas, opts) { this.c = canvas; this.x = canvas.getContext('2d', { alpha: false }); this.reduced = !!(opts && opts.reduced); this.cap = 2; this.mem = {}; this.t = 0; this.slow = 0.016; this.frames = 0; this.y1 = null; }
  var A = Above.prototype;
  Above.vest = function (world, sky, lane, own) { return own ? RED : VEST[mod(lane, 8)]; };
  Above.skin = function (world, sky) { var P = pal(world, sky); return { ink: P.ink, panel: P.ground[3], veil: rgba(P.body, 0.72) }; };
  A.set = function (world, lanes, sky) { lanes = clamp(lanes, 2, 8); if (this.world === world && this.n === lanes && this.sky === sky) return; if (this.world !== world) this.mem = {}; this.world = world; this.n = lanes; this.sky = sky; this.P = pal(world, sky); this.W = 0; this.resize(); };
  A.clear = function () { this.mem = {}; };
  A.resize = function () {
    var b = this.c.getBoundingClientRect(), dpr = Math.min(window.devicePixelRatio || 1, this.cap); if (!b.width || !b.height || !this.world || (this.W === b.width && this.H === b.height && this.dpr === dpr)) return;
    this.W = b.width; this.H = b.height; this.dpr = dpr; this.c.width = Math.round(b.width * dpr); this.c.height = Math.round(b.height * dpr);
    this.lw = clamp((this.W - 44) / this.n, 34, 72); this.x0 = (this.W - this.lw * this.n) / 2; var small = this.H < 560 ? 0.8 : this.H < 620 ? 0.88 : 1; this.S = this.world === 'summer' ? Math.min(this.lw * 1.38, 100 * small) : Math.min(this.lw * 1.06, 62 * small); this.build();
  };
  A.build = function () {
    var self = this, P = this.P, W = this.W, win = this.world === 'winter', TH = 1200;
    this.land = tile(W, TH, this.dpr, function (x) { self.trees = []; [-1, 1].forEach(function (s) { self.shore(x, s, TH, rng(win ? 7 + s : 90 + s)); }); });
    this.cast = tile(W, TH, this.dpr, function (x) { self.shadows(x, TH); });
    this.peaks = tile(900, 150, 1, function (x) { Q.range(x, rng(5), 900, 7, 152, 50, 140, P.mid[0], P.mid[1], P.haze); });
    this.fog = tile(W, 90, 1, function (x) { [[0.3, 0.5, 0.30], [0.75, 0.42, 0.24]].forEach(function (m) { x.save(); x.translate(W * m[0], 45); x.scale(W * m[1] / 45, 1); var g = x.createRadialGradient(0, 0, 0, 0, 0, 45); g.addColorStop(0, rgba(P.haze, m[2])); g.addColorStop(1, rgba(P.haze, 0)); x.fillStyle = g; x.fillRect(-45, -45, 90, 90); x.restore(); }); });
  };
  // One side of the course. Few trees, in small stands, with room between them. The low sun is on the right, as on the start screen.
  A.shore = function (x, s, TH, r) {
    var P = this.P, W = this.W, w = this.x0, win = this.world === 'winter', X = function (d) { return s < 0 ? w - d : W - w + d; }, wide = w > 44, y, i, mine = [];
    var edge = function (y) { var u = y / TH * TAU; return (win ? 9 : wide ? w * 0.42 : 9) + Math.min(10, w * 0.15) * (Math.sin(u * 3 + s) + 0.5 * Math.sin(u * 7 + 2 * s)) * 0.6; };
    if (!win) [[-7, rgba(P.sky[3], 0.14)], [-1.5, rgba(P.snowOn, 0.75)], [1.5, P.near]].forEach(function (k) { x.fillStyle = k[1]; x.beginPath(); x.moveTo(s < 0 ? -2 : W + 2, 0); for (y = 0; y <= TH; y += 8) x.lineTo(X(edge(y) + k[0]), y); x.lineTo(s < 0 ? -2 : W + 2, TH); x.closePath(); x.fill(); });
    var spots = !wide ? [] : win ? (w > 84 ? [[s > 0 ? 330 : 900, 'cabin']] : []) : s > 0 ? [[250, w > 100 ? 'cabin' : ''], [760, 'canoe']] : [[560, 'loon']], stands = Math.round(TH / (wide ? 185 : 200));
    for (i = 0; i < stands; i++) { var cy = (i + 0.2 + r() * 0.5) * TH / stands, many = 1 + Math.floor(r() * (wide ? 3.4 : 1.6)); while (many--) { var ty = mod(cy + (r() - 0.5) * 62, TH), td = edge(ty) + (win ? 6 : 8) + r() * Math.max(8, Math.min(70, w - edge(ty) - 6)), h = lerp(44, 84, r()), k = Math.floor(r() * 1e6), pine = !win && r() < 0.22; if (spots.some(function (p) { return p[1] === 'cabin' && Math.abs(p[0] - ty) < 52; })) continue; mine.push({ x: X(td), y: ty, h: h, k: k, pine: pine }); } }
    if (win) { x.strokeStyle = 'rgba(' + P.shadow + ',.16)'; x.lineWidth = 1.4; x.beginPath(); x.moveTo(X(6), 0); x.lineTo(X(6), TH); x.stroke(); }
    spots.forEach(function (p) { var y = p[0]; if (p[1] === 'cabin') cabin(x, X(Math.max(edge(y) + 26, w * 0.62)), y, 1, P, win); if (p[1] === 'canoe') canoe(x, X(edge(y) * 0.5), y, Math.min(0.85, w / 74), 0.1, P); if (p[1] === 'loon') { var lx = X(edge(y) * 0.52); loon(x, lx, y, 1.1, P); loon(x, lx - 5, y + 28, 0.5, P, true); loon(x, lx + 3, y + 36, 0.5, P, true); } });
    mine.sort(function (a, b) { return a.h - b.h; }).forEach(function (t) { wrap(x, TH, function () { treeTop(x, t.x, t.y, t.h * 0.18, P, t.k, win); }); });
    if (!win) for (i = 0; i < 7; i++) { var ry = r() * TH, rr = lerp(1.8, 4.2, r()), rx = X(edge(ry) - 2); x.fillStyle = P.tree; x.beginPath(); x.ellipse(rx, ry, rr * 1.3, rr, 0.2, 0, TAU); x.fill(); x.fillStyle = rgba(P.snowOn, 0.7); x.beginPath(); x.ellipse(rx + rr * 0.3, ry - rr * 0.25, rr * 0.8, rr * 0.5, 0.2, 0, TAU); x.fill(); }
    this.trees = this.trees.concat(mine);
  };
  // The signature of the side view: its own spruce, boughs and all, laid across the ground by the low sun. The bent pine too.
  A.shadows = function (x, TH) {
    var col = 'rgb(' + this.P.shadow + ')', win = this.world === 'winter'; x.fillStyle = x.strokeStyle = col;
    this.trees.forEach(function (t) { wrap(x, TH, function () { x.translate(t.x, t.y); x.rotate(LAY); if (t.pine) Q.windPine(x, 0, 0, t.h * 1.25, rng(t.k), col); else Q.spruce(x, 0, 0, t.h * (win ? 1.75 : 1.35), t.h * 0.46, rng(t.k)); }); });
  };

  // Where something `d` metres ahead (or behind) stands: true close by, gently drawn in farther off.
  A.lens = function (d) {
    var up = d > 0, a = Math.abs(d), room = up ? this.up : this.dn, s = SCALE[this.world], k = up ? this.ku : this.kd; if (!k) { var lo = 1, hi = 400; for (var i = 0; i < 30; i++) { k = (lo + hi) / 2; if (k * Math.log(1 + 260 * s / k) > room) hi = k; else lo = k; } if (up) this.ku = k; else this.kd = k; }
    var y = k * Math.log(1 + a * s / k); return up ? -y : y;
  };
  // Your own racer leaps up the picture at a push and settles back as the glide dies. The others and the lines follow slowly, so for a moment you pull away.
  A.leap = function (dt, st, vh, room) {
    var b = st.boats.filter(function (q) { return q.own; })[0], live = b && !this.reduced && !st.idle && !b.over && Math.abs(b.d - st.cam) < 1.5, to = 0;
    if (live && b.push >= 0) to = vh * (b.push === 2 ? 0.16 : 0.06) * Math.exp(-Math.max(0, b.since - 0.6) / (b.push === 2 ? 3.4 : 2.2)) * clamp((st.metres - b.d) / 25, 0, 1);
    this.lift = this.lift || 0; this.drift = this.drift || 0; to = Math.min(to, Math.max(0, room)); this.lift += (to - this.lift) * (1 - Math.exp(-dt * (to > this.lift ? 9 : 1.7))); this.drift += (this.lift - this.drift) * (1 - Math.exp(-dt * 1.1)); if (this.reduced) this.lift = this.drift = 0; return live ? b : null;
  };
  A.surge = function (b, st) { return this.reduced || st.idle || b.push !== 2 || b.over ? 0 : smooth(clamp(b.since / 0.16, 0, 1)) * (b.since < 1.5 ? 1 : 1 - smooth(clamp((b.since - 1.5) / 1.4, 0, 1))); };
  A.arch = function (st) { var y = this.cy + this.lens(st.metres - st.cam) - this.S / 2; return lerp(y, Math.max(y, Math.min(this.cy + this.S / 2 + 14, this.y1 - 62)), smooth(this.home || 0)); };
  A.colours = function (b) { var P = this.P; return { win: this.world === 'winter', main: b.main || (b.own ? RED : VEST[mod(b.lane, 8)]), body: P.body, shade: 'rgba(' + P.shadow + ',' + (P.ink === 'dark' ? 0.24 : 0.34) + ')', foam: rgba(P.sky[3], 0.7) }; };

  /* state: { cam, metres, boats: [{ id, lane, name, d, v (share of record pace), own, since (seconds from the last answer), push (1 stroke, 2 surge, -1 slip, 0 the gun), run, right, slowed (0 to 1), away, over, note }], record, recordName, y0, y1, idle } */
  A.frame = function (dt, st) {
    var x = this.x, W = this.W, H = this.H, P = this.P, win = this.world === 'winter', self = this, still = this.reduced; if (!W) return;
    if (this.frames++ > 40 && dt < 0.2) { this.slow = this.slow * 0.97 + dt * 0.03; if (this.frames % 90 === 0 && this.slow > 0.026 && this.cap > 1.25) { this.cap -= 0.5; this.slow = 0.016; this.resize(); } }
    dt = Math.min(dt, 0.05); this.t += dt; if (this.y1 === null || still) this.y1 = st.y1; this.y1 += (st.y1 - this.y1) * (1 - Math.exp(-dt * (st.y1 < this.y1 ? 20 : 6)));
    var y0 = st.y0, y1 = this.y1, S = this.S, s = SCALE[this.world], tail = S / 2 + 35, vh = y1 - y0, free = Math.max(0, vh - 16 - S - 35), cy = y0 + 16 + S / 2 + Math.max(free * 0.56, Math.min(free * 0.95, vh * 0.16 + 10)); y1 = Math.min(y1, st.y1); this.up = Math.max(30, cy - y0 - S / 2 - 8); this.dn = Math.max(14, y1 - cy - tail); if (this.lu !== Math.round(this.up)) { this.lu = Math.round(this.up); this.ku = this.kd = 0; }
    st.boats.forEach(function (b) { if (b.since === undefined) { b.since = 99; b.push = 0; b.run = b.right = 0; } }); var mine = this.leap(dt, st, vh, cy - S / 2 - y0 - 24), mineY = cy - this.lift; cy -= this.drift; this.cy = cy;
    var home = st.boats.length && st.boats.every(function (b) { return b.d >= st.metres; }); this.home = clamp((this.home || 0) + (still ? 1 : dt * 0.9) * (home ? 1 : -1), 0, 1);
    var cam = st.cam, flow = still ? 0 : cam * s, Y = function (d) { return cy + self.lens(d - cam); }, x0 = this.x0, TH = this.land.h, y, off = mod(flow, TH) - TH;
    x.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    // the start screen's own colours in the same order: its sky at the top, the pale horizon, then deeper to the words
    var G = P.ground, top = mix(P.sky[0], P.body, 0.42), low = mix(P.sky[1], P.sky[2], 0.5), at = P.ink === 'light' ? [0.05, 0.24, 0.66] : [0.04, 0.34, 0.74], g = x.createLinearGradient(0, 0, 0, y1), stop = function (py, c) { g.addColorStop(clamp(py / y1, 0, 1), c); };
    stop(0, top); stop(y0 - 6, mix(top, P.sky[1], 0.12)); stop(y0 + 7, low); stop(y0 + 7 + vh * at[0], win && !P.night ? mix(P.sky[3], G[0], 0.45) : G[0]); stop(y0 + vh * at[1], G[1]); stop(y0 + vh * at[2], G[2]); stop(y1, G[3]); x.fillStyle = g; x.fillRect(0, 0, W, y1); x.fillStyle = G[3]; x.fillRect(0, y1 - 0.5, W, H - y1 + 1);
    if (win) this.snowfield(x, flow, y0, y1); else this.water(x, flow, y0, y1, cam);
    x.save(); x.beginPath(); x.rect(0, y0 + 7, W, Math.max(0, y1 - y0 - 7)); x.clip();
    st.boats.forEach(function (b) { if (b.own) { var l = x.createLinearGradient(0, y0, 0, y1), a = P.ink === 'dark' ? [0.10, 0.62] : [0.05, 0.17]; l.addColorStop(0, 'rgba(255,255,255,' + a[0] + ')'); l.addColorStop(0.6, 'rgba(255,255,255,' + a[1] + ')'); l.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = l; x.fillRect(x0 + self.lw * b.lane + 1, y0, self.lw - 2, y1 - y0); } });
    x.globalAlpha = P.night ? 0.42 : win ? 0.24 : 0.34; for (y = off; y < y1; y += TH) x.drawImage(this.cast, 0, y, W, TH); x.globalAlpha = 1;
    this.markers(x, cam, flow, st, y1);
    st.boats.forEach(function (b) { b.y = b === mine ? (st.record >= b.d ? Math.max(mineY, Y(st.record) + 3) : mineY) : Y(b.d); b.x = x0 + self.lw * (b.lane + 0.5); b.gone = b.y < y0 - S || b.y > y1 + S; });
    (st.gates || []).forEach(function (g, i) { if (Math.abs(g - cam) < 300) self.range(x, Y(g), i, st); });
    for (var m = 250; m < st.metres; m += 250) if (Math.abs(m - cam) < 160 && (st.gates || []).indexOf(m) < 0) this.across(x, Y(m) - S / 2, m, st);
    if (cam < 30) this.start(x, cy - S / 2 + cam * s, cy + S / 2 + cam * s, win);
    st.boats.forEach(function (b) { b.go = self.round(b); if (b.go && !b.gone) { x.strokeStyle = 'rgba(' + P.shadow + ',.5)'; x.lineWidth = 1.6; x.beginPath(); x.ellipse(b.x, b.y, b.go.rx, b.go.ry, 0, 0, TAU); x.stroke(); } self.trace(x, b, dt, s, win, st); });
    if (st.record !== null && st.record !== undefined && st.record < st.metres) this.record(x, Y(st.record) - S / 2, st, cam, y0, y1); else this.tag = null;
    if (win) st.boats.forEach(function (b) { if (b.gone) return; var c = self.colours(b); c.under = true; x.save(); x.globalAlpha = b.away ? 0.42 : 1; x.translate(b.x, b.y); if (b.go) { x.translate(b.go.x, b.go.y); x.scale(b.go.s, b.go.s); } skier(x, S, self.mem[b.id].pose, b.slowed, c); x.restore(); });
    st.boats.forEach(function (b) { if (b.gone) return; var k = self.mem[b.id], c = self.colours(b); x.save(); x.globalAlpha = b.away ? 0.42 : 1; x.translate(b.x, b.y); if (b.go) { x.translate(b.go.x, b.go.y); x.rotate(b.go.a); x.scale(b.go.s, b.go.s); }
      if (b.aiming) { x.lineCap = 'butt'; x.strokeStyle = c.body; x.lineWidth = 0.05 * S; x.beginPath(); x.moveTo(0.10 * S, 0.02 * S); x.lineTo(0.10 * S, -0.58 * S); x.stroke(); x.strokeStyle = '#a9703c'; x.lineWidth = 0.075 * S; x.beginPath(); x.moveTo(0.10 * S, 0.04 * S); x.lineTo(0.10 * S, -0.26 * S); x.stroke(); if (b.flash < 0.14) { x.fillStyle = '#ffd36b'; x.beginPath(); x.arc(0.10 * S, -0.66 * S, 0.09 * S, 0, TAU); x.fill(); } }
      if (win) skier(x, S, k.pose, b.slowed, c); else sculler(x, S, k.pose, b.slowed, c); x.restore(); });
    st.boats.forEach(function (b) { if (!b.gone) self.blast(x, b, win, st, true); });
    for (y = off; y < y1; y += TH) x.drawImage(this.land, 0, y, W, TH);
    if (Math.abs(st.metres - cam) < 420) this.finish(x, this.arch(st));
    this.calm = st.idle; this.birds(x, W, y0, y1); x.restore();
    if (win) this.snow(x, W, y0 + 26, y1, flow);
    g = x.createLinearGradient(0, y0 + 7, 0, y0 + 34); g.addColorStop(0, low); g.addColorStop(1, rgba(low, 0)); x.fillStyle = g; x.fillRect(0, y0 + 7, W, 29);
    g = x.createLinearGradient(0, y1 - 34, 0, y1); g.addColorStop(0, rgba(G[3], 0)); g.addColorStop(1, G[3]); x.fillStyle = g; x.fillRect(0, y1 - 34, W, 35);
    this.labels(x, st, y0, y1); if (!st.idle) st.boats.slice().sort(function (a, b) { return (a.own ? 1 : 0) - (b.own ? 1 : 0); }).forEach(function (b) { if (!b.gone && b.y + S * 0.2 < y1) self.bib(x, b, st, y0); }); this.recordTag(x, st);
  };
  A.water = function (x, flow, y0, y1, cam) { // the lake of the side view: peaks turned over in it, lozenges of sunlight, a drift of mist
    var W = this.W, P = this.P, t = this.reduced ? 0 : this.t, i, y, f, w, h = y1 - y0, sx = W * P.sunAt[0];
    x.save(); x.beginPath(); x.rect(0, y0 + 7, W, h - 7); x.clip(); x.save(); x.translate(0, y0 - 6); x.scale(1, -1); x.globalAlpha = 0.17; for (i = -mod(cam * 0.05 + 120, 900); i < W; i += 900) x.drawImage(this.peaks, i, -150, 900, 150); x.restore();
    x.fillStyle = P.sun; for (i = 0; i < 40; i++) { f = Math.sin(t * (1.1 + hash(i) * 1.6) + i * 2.4); if (f < -0.3) continue; y = mod(hash(i + 60) * h + flow * 0.8, h); var u = y / h; w = (5 + hash(i + 9) * 17) * (0.7 + u * 0.7); x.globalAlpha = (0.50 - u * 0.36) * (0.5 + 0.5 * f); x.beginPath(); x.ellipse(sx + (hash(i + 33) - 0.5) * (50 + u * 130), y0 + y, w, 0.9 + u * 0.7, 0, 0, TAU); x.fill(); } x.globalAlpha = 1;
    for (i = 0; i < 26; i++) { y = mod(hash(i + 401) * (h + 40) + flow, h + 40) - 20; w = lerp(14, 66, hash(i + 77)); var px = hash(i + 301) * W; x.strokeStyle = rgba(P.sky[3], lerp(0.30, 0.10, clamp(y / h, 0, 1))); x.lineWidth = 1.2; x.beginPath(); x.moveTo(px - w / 2, y0 + y); x.quadraticCurveTo(px, y0 + y - 1.6 + Math.sin(t + i) * 1.1, px + w / 2, y0 + y); x.stroke(); }
    for (i = 0; i < 2; i++) x.drawImage(this.fog, Math.sin(t * 0.05 + i * 2) * 30, y0 + mod(i * h * 0.6 + flow * 0.35, h + 90) - 90, W, 90);
    x.restore();
  };
  A.snowfield = function (x, flow, y0, y1) { // groomed snow: the machine's fine lines, and slow swells of shade as on the hill
    var P = this.P, x0 = this.x0, cw = this.lw * this.n, W = this.W, i, px, h = y1 - y0; x.save(); x.beginPath(); x.rect(0, y0, W, h); x.clip();
    x.fillStyle = 'rgba(' + P.shadow + ',.05)'; for (i = 0; i < 4; i++) { var y = mod(i * 260 + flow * 0.98, 1040) - 200; x.beginPath(); x.moveTo(0, y + 20); x.bezierCurveTo(W * 0.3, y - 26, W * 0.6, y + 34, W, y - 8); x.lineTo(W, y + 96); x.bezierCurveTo(W * 0.7, y + 140, W * 0.3, y + 60, 0, y + 128); x.fill(); }
    x.fillStyle = 'rgba(' + P.shadow + ',.065)'; for (px = x0 - 4; px < x0 + cw + 4; px += 4) x.fillRect(px, y0, 1.2, h); x.restore();
  };
  A.markers = function (x, cam, flow, st, y1) { // cream buoys, one in five red; on snow, small pegs, and the hill's race panels at the edges
    var win = this.world === 'winter', P = this.P, gap = win ? 78 : 44, s = SCALE[this.world], n0 = Math.floor(-flow / gap) - 1, l, j, i, px, y, m, side;
    for (l = 0; l <= this.n; l++) for (j = 0; j < y1 / gap + 3; j++) { i = n0 + j; px = this.x0 + l * this.lw; y = i * gap + flow; m = cam + (this.cy - y) / s; if (y < -10 || y > y1) continue;
      if (win) { if (l && l < this.n) { x.fillStyle = 'rgba(' + P.shadow + ',.62)'; x.beginPath(); x.arc(px, y, 1.5, 0, TAU); x.fill(); } }
      else { x.fillStyle = 'rgba(' + P.shadow + ',.35)'; x.beginPath(); x.ellipse(px - 2.4, y + 1.4, 3, 1.6, -0.4, 0, TAU); x.fill(); x.fillStyle = m > st.metres - 250 || mod(i, 5) === 0 ? RED : '#fff3e2'; x.beginPath(); x.arc(px, y, 2.3, 0, TAU); x.fill(); } }
    if (win) for (j = 0, n0 = Math.floor(-flow / 190) - 1; j < y1 / 190 + 3; j++) for (side = 0; side < 2; side++) { // from above a panel is a slim bar; its shadow shows the panel and its two legs
      i = n0 + j; y = i * 190 + flow + side * 95; px = side ? this.x0 + this.lw * this.n + 5 : this.x0 - 5; if (y < -40 || y > y1 + 40) continue; x.save(); x.translate(px, y); x.fillStyle = 'rgba(' + P.shadow + ',.26)'; poly(x, [[-20, 0], [-20, 25], [-33, 32], [-33, 7]]);
      x.lineWidth = 1.2; x.strokeStyle = 'rgba(' + P.shadow + ',.30)'; x.beginPath(); x.moveTo(0, -11); x.lineTo(-21, 1); x.moveTo(0, 12); x.lineTo(-21, 24); x.stroke(); x.fillStyle = mod(i + side, 3) ? '#2f6fb0' : RED; x.fillRect(-1.7, -13, 3.4, 26); x.restore();
    }
  };
  // the lanes where words of this width sit clear of boats and names
  A.free = function (st, y, h, tw) { var x0 = this.x0 - 4, x1 = this.x0 + this.lw * this.n + 4, S = this.S, half = Math.max(S * 0.34, this.lw * 0.46), best = { px: x1 - tw, c: 1e9 }; for (var px = x1 - tw; px >= x0 - 0.5; px -= this.lw / 2) { var c = (x1 - tw - px) * 0.001; st.boats.forEach(function (b) { if (!b.gone && b.x + half > px && b.x - half < px + tw && b.y - S / 2 - 3 < y + h && b.y + S / 2 + 38 > y) c += 1; }); if (c < best.c - 0.1) best = { px: px, c: c }; } return best; };
  A.across = function (x, y, m, st) {
    var P = this.P, col = P.ink === 'dark' ? P.near : '#fff3e2', t = m.toLocaleString('en-CA') + ' m'; x.strokeStyle = rgba(col, 0.5); x.lineWidth = 1.2; x.setLineDash([2, 6]); x.beginPath(); x.moveTo(this.x0, y); x.lineTo(this.x0 + this.lw * this.n, y); x.stroke(); x.setLineDash([]);
    x.font = '500 13px ' + FONT; x.textAlign = 'left'; x.textBaseline = 'alphabetic'; var f = this.free(st, y - 17, 17, x.measureText(t).width + 8); if (this.hush > this.t) return; var ry = st.record === null || st.record === undefined || st.record >= st.metres ? -999 : this.cy + this.lens(st.record - st.cam) - this.S / 2; if (f.c < 0.9 && Math.abs(ry - y + 8) > 30 && this.cy + this.lens(st.metres - st.cam) - this.S / 2 < y - 34) this.say(x, t, f.px + 4, y - 4, col);
  };
  // The shooting range across the course: a mat for everyone, and each one's five targets ahead of them. A filled target is a hit, a cross a miss.
  A.range = function (x, y, n, st) {
    var self = this, P = this.P, S = this.S, x0 = this.x0 - 2, w = this.lw * this.n + 4, top = y - S * 0.5 - 37, bw = Math.min(this.lw - 5, 52), R = bw * 0.078; if (y < -S * 2 || y > this.H + S * 2) return;
    x.fillStyle = 'rgba(' + P.shadow + ',.28)'; x.fillRect(x0 - 8, top + 8, w, 11); x.fillStyle = '#2f6fb0'; x.fillRect(x0, top, w, 14); x.fillStyle = CREAM; x.font = '600 10px ' + FONT; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('CHAMP DE TIR', x0 + w * 0.25, top + 7.5); x.fillText('RANGE', x0 + w * 0.75, top + 7.5);
    st.boats.forEach(function (b) {
      var cx = self.x0 + self.lw * (b.lane + 0.5), ty = top + 25, shots = b.range && b.range[n] || []; x.fillStyle = 'rgba(' + P.shadow + ',.30)'; x.fillRect(cx - self.lw * 0.32, y - S * 0.42, self.lw * 0.64, S * 0.92); x.fillStyle = P.body; x.fillRect(cx - bw / 2, ty - 6.5, bw, 13);
      for (var i = 0; i < 5; i++) { var px = cx + (i - 2) * bw * 0.19, s = shots[i]; x.beginPath(); if (s === false) { x.moveTo(px - R * 0.7, ty - R * 0.7); x.lineTo(px + R * 0.7, ty + R * 0.7); x.moveTo(px + R * 0.7, ty - R * 0.7); x.lineTo(px - R * 0.7, ty + R * 0.7); x.lineWidth = 1.5; x.strokeStyle = '#ff9a8f'; x.stroke(); } else { x.arc(px, ty, R, 0, TAU); if (s) { x.fillStyle = '#fff'; x.fill(); } else { x.lineWidth = 1.1; x.strokeStyle = 'rgba(255,255,255,.6)'; x.stroke(); } } }
    });
  };
  // going round a small oval beside the range, once for every miss
  A.round = function (b) {
    if (!b.loops) return null; var q = b.loop % 1 * TAU, k = smooth(clamp(Math.min(b.loop, b.loops - b.loop) / 0.12, 0, 1)), rx = this.lw * 0.27, ry = this.S * 0.50; return { x: Math.sin(q) * rx * k, y: -Math.cos(q) * ry * k, a: Math.atan2(Math.cos(q) * rx, -Math.sin(q) * ry) * k, s: lerp(1, 0.68, k), rx: rx, ry: ry };
  };
  A.start = function (x, bow, stern, win) {
    var x0 = this.x0 - 2, w = this.lw * this.n + 4, P = this.P, i; x.fillStyle = 'rgba(' + P.shadow + ',.28)'; x.fillRect(x0 - 8, bow - 6, w, 13); x.fillStyle = RED; x.fillRect(x0, bow - 15, w, 15); x.fillStyle = CREAM; x.font = '600 10px ' + FONT; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('D\u00c9PART', x0 + w * 0.25, bow - 7); x.fillText('START', x0 + w * 0.75, bow - 7);
    if (win) return; x.fillStyle = 'rgba(' + P.shadow + ',.35)'; x.fillRect(x0 - 8, stern + 7, w, 11); x.fillStyle = P.tree; x.fillRect(x0, stern + 3, w, 11); x.fillStyle = mix(P.near, P.snowOn, 0.55); for (i = 0; i < w; i += 5) x.fillRect(x0 + i, stern + 3, 3.8, 9.5);      // the start pontoon
  };
  // The finish arch passes over the athletes, as it does on the hill, so its word is never under a boat.
  A.finish = function (x, y) {
    var P = this.P, x0 = this.x0 - 9, w = this.lw * this.n + 18, t = this.reduced ? 0.6 : this.t; if (y < -60 || y > this.H) return;
    x.fillStyle = 'rgba(' + P.shadow + ',.30)'; x.fillRect(x0 - 12, y - 1, w, 21); x.fillStyle = RED; x.fillRect(x0, y - 11, w, 22); x.fillStyle = '#fffaf2'; x.fillRect(x0, y - 11, w, 1.3); x.fillRect(x0, y + 9.7, w, 1.3); x.font = '600 13px ' + FONT; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('ARRIV\u00c9E', x0 + w * 0.27, y + 0.8); x.fillText('FINISH', x0 + w * 0.73, y + 0.8);
    var leaf = this.leaf || (this.leaf = new Path2D(Scene.LEAF)); x.save(); x.translate(x0 + w / 2, y); x.scale(0.0034, 0.0034); x.fill(leaf); x.restore(); x.fillStyle = P.body; [x0, x0 + w].forEach(function (px) { x.beginPath(); x.arc(px, y, 3.6, 0, TAU); x.fill(); });
    var cs = [RED, CREAM, GOLD, '#7dbdf2', P.body]; for (var s = 0; s < 2; s++) for (var i = 0; i < 11; i++) { var d = 10 + hash(i * 3 + s) * Math.min(30, Math.max(4, this.x0 - 14)), px = s ? x0 + w + d - 4 : x0 - d + 4, py = y + 22 + i * 7 + (this.reduced ? 0 : Math.sin(t * 6 + i * 2) * 1.1); x.fillStyle = 'rgba(' + P.shadow + ',.3)'; x.beginPath(); x.ellipse(px - 4, py + 2, 5, 2, -0.5, 0, TAU); x.fill(); x.fillStyle = cs[(i + s) % 5]; x.beginPath(); x.arc(px, py, 2.6, 0, TAU); x.fill(); }
  };
  A.record = function (x, y, st, cam, y0, y1) {
    var x0 = this.x0 - 8, w = this.lw * this.n + 16, g; this.tag = null; if (y < y0 - 8 || y > y1 + 10) return; g = x.createLinearGradient(0, y, 0, y + 30); g.addColorStop(0, 'rgba(240,189,74,.34)'); g.addColorStop(1, 'rgba(240,189,74,0)'); x.fillStyle = g; x.fillRect(x0, y, w, 30); x.fillStyle = GOLD; x.fillRect(x0, y - 1, w, 2.2); this.tag = [y, Math.round(st.record - cam), y0];
  };
  A.recordTag = function (x, st) { // slides along its line, or to the other side of it, to stay off boats and names
    if (!this.tag || this.hush > this.t) return; var y = this.tag[0], far = this.tag[1], txt = st.recordName + '  ' + Math.abs(far) + '\u00a0m' + (far < 0 ? ' behind' : ''); x.font = '600 12.5px ' + FONT; var tw = x.measureText(txt).width + 14, a = this.free(st, y, 19, tw), b = this.free(st, y - 19, 19, tw), under = y - 19 < this.tag[2] - 4 || a.c <= b.c + 0.2, f = under ? a : b;
    if (this.tx === undefined || this.reduced) { this.tx = f.px; this.ty = under ? 0 : -19; } this.tx += (f.px - this.tx) * 0.09; this.ty += ((under ? 0 : -19) - this.ty) * 0.15; if (f.c > 0.9) { txt = Math.abs(far) + '\u00a0m'; tw = x.measureText(txt).width + 12; f = this.free(st, y, 19, tw); if (f.c > 0.9) return; this.tx = f.px; this.ty = 0; }
    x.fillStyle = GOLD; x.fillRect(this.tx, y + this.ty, tw, 19); x.fillStyle = '#2a1c02'; x.textAlign = 'left'; x.textBaseline = 'middle'; x.fillText(txt, this.tx + 7, y + this.ty + 10);
  };
  // what each athlete leaves behind: two puddles for every stroke and a wake that shortens as the shell slows; or the lines of two skis
  A.trace = function (x, b, dt, s, win, st) {
    var m = this.mem[b.id] || (this.mem[b.id] = { v: 0, marks: [], n: 0, side: 0, since: 99 }), S = this.S, P = this.P, still = this.reduced, self = this; m.v += ((st.idle ? 0 : b.v) - m.v) * (1 - Math.exp(-dt * 9)); var e = clamp((m.v - 0.16) / 1.0, 0, 1), sg = this.surge(b, st);
    if (b.since < m.since - 0.05) { m.n = 0; m.side = (m.side + (m.push === 2 ? 3 : 1)) % 2; } m.since = b.since; m.push = b.push; var quiet = still || b.over && b.since > 3;
    m.pose = win ? stride(st.idle ? 0.12 : quiet ? 99 : b.since, st.idle ? 1 : b.push, m.side) : st.idle ? SET : quiet ? REST : row(b.since, b.push); if (still || st.idle) return;
    if (win) {
      var last = m.marks[m.marks.length - 1], f = m.pose.feet; if (!last || b.d - last.d > 0.3 || b.d < last.d) m.marks.push({ d: b.d, a: f[0].on ? b.x + f[0].x * S : null, b: f[1].on ? b.x + f[1].x * S : null });
      m.marks = m.marks.filter(function (k) { return b.y + (b.d - k.d) * s < self.H; }).slice(-70); x.strokeStyle = 'rgba(' + P.shadow + ',.40)'; x.lineWidth = 1.5; x.lineJoin = 'round'; x.beginPath();
      ['a', 'b'].forEach(function (q, i) { var pen = false; for (var j = m.marks.length - 1; j >= 0; j--) { var k = m.marks[j]; if (k[q] === null) { pen = false; continue; } var y = b.y + (b.d - k.d) * s + S * 0.46; if (!pen) { x.moveTo(k[q], y); pen = true; } else x.lineTo(k[q], y); } }); x.stroke();
    } else {
      var n = strokes(b.since, b.push); if (n > m.n && b.slowed < 0.3) { var th = -38 * TURN, bx = 0.098 * S + 0.23 * S * Math.cos(th), by = -0.23 * S * Math.sin(th); m.marks.push({ x: -bx, d: b.d - by / s, a: 0 }, { x: bx, d: b.d - by / s, a: 0 }); } m.n = n;
      m.marks = m.marks.filter(function (k) { k.a += dt; return k.a < 5 && b.y + (b.d - k.d) * s < self.H; }); x.strokeStyle = P.sky[3]; x.lineWidth = 1.3;
      m.marks.forEach(function (k) { var f = 1 - k.a / 5, r = S * (0.035 + 0.070 * Math.sqrt(k.a)), y = b.y + (b.d - k.d) * s; x.globalAlpha = 0.65 * f; x.beginPath(); x.ellipse(b.x + k.x, y, r, r * 0.72, 0, 0, TAU); if (k.a > 0.25) x.ellipse(b.x + k.x, y, r * 0.5, r * 0.34, 0, 0, TAU); x.stroke(); }); x.globalAlpha = 1; if (b.gone) return;
      if (e < 0.5) { x.lineWidth = 1; for (var i = 0; i < 2; i++) { var ph = mod(this.t * 0.22 + i * 0.5 + b.lane * 0.31, 1); x.globalAlpha = 0.30 * (1 - e * 2) * Math.sin(ph * Math.PI); x.beginPath(); x.ellipse(b.x, b.y, S * (0.07 + ph * 0.13), S * (0.50 + ph * 0.08), 0, 0, TAU); x.stroke(); } x.globalAlpha = 1; }       // nearly still: rings off the hull
      var len = S * lerp(0.12, 2.0, e) * (1 + 0.6 * sg), stern = b.y + S * 0.47, w = lerp(0.8, 4.4, e) + 4 * sg, col = sg > 0.05 ? mix(P.sky[3], this.colours(b).main, 0.62 * sg) : P.sky[3], g = x.createLinearGradient(0, stern, 0, stern + len); g.addColorStop(0, rgba(col, lerp(0.10, 0.62, e) + 0.3 * sg)); g.addColorStop(1, rgba(col, 0)); x.fillStyle = g; poly(x, [[b.x - 1 - sg, stern], [b.x + 1 + sg, stern], [b.x + w, stern + len], [b.x - w, stern + len]]);
      if (e > 0.04) { x.globalAlpha = 0.5 * e; x.lineWidth = 1.1; x.beginPath(); [-1, 1].forEach(function (q) { var wl = S * lerp(0.45, 1.4, e); x.moveTo(b.x + q * 1.5, b.y - S * 0.44); x.quadraticCurveTo(b.x + q * S * 0.09, b.y - S * 0.1, b.x + q * S * lerp(0.10, 0.23, e), b.y - S * 0.44 + wl); }); x.stroke(); x.globalAlpha = 1; }
    }
    this.blast(x, b, win, st, false);
  };
  // Three in a row. Under the racer: a bow wave lifting to a V, or two plumes of snow lit in the racer's colour. Over it: long light streaks, blown back.
  A.blast = function (x, b, win, st, over) {
    var a = this.surge(b, st), S = this.S, P = this.P, T = b.since, i, q, y, ph; if (win && !over && !b.over && b.push >= 0 && !this.reduced && !st.idle && b.push !== 2 && T < 1.1) this.dust(x, b, Math.sin(clamp((T - 0.15) / 0.9, 0, 1) * Math.PI) * 0.6, 6); if (a < 0.02) return; if (!b.own) a *= 0.6; var main = this.colours(b).main;
    if (over) {
      x.lineCap = 'round'; x.strokeStyle = P.ink === 'dark' ? mix(main, '#ffffff', 0.35) : mix(P.sky[3], '#ffffff', 0.5); for (i = 0; i < (b.own ? 13 : 5); i++) { ph = mod(hash(i + 3) + T * (1.3 + hash(i + 17) * 0.9), 1); q = (i % 2 ? 1 : -1) * (0.17 + hash(i + 29) * (b.own ? 0.62 : 0.30)) * this.lw; y = b.y - S * 0.8 + ph * S * 2.5; x.globalAlpha = a * 0.75 * Math.sin(ph * Math.PI); x.lineWidth = 1 + hash(i + 41) * 1.1; x.beginPath(); x.moveTo(b.x + q, y); x.lineTo(b.x + q, y + S * (0.28 + 0.42 * hash(i + 53))); x.stroke(); }
      x.globalAlpha = 1; return;
    }
    if (win) { var g = x.createLinearGradient(0, b.y, 0, b.y + S * 2.4); g.addColorStop(0, rgba(main, 0.50 * a)); g.addColorStop(1, rgba(main, 0)); x.fillStyle = g; poly(x, [[b.x - S * 0.10, b.y + S * 0.1], [b.x + S * 0.10, b.y + S * 0.1], [b.x + S * 0.30, b.y + S * 2.4], [b.x - S * 0.30, b.y + S * 2.4]]); this.dust(x, b, a, 16); return; }
    var bow = b.y - S * 0.50, r = S * (0.30 + 0.04 * Math.sin(T * 13)), l = S * (0.85 + 0.25 * a); [-1, 1].forEach(function (q) { var g = x.createLinearGradient(0, bow, 0, bow + l); g.addColorStop(0, rgba(mix(P.sky[3], '#ffffff', 0.6), 0.95 * a)); g.addColorStop(1, rgba(P.sky[3], 0)); x.fillStyle = g; x.beginPath(); x.moveTo(b.x, bow - S * 0.03); x.quadraticCurveTo(b.x + q * r * 0.55, bow + l * 0.22, b.x + q * r, bow + l); x.quadraticCurveTo(b.x + q * r * 0.36, bow + l * 0.36, b.x, bow + S * 0.07); x.fill(); });
    x.fillStyle = P.sun; for (i = 0; i < (b.own ? 12 : 5); i++) { ph = mod(hash(i + 61) + T * 1.5, 1); q = (i % 2 ? 1 : -1) * S * (0.06 + ph * 0.42 * (0.5 + hash(i + 67))); x.globalAlpha = a * (1 - ph); x.beginPath(); x.ellipse(b.x + q, bow + S * (0.02 + ph * 0.75), 1.6, 1.0, 0, 0, TAU); x.fill(); } x.globalAlpha = 1;       // spray
  };
  A.dust = function (x, b, a, n) { // snow thrown up behind the skis; on pale snow its own shade shows it
    var P = this.P, S = this.S, T = b.since, k, i, ph, q; if (a < 0.03) return; if (!b.own) n = Math.ceil(n * 0.6);
    for (k = 0; k < 2; k++) { x.fillStyle = k ? 'rgb(' + P.flake + ')' : 'rgba(' + P.shadow + ',.34)'; for (i = 0; i < n; i++) { ph = mod(i / n + T * 1.5, 1); q = (i % 2 ? 1 : -1) * S * (0.16 + ph * 0.34 * (0.6 + hash(i + 5))); x.globalAlpha = a * (1 - ph) * (k ? 1 : 0.8); x.beginPath(); x.arc(b.x + q - (k ? 0 : 2.4), b.y + S * (0.36 + ph * 1.05) + (k ? 0 : 2), 1.4 + ph * S * 0.075, 0, TAU); x.fill(); } } x.globalAlpha = 1;
  };
  // The count: a small number plate at the bow, or by the skier's shoulder, as on a start list. Three pips under your own fill with the run; gold from three on.
  A.bib = function (x, b, st, y0) {
    var S = this.S, P = this.P, own = b.own, hot = b.run >= 3, just = hot && b.push === 2 && b.since < 1.6, h = own ? 17 : 12.5, t = String(b.right), fs = own ? 14 : 10.5; if (!own && !b.right) return;
    x.font = '600 ' + fs + 'px ' + FONT; x.textAlign = 'center'; x.textBaseline = 'middle'; var w = Math.max(h, x.measureText(t).width + (own ? 9 : 6)), px = b.x + Math.min(this.world === 'winter' ? S * 0.36 : S * 0.17, this.lw / 2 - 6) + (own ? 2 : 0), py = Math.max(y0 + 10, b.y - S * 0.44), beat = just && !this.reduced ? 1 + 0.16 * Math.abs(Math.sin(b.since * 8)) * (1 - b.since / 1.6) : 1;
    if (own) {
      // to the right, to the left, or ahead of the bow: whichever is clear of the neighbours' oars and names. It stays put until it is in the way.
      var m = this.mem[b.id], W = this.W, lw = this.lw, reach = S * (this.world === 'winter' ? 0.24 : 0.3), low = py, high = Math.max(y0 + 6, b.y - S * 0.56 - h - 14);
      var side = function (k) { return k === 2 ? [b.x - w / 2, high] : [k ? 2 * b.x - px - w : px, low]; };
      var met = function (k) { var l = side(k)[0], top = side(k)[1], foot = top + h + 11; return l < 1 || l + w > W - 1 || st.boats.some(function (o) { if (o === b || o.gone || Math.abs(o.lane - b.lane) !== 1) return false; var name = o.y + S / 2 + 3, wide = Math.min(lw, 8 * o.name.length + 4) / 2; return (o.x - reach < l + w && o.x + reach > l && o.y - S * 0.5 < foot && o.y + S * 0.5 > top) || (o.x - wide < l + w && o.x + wide > l && name < foot && name + 34 > top); }); };
      m.flip = +m.flip || 0; if (met(m.flip) || (m.flip === 2 && b.since < 0.1)) { var free = [0, 1, 2].filter(function (k) { return !met(k); }); if (free.length) m.flip = free[0]; } py = side(m.flip)[1]; px = side(m.flip)[0];
    }
    px = clamp(px, 2, this.W - w - 2); x.save(); x.globalAlpha = b.away ? 0.45 : 1; x.translate(px + w / 2, py + h / 2); x.scale(beat, beat); x.fillStyle = 'rgba(' + P.shadow + ',.34)'; x.fillRect(-w / 2 - 1.5, -h / 2 + 1.6, w, h); x.fillStyle = hot ? GOLD : '#fffaf2'; x.fillRect(-w / 2, -h / 2, w, h); x.fillStyle = hot ? '#7a4f04' : this.colours(b).main; x.fillRect(-w / 2, h / 2 - (own ? 2.2 : 1.8), w, own ? 2.2 : 1.8); x.fillStyle = hot ? '#2a1c02' : P.body; x.fillText(t, 0, own ? -0.4 : -0.3);
    if (own) { var fill = just ? 3 : b.run % 3; for (var i = 0; i < 3; i++) { var cx = (i - 1) * 7, on = i < fill; x.beginPath(); x.arc(cx, h / 2 + 6.5, on ? 2.9 : 2.3, 0, TAU); x.fillStyle = on ? GOLD : P.ink === 'dark' ? 'rgba(255,255,255,.8)' : 'rgba(255,255,255,.22)'; x.fill(); x.lineWidth = 1; x.strokeStyle = P.ink === 'dark' ? rgba(P.body, 0.75) : 'rgba(255,255,255,.85)'; if (on) x.strokeStyle = P.ink === 'dark' ? '#7a4f04' : '#fff6da'; x.stroke(); } }
    x.restore();
  };
  A.birds = function (x, W, y0, y1) { // the same geese, now flying between us and the course
    if (this.P.night || this.calm) return; var t = this.reduced ? 9 : this.t, gx = mod(t * 17 + 900, W + 1500) - 60, gy = lerp(y0 + (y1 - y0) * 0.42, y0 - 20, clamp(gx / W, -0.3, 1.3)), P = this.P; if (gx > W + 90) return;
    [[0, 0], [-15, 3], [-3, 15], [-30, 6], [-6, 30], [-45, 9], [-9, 45]].forEach(function (g, i) { var f = 5.5 + Math.sin(t * 6 + i) * 1.6; [['rgba(' + P.shadow + ',.16)', -16, 13], [P.body, 0, 0]].forEach(function (k) { x.save(); x.translate(gx + g[0] + k[1], gy + g[1] + k[2]); x.rotate(0.85); x.fillStyle = x.strokeStyle = k[0]; x.lineWidth = 1.5; x.beginPath(); x.ellipse(0, 0, 1.2, 3.6, 0, 0, TAU); x.fill(); x.beginPath(); x.moveTo(-f, 2); x.quadraticCurveTo(-f * 0.5, -1.6, 0, -0.6); x.quadraticCurveTo(f * 0.5, -1.6, f, 2); x.stroke(); x.restore(); }); });
  };
  A.snow = function (x, W, y0, y1, flow) { var t = this.reduced ? 2 : this.t, h = y1 - y0 + 17; x.fillStyle = 'rgb(' + this.P.flake + ')'; for (var i = 0; i < 30; i++) { var z = 0.6 + (i % 5) * 0.12, y = mod(i * 59.3 + flow * 1.12 * z + t * 16 * z, h); x.globalAlpha = 0.8 * clamp((h - y) / 80, 0, 1); x.beginPath(); x.arc(mod(i * 73.7 + Math.sin(t * 0.6 + i) * 10 - t * 9 * z, W + 20) - 10, y0 + y - 20, 1.6 * z, 0, TAU); x.fill(); } x.globalAlpha = 1; };
  A.say = function (x, t, px, y, col, own) { var P = this.P; x.lineJoin = 'round'; x.lineWidth = own ? 5 : 3; x.strokeStyle = P.ink === 'dark' ? rgba(own ? '#ffffff' : P.ground[1], own ? 0.95 : 0.85) : rgba(P.body, 0.66); x.strokeText(t, px, y); x.fillStyle = col; x.fillText(t, px, y); };
  A.labels = function (x, st, y0, y1) {
    var self = this, S = this.S, big = this.lw > 60, P = this.P, dark = P.ink === 'dark', win = this.world === 'winter', arch = this.arch(st); x.textAlign = 'center'; x.textBaseline = 'top';
    var under = function (b) { var y = Math.min(b.y + S * (b.loops ? 0.88 : 0.5) + 5, y1 - 33); return y < arch + 13 && y + 32 > arch - 12 ? arch + 14 : y; };
    st.boats.forEach(function (b) {
      if (b.gone || b.y + S * 0.2 > y1) return; var size = big ? 14.5 : 13, y = under(b), nm = st.idle && self.lw < 62 ? String(b.lane + 1) : b.own && !st.idle ? 'You' : b.name, max = self.lw - 3; if (!st.idle && !st.boats.some(function (o) { return o !== b && !o.gone && Math.abs(o.lane - b.lane) === 1 && Math.abs(under(o) - y) < 34; })) max = Math.max(max, Math.min(self.lw + 16, 2 * Math.min(b.x, self.W - b.x) - 6)); if (!st.idle && !st.boats.some(function (o) { return o !== b && !o.gone && Math.abs(o.lane - b.lane) === 1 && (Math.abs(under(o) - y) < 34 || (o.y + S * 0.42 > y && o.y - S / 2 < y + 32)); })) max = Math.min(self.lw * 1.7, 2 * Math.min(b.x, self.W - b.x) - 6); if (st.idle) y = self.cy + S / 2 + (win ? 10 : 18); x.font = '600 ' + size + 'px ' + FONT; while (x.measureText(nm).width > max && size > 11.5) { size -= 0.5; x.font = '600 ' + size + 'px ' + FONT; }
      if (x.measureText(nm).width > max) { while (nm.length > 2 && x.measureText(nm + '\u2026').width > max) nm = nm.slice(0, -1); nm = nm.trim() + '\u2026'; }
      self.say(x, nm, b.x, y, dark ? (b.own ? '#961420' : P.body) : '#fff', dark && b.own); if (b.note) { x.font = '500 ' + (big ? 13.5 : 12.5) + 'px ' + FONT; self.say(x, b.note, b.x, y + (big ? 16 : 14), dark ? P.body : '#fff', dark && b.own); }
    });
  };
  // the whole course at a glance, under the figures at the top of the screen, in the manner of the solo race
  A.course = function (st, cx, cy, w) {
    var x = this.x, self = this, P = this.P, X = function (d) { return cx + w * clamp(d / st.metres, 0, 1); }; x.lineCap = 'round'; x.strokeStyle = 'rgba(255,255,255,.45)'; x.lineWidth = 3; x.beginPath(); x.moveTo(cx, cy); x.lineTo(cx + w, cy); x.stroke();
    x.fillStyle = '#fff'; x.fillRect(cx + w - 1, cy - 7, 2.6, 14); (st.gates || []).forEach(function (g) { x.fillStyle = '#fff'; x.beginPath(); x.arc(X(g), cy, 4.2, 0, TAU); x.fill(); x.fillStyle = '#101826'; x.beginPath(); x.arc(X(g), cy, 2.6, 0, TAU); x.fill(); }); if (st.record !== null && st.record !== undefined) { x.fillStyle = GOLD; x.fillRect(X(st.record) - 1.4, cy - 8, 2.8, 16); }
    st.boats.slice().sort(function (a, b) { return (a.own ? 1 : 0) - (b.own ? 1 : 0); }).forEach(function (b) { x.globalAlpha = b.away ? 0.4 : 1; x.fillStyle = b.own ? '#fff' : P.body; x.beginPath(); x.arc(X(b.d), cy, b.own ? 8 : 6, 0, TAU); x.fill(); x.fillStyle = self.colours(b).main; x.beginPath(); x.arc(X(b.d), cy, b.own ? 5.8 : 4.7, 0, TAU); x.fill(); }); x.globalAlpha = 1;
  };
  window.Above = Above;
})();
