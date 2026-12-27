/* Olympics Dash, biathlon: the shooting range. Three steps: set the wind, set the distance, then shoot. A gold marker shows what each dial says;
   line it up with the flag, then with the targets. After that the target drifts about in the sight and one tap fires. Holding your breath is a
   bonus: for a moment the sight is much steadier, then you breathe out and have to wait before you can hold it again. together.js is told only the
   time of a shot and how far off it was. */
(function () {
  'use strict';
  var Q = Scene.kit, lerp = Q.lerp, clamp = Q.clamp, smooth = Q.smooth, RED = Q.RED, FONT = Q.FONT, TAU = Math.PI * 2, GOLD = '#efb93f', INK = '#15243f';
  // How hard it is. Lengths are in targets: 1 is the edge of the black.
  var EASE = {
    sway: [1.60, 2.10],        // how far the target drifts, heart calm and heart racing
    lap: [3.4, 2.6],           // seconds for one drift there and back, calm and racing
    stand: 0.93,               // standing up, everything takes this share of the time
    drift: 0.32, drop: 0.32,   // how far one click of wind, or 10 metres, moves a shot
    edge: 1.12,                // a shot that only clips the edge still counts
    hold: 1.9, rest: 3.6,      // seconds a breath lasts, and seconds before the next
    steady: 0.36, slow: 0.70   // holding it: what is left of the drift, and of its speed
  };
  var FAR = [30, 40, 60, 70], SETTLE = 13, SHOWN = 0.95;         // seconds for the heart to settle most of the way; seconds a shot stays on show

  // The same for everyone in a race: how far the targets are and how the wind blows, at each stop
  function field(seed, stop) {
    var r = Q.rng(seed % 1000003 + 11), all = [], n; for (n = 0; n <= stop; n++) { var pool = FAR.filter(function (d) { return !(n && d === all[n - 1].far); }); all.push({ far: pool[Math.floor(r() * pool.length)], wind: (r() < 0.5 ? -1 : 1) * (1 + Math.floor(r() * (n ? 4 : 3))) }); } return all[stop];
  }

  function Range(canvas, opts) { this.c = canvas; this.x = canvas.getContext('2d'); this.reduced = !!opts.reduced; this.fire = opts.fire; this.now = opts.now; this.sound = opts.sound || function () {}; this.on = false; this.t = 0; }
  var R = Range.prototype;
  // at: when you arrived, race ms. fit: how fast you came in, as a share of record pace. shots: those already fired, after a reload. dial: kept by together.js
  R.start = function (o) {
    this.stop = o.stop; this.P = o.P; this.f = field(o.seed, o.stop); this.at = o.at; this.shots = o.shots.slice(); this.last = o.shots.length ? o.shots[o.shots.length - 1].t : 0; this.race = clamp(0.55 + 0.4 * o.fit, 0.55, 1);
    this.dial = o.dial; this.dial.step = this.dial.step || 0; this.p = o.seed % 7; this.till = 0; this.kick = 0; this.slide = 1; this.flap = 0; this.lean = this.f.wind; this.mark = null; this.needle = this.dial.wind; this.reach = this.dial.far; this.calm = 0; this.breath = 'ready'; this.air = 1; this.since = 0; this.key = null; this.on = true; this.tell();
  };
  R.tell = function () { this.words = this.dial.step === 0 ? 'First, the wind. Turn the dial until the gold marker meets the flag.' : this.dial.step === 1 ? 'Now the distance. Move the gold line to the targets.' : 'Fire when the black drifts to the middle. Holding your breath steadies it.'; };
  Object.defineProperty(R, 'phase', { get: function () { return this.dial.step === 0 ? 'wind' : this.dial.step === 1 ? 'far' : this.shots.length >= 5 ? 'over' : this.till > 0 || this.now() < this.last + Pace.NEXT - 60 && this.shots.length ? 'shot' : 'aim'; } });
  R.heart = function () { return this.race * Math.exp(-Math.max(0, this.now() - this.at) / 1000 / SETTLE); };
  R.turn = function (which, by) { if (!this.on || this.now() - this.at < 350) return; var d = this.dial; if (which === 'wind') d.wind = clamp(d.wind + by, -4, 4); else d.far = clamp(d.far + by * 10, 30, 70); };
  R.ready = function () { return this.on && this.phase === 'aim' && this.since > 0.4; };
  R.set = function () { if (!this.on || this.dial.step > 1 || this.since < 0.35 || this.now() - this.at < 500) return; this.dial.step++; this.since = 0; this.tell(); };
  R.back = function () { if (!this.on || this.phase !== 'aim') return; this.dial.step = 0; this.since = 0; this.tell(); };
  R.inhale = function () { if (!this.on || this.dial.step < 2 || this.breath !== 'ready' || this.shots.length > 4) return; this.breath = 'held'; this.sound(6); };
  // where the middle of the sight is, measured from the middle of the target
  R.aim = function () { var a = lerp(EASE.sway[0], EASE.sway[1], this.heart()) * lerp(1, EASE.steady, this.calm), p = this.p; return { x: a * (0.80 * Math.sin(p) + 0.20 * Math.sin(2.7 * p + 1)), y: a * 0.8 * (0.80 * Math.sin(1.43 * p + 2) + 0.20 * Math.sin(3.1 * p)) }; };
  R.press = function () {
    if (!this.on) return; if (this.dial.step < 2) { this.set(); return; } if (!this.ready()) return; var a = this.aim(), d = this.dial, dx = EASE.drift * (this.f.wind - d.wind), dy = EASE.drop * (this.f.far - d.far) / 10, hx = a.x + dx, hy = a.y + dy, off = Math.sqrt(hx * hx + hy * hy) / EASE.edge;
    var t = Math.max(this.now(), this.shots.length ? this.last + Pace.NEXT : this.at + Pace.FIRST), k = Pace.code(t, off), shot = Pace.shot(k); this.last = shot.t; this.shots.push(shot); this.mark = { x: a.x, y: a.y, dx: dx, dy: dy, hit: shot.hit }; this.till = SHOWN; this.kick = 1; this.since = 0;
    var side = hx > 0.4 ? 'right' : hx < -0.4 ? 'left' : '', up = hy > 0.4 ? 'low' : hy < -0.4 ? 'high' : '', ax = Math.abs(dx), ay = Math.abs(dy); this.words = shot.hit ? (shot.close > 0.65 ? 'Dead centre.' : 'Hit.') : 'Missed, ' + (up && side ? up + ' and ' + side : up || (side ? 'to the ' + side : 'just')) + '.';
    if (Math.max(ax, ay) > 0.5) this.words += ax >= ay ? ' The wind took it. Check your sights.' : ' The distance is off. Check your sights.'; this.fire(k);
  };
  R.frame = function (dt) {                           // dt in race seconds
    if (!this.on) return; this.t += dt; this.since += dt; var h = this.heart(), over = this.shots.length > 4;
    if (this.till > 0) { this.till -= dt; if (this.till <= 0 && !over) { this.mark = null; this.slide = 0; this.p += 1.9; } }
    else if (this.dial.step > 1 && !over) this.p += dt * TAU / (lerp(EASE.lap[0], EASE.lap[1], h) * (this.stop % 2 ? EASE.stand : 1)) * lerp(1, EASE.slow, this.calm);
    if (this.breath === 'held') { this.air -= dt / EASE.hold; if (this.air <= 0) { this.air = 0; this.breath = 'spent'; this.sound(7); } } else if (this.breath === 'spent') { this.air += dt / EASE.rest; if (this.air >= 1) { this.air = 1; this.breath = 'ready'; } }
    this.calm += ((this.breath === 'held' ? 1 : 0) - this.calm) * (1 - Math.exp(-dt * 8)); this.slide = Math.min(1, this.slide + dt * 4); this.kick *= Math.exp(-dt * 7); this.flap += dt * (1.5 + Math.abs(this.lean) * 2.6); var k = 1 - Math.exp(-dt * 14); this.needle += (this.dial.wind - this.needle) * k; this.reach += (this.dial.far - this.reach) * k; this.draw(h);
  };
  R.draw = function (h) {
    var b = this.c.getBoundingClientRect(), dpr = Math.min(window.devicePixelRatio || 1, 2), W = b.width, H = b.height, x = this.x, P = this.P, self = this, step = this.dial.step; if (!W || !H) return;
    if (this.c.width !== Math.round(W * dpr) || this.c.height !== Math.round(H * dpr) || this.key !== P.id) { this.c.width = Math.round(W * dpr); this.c.height = Math.round(H * dpr); this.key = P.id; this.back_ = Q.tile(W, H, dpr, function (y) { self.land(y, W, H); }); }
    x.setTransform(dpr, 0, 0, dpr, 0, 0); x.drawImage(this.back_, 0, 0, W, H);
    if (step !== 0) this.lane(x, W, H, step === 1); if (step !== 1) this.flag(x, W, H, step === 0);
    if (!this.reduced) { x.fillStyle = 'rgb(' + P.flake + ')'; for (var i = 0; i < 26; i++) { var z = 0.6 + (i % 4) * 0.2, px = Q.mod(i * 71.3 + this.t * this.lean * 26 * z, W + 20) - 10, py = Q.mod(i * 37.7 + this.t * 17 * z, H + 10) - 5; x.globalAlpha = 0.75; x.beginPath(); x.ellipse(px, py, 1.3 * z + Math.abs(this.lean) * 0.7, 1.2 * z, 0, 0, TAU); x.fill(); } x.globalAlpha = 1; }
    if (step > 1) this.sight(x, W, H, h);
  };
  // the start screen's mountains and spruces, and the snow of the range
  R.land = function (x, W, H) {
    var P = this.P, hz = H * 0.36, g = x.createLinearGradient(0, 0, 0, hz + 6), r = Q.rng(19), i; [0, 0.4, 0.75, 1].forEach(function (s, k) { g.addColorStop(s, P.sky[k]); }); x.fillStyle = g; x.fillRect(0, 0, W, hz + 8);
    x.save(); x.beginPath(); x.rect(0, 0, W, hz + 4); x.clip(); Q.range(x, Q.rng(5), W, 5, hz + 6, H * 0.12, H * 0.30, P.mid[0], P.mid[1], P.haze); x.restore();
    g = x.createLinearGradient(0, hz, 0, H); P.ground.forEach(function (c, k) { g.addColorStop([0, 0.3, 0.72, 1][k], c); }); x.fillStyle = g; x.beginPath(); x.moveTo(0, hz + 3); for (i = 0; i <= W; i += 12) x.lineTo(i, hz + 2 * Math.sin(i / 37)); x.lineTo(W, H); x.lineTo(0, H); x.fill();
    x.fillStyle = x.strokeStyle = P.tree; for (i = 0; i < 15; i++) { var t = (i + r() * 0.8) / 15, hh = H * lerp(0.10, 0.24, r()); Q.spruce(x, t * W, hz + 5 + r() * 4, hh, hh * 0.42, Q.rng(i * 7 + 3)); }
  };
  var label = function (x, t, px, py, size, col) { x.font = '600 ' + size + 'px ' + FONT; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineWidth = 3.5; x.lineJoin = 'round'; x.strokeStyle = 'rgba(255,255,255,.9)'; x.strokeText(t, px, py); x.fillStyle = col || INK; x.fillText(t, px, py); };
  // The lane to the targets, with a red-topped stake every 10 metres. Large while you set the distance, and at the right while you shoot.
  R.lane = function (x, W, H, big) {
    var P = this.P, y0 = H - (big ? 6 : 3), y1 = H * 0.36 + (big ? 9 : 11), cx = W * (big ? 0.5 : 0.865), half = big ? Math.min(W * 0.30, 130) : W * 0.115, D = this.f.far, at = function (z) { var e = big ? 230 : 60, u = z / (z + e) / (70 / (70 + e)), k = 1 - 0.60 * u; return { y: lerp(y0, y1, u), k: k, w: half * k }; }, z, a = at(0), b = at(D);
    x.fillStyle = 'rgba(' + P.shadow + ',.16)'; Q.poly(x, [[cx - a.w, a.y], [cx + a.w, a.y], [cx + b.w, b.y], [cx - b.w, b.y]]);
    for (z = D; z >= 10; z -= 10) {
      var p = at(z), hh = H * (big ? 0.17 : 0.155) * p.k; if (z === D) this.board(x, cx, p.y, p.w * (big ? 1.15 : 1.55), p.k, H);
      (big ? [-1, 1] : [z / 10 % 2 ? 1 : -1]).forEach(function (s) { var px = cx + s * p.w; x.strokeStyle = 'rgba(' + P.shadow + ',.4)'; x.lineWidth = 1.6 * p.k; x.beginPath(); x.moveTo(px, p.y); x.lineTo(px - hh * 0.8, p.y + hh * 0.22); x.stroke(); x.strokeStyle = P.body; x.lineWidth = 3.4 * p.k; x.lineCap = 'butt'; x.beginPath(); x.moveTo(px, p.y); x.lineTo(px, p.y - hh); x.stroke(); x.strokeStyle = RED; x.lineWidth = 5.4 * p.k; x.beginPath(); x.moveTo(px, p.y - hh * 0.55); x.lineTo(px, p.y - hh); x.stroke(); });
      if (big) label(x, z + ' m', cx + p.w + 25, p.y - 3, 11.5);
    }
    if (big) { var m = at(this.reach), l = cx - m.w - 9, r = cx + m.w + 5; [[6, 'rgba(255,255,255,.9)'], [3.4, GOLD]].forEach(function (k) { x.strokeStyle = k[1]; x.lineWidth = k[0]; x.lineCap = 'round'; x.beginPath(); x.moveTo(l, m.y); x.lineTo(r, m.y); x.stroke(); }); x.fillStyle = GOLD; x.strokeStyle = '#fff'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(l + 1, m.y); x.lineTo(l - 13, m.y - 8); x.lineTo(l - 13, m.y + 8); x.closePath(); x.fill(); x.stroke(); x.lineCap = 'butt'; }
  };
  R.board = function (x, cx, y, w, k, H) { var h = Math.max(7, w * 0.30), i, shots = this.shots; x.fillStyle = this.P.body; x.fillRect(cx - w / 2, y - h - H * 0.02, w, h); x.fillRect(cx - w / 2 + 1, y - H * 0.02, 1.4, H * 0.02); x.fillRect(cx + w / 2 - 2.4, y - H * 0.02, 1.4, H * 0.02); for (i = 0; i < 5; i++) { x.beginPath(); x.arc(cx + (i - 2) * w * 0.185, y - h / 2 - H * 0.02, Math.max(1.5, w * 0.062), 0, TAU); x.fillStyle = shots[i] && shots[i].hit ? '#fff' : 'rgba(255,255,255,.32)'; x.fill(); } };
  // A strip of red cloth: nearly hanging in a light wind, straight out in a strong one, always the way the wind blows. While you set the wind it is
  // large, against a scale from 0 to 4 each way, and the gold marker on the scale is your dial.
  var hang = function (w) { return lerp(1.42, 0.06, clamp(Math.abs(w) / 4, 0, 1)); };
  R.flag = function (x, W, H, big) {
    var P = this.P, px = W * (big ? 0.5 : 0.135), y0 = H * (big ? 0.98 : 0.90), y1 = H * (big ? 0.17 : 0.13), L = big ? Math.min(W * 0.27, H * 0.60) : Math.min(W * 0.125, H * 0.27), a = Math.abs(this.lean), s = this.lean < 0 ? -1 : 1, down = hang(this.lean), i, N = 9, top = [], bot = [], wide = H * (big ? 0.115 : 0.062), self = this;
    if (big) { x.fillStyle = 'rgba(255,255,255,.34)'; x.beginPath(); x.moveTo(px, y1); x.arc(px, y1, L * 1.30, hang(4) - 0.10, Math.PI - hang(4) + 0.10); x.closePath(); x.fill(); }
    x.strokeStyle = 'rgba(' + P.shadow + ',.4)'; x.lineWidth = big ? 3.5 : 2.5; x.beginPath(); x.moveTo(px, y0); x.lineTo(px - H * 0.36, y0 + H * 0.08); x.stroke(); x.strokeStyle = P.body; x.lineWidth = big ? 4.5 : 3; x.beginPath(); x.moveTo(px, y0); x.lineTo(px, y1 - 3); x.stroke();
    if (big) for (i = -4; i <= 4; i++) { if (!i) continue; var g = hang(i), sx = i < 0 ? -1 : 1; x.strokeStyle = INK; x.lineWidth = 2; x.beginPath(); x.moveTo(px + sx * Math.cos(g) * L * 1.05, y1 + Math.sin(g) * L * 1.05); x.lineTo(px + sx * Math.cos(g) * L * 1.13, y1 + Math.sin(g) * L * 1.13); x.stroke(); label(x, String(Math.abs(i)), px + sx * Math.cos(g) * L * 1.24, y1 + Math.sin(g) * L * 1.24, 13); }
    var bend = big ? 0.45 : 1; for (i = 0; i <= N; i++) { var u = i / N, wave = (this.reduced ? 0 : Math.sin(this.flap * 2.2 - u * 5) * u * lerp(0.05, 0.13, a / 4)) * L * bend, dx = Math.cos(down) * L * u, dy = Math.sin(down) * L * u, w2 = wide * (1 - u * 0.25); top.push([px + s * (dx + Math.sin(down) * (wave - (big ? -w2 / 2 : 0))), y1 + dy + Math.cos(down) * (wave - (big ? w2 / 2 : 0))]); bot.push([px + s * (dx + Math.sin(down) * wave - Math.sin(down) * (big ? w2 / 2 : w2)), y1 + dy + Math.cos(down) * wave + Math.cos(down) * (big ? w2 / 2 : w2)]); }
    x.fillStyle = RED; x.strokeStyle = 'rgba(255,255,255,.8)'; x.lineWidth = 1; x.beginPath(); top.concat(bot.reverse()).forEach(function (p, j) { if (j) x.lineTo(p[0], p[1]); else x.moveTo(p[0], p[1]); }); x.closePath(); x.fill(); x.stroke(); x.fillStyle = P.body; x.beginPath(); x.arc(px, y1 - 4, big ? 4 : 2.8, 0, TAU); x.fill();
    if (big) { var n = self.needle, A = n < 0 ? Math.PI - lerp(Math.PI / 2, hang(1), Math.min(1, -n)) : lerp(Math.PI / 2, hang(1), Math.min(1, n)); if (Math.abs(n) > 1) A = n < 0 ? Math.PI - hang(n) : hang(n); var c = Math.cos(A), e = Math.sin(A), q = function (r, o) { return [px + c * r - e * o, y1 + e * r + c * o]; }, t = [q(L * 0.99, 0), q(L * 1.16, -9), q(L * 1.16, 9)]; [[6, 'rgba(255,255,255,.9)'], [3, GOLD]].forEach(function (k) { x.strokeStyle = k[1]; x.lineWidth = k[0]; x.beginPath(); x.moveTo(px + c * 10, y1 + e * 10); x.lineTo(t[0][0], t[0][1]); x.stroke(); }); x.fillStyle = GOLD; x.strokeStyle = '#fff'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(t[0][0], t[0][1]); x.lineTo(t[1][0], t[1][1]); x.lineTo(t[2][0], t[2][1]); x.closePath(); x.fill(); x.stroke(); }
  };
  // Looking through the sight. Its cross stays in the middle; the target drifts behind it. The ring outside is your breath.
  R.sight = function (x, W, H, h) {
    var P = this.P, r = Math.min(H * 0.465, W * 0.24), cx = W / 2, cy = H / 2, u = r / 2.45 * lerp(1, 1.14, this.calm), beat = this.reduced ? 0 : Math.pow(Math.max(0, Math.sin(this.t * lerp(1.2, 2.8, h) * Math.PI)), 6) * h * 1.6, sh = this.reduced ? 0 : this.kick * 7, m = this.mark, a = m || this.aim(), X = -a.x * u, Y = -a.y * u, held = this.breath === 'held';
    x.save(); x.translate(cx, cy - sh); x.fillStyle = 'rgba(' + P.shadow + ',.35)'; x.beginPath(); x.arc(2, 5, r + 3, 0, TAU); x.fill(); x.save(); x.beginPath(); x.arc(0, 0, r, 0, TAU); x.clip(); x.fillStyle = '#f4f7fa'; x.fillRect(-r, -r, 2 * r, 2 * r); x.fillStyle = 'rgba(' + P.shadow + ',.10)'; x.fillRect(-r, Y + u * 1.45, 2 * r, 2 * r);
    var slide = (1 - smooth(this.slide)) * r * 2.2, down = m && m.hit && this.till < SHOWN - 0.12; x.save(); x.translate(X + slide, Y); x.beginPath(); x.arc(0, 0, u, 0, TAU); x.fillStyle = down ? '#fff' : '#101826'; x.fill(); x.lineWidth = 2; x.strokeStyle = down ? '#101826' : 'rgba(16,24,38,.4)'; x.stroke(); x.beginPath(); x.arc(0, 0, u * 0.4, 0, TAU); x.lineWidth = 1.3; x.strokeStyle = down ? 'rgba(16,24,38,.35)' : 'rgba(255,255,255,.55)'; x.stroke(); x.restore();
    [[5, 'rgba(255,255,255,.9)'], [2.4, RED]].forEach(function (k) { x.lineWidth = k[0]; x.strokeStyle = k[1]; x.globalAlpha = m ? 0.4 : 1; x.beginPath(); x.moveTo(0, -r); x.lineTo(0, -u * 0.22); x.moveTo(0, u * 0.22); x.lineTo(0, r); x.moveTo(-r, 0); x.lineTo(-u * 0.22, 0); x.moveTo(u * 0.22, 0); x.lineTo(r, 0); x.stroke(); }); x.globalAlpha = 1; if (!m) { x.fillStyle = '#fff'; x.beginPath(); x.arc(0, 0, 3.6, 0, TAU); x.fill(); x.fillStyle = RED; x.beginPath(); x.arc(0, 0, 2.4, 0, TAU); x.fill(); }
    if (m) { var mx = m.dx * u, my = m.dy * u; if (Math.abs(m.dx) + Math.abs(m.dy) > 0.3) { x.setLineDash([3, 4]); x.lineWidth = 2; x.strokeStyle = GOLD; x.beginPath(); x.moveTo(0, 0); x.lineTo(mx, my); x.stroke(); x.setLineDash([]); } x.beginPath(); x.arc(mx, my, 6, 0, TAU); x.fillStyle = m.hit ? GOLD : RED; x.fill(); x.lineWidth = 2; x.strokeStyle = '#fff'; x.stroke(); }
    if (this.kick > 0.5) { x.fillStyle = 'rgba(255,255,255,' + (this.kick - 0.5) + ')'; x.fillRect(-r, -r, 2 * r, 2 * r); } x.restore();
    x.lineWidth = 7 + beat; x.strokeStyle = P.body; x.beginPath(); x.arc(0, 0, r, 0, TAU); x.stroke(); if (this.air > 0.01) { x.lineWidth = held ? 4.5 : 2.5; x.strokeStyle = held ? GOLD : this.breath === 'ready' ? 'rgba(255,255,255,.75)' : 'rgba(255,255,255,.40)'; x.beginPath(); x.arc(0, 0, r, -Math.PI / 2, -Math.PI / 2 + TAU * this.air); x.stroke(); } x.restore();
  };
  Range.field = field; Range.EASE = EASE; window.Range2 = Range;
})();
