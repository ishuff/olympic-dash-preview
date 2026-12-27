/* Olympics Dash: the soundtrack. Two original pieces, played by the phone itself, note by note; there are no recordings.
   Rowing: "Across the Lake", a slow rolling six-beat in D for piano and strings. Skiing: "First Light on the Mountain", a bright brass march in B flat.
   The band grows with a run of right answers; a surge brings everybody in. The button at the top left turns it off, and the phone remembers. */
(function () {
  'use strict';
  /* Each piece: 16 bars. beat = one step in seconds, steps in a bar. chords: bass note, then the notes above. tune: [step, length, note], bar by bar. */
  var LAKE = {
    step: 0.335, steps: 6,
    chords: [[38, 62, 66, 69], [37, 61, 64, 69], [35, 62, 66, 71], [43, 62, 67, 71], [42, 62, 66, 69], [40, 59, 64, 67], [43, 59, 62, 67], [45, 61, 64, 69],
      [35, 62, 66, 71], [43, 62, 67, 71], [38, 62, 66, 69], [45, 61, 64, 69], [35, 62, 66, 71], [43, 62, 67, 71], [40, 59, 64, 67], [45, 61, 64, 67]],
    tune: [[[0, 3, 66], [3, 1, 64], [4, 2, 66]], [[0, 3, 64], [3, 3, 61]], [[0, 3, 62], [3, 1, 66], [4, 2, 71]], [[0, 2, 71], [2, 1, 69], [3, 3, 67]], [[0, 3, 66], [3, 1, 69], [4, 2, 74]], [[0, 3, 71], [3, 3, 67]], [[0, 2, 71], [2, 1, 73], [3, 3, 74]], [[0, 5, 73]],
      [[0, 3, 74], [3, 1, 73], [4, 2, 71]], [[0, 2, 74], [2, 1, 76], [3, 3, 74]], [[0, 4, 78], [4, 2, 76]], [[0, 3, 73], [3, 3, 69]], [[0, 3, 71], [3, 1, 74], [4, 2, 78]], [[0, 3, 79], [3, 3, 78]], [[0, 2, 76], [2, 1, 74], [3, 3, 71]], [[0, 5, 73]]]
  };
  var PEAK = {
    step: 0.238, steps: 8,
    chords: [[34, 58, 62, 65], [33, 57, 60, 65], [31, 58, 62, 67], [39, 58, 63, 67], [38, 58, 62, 65], [39, 58, 63, 67], [41, 58, 60, 65], [41, 57, 60, 65],
      [31, 58, 62, 67], [39, 58, 63, 67], [34, 58, 62, 65], [41, 57, 60, 65], [31, 58, 62, 67], [36, 58, 63, 67], [41, 58, 60, 65], [41, 57, 60, 63]],
    tune: [[[0, 3, 70], [3, 1, 65], [4, 2, 70], [6, 2, 74]], [[0, 6, 72], [6, 2, 69]], [[0, 3, 70], [3, 1, 74], [4, 4, 79]], [[0, 3, 77], [3, 1, 75], [4, 2, 74], [6, 2, 72]], [[0, 3, 74], [3, 1, 70], [4, 4, 77]], [[0, 3, 79], [3, 1, 77], [4, 2, 75], [6, 2, 79]], [[0, 4, 77], [4, 2, 75], [6, 2, 72]], [[0, 7, 72]],
      [[0, 2, 74], [2, 2, 70], [4, 4, 79]], [[0, 3, 79], [3, 1, 80], [4, 2, 79], [6, 2, 75]], [[0, 6, 77], [6, 2, 74]], [[0, 4, 72], [4, 4, 77]], [[0, 2, 79], [2, 2, 77], [4, 4, 74]], [[0, 3, 75], [3, 1, 74], [4, 4, 72]], [[0, 2, 70], [2, 2, 72], [4, 2, 75], [6, 2, 74]], [[0, 7, 72]]]
  };
  var hz = function (n) { return 440 * Math.pow(2, (n - 69) / 12); };

  /* ---------- the band ---------- */
  function Band(ctx) {
    var c = this.c = ctx, press = c.createDynamicsCompressor(), room = c.createConvolver(), n = Math.floor(c.sampleRate * 2.6), ir = c.createBuffer(2, n, c.sampleRate), i, k, d;
    for (k = 0; k < 2; k++) { d = ir.getChannelData(k); for (i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2.8); }
    room.buffer = ir; this.out = c.createGain(); this.dry = c.createGain(); this.wet = c.createGain(); this.wet.gain.value = 0.30; this.dry.connect(press); this.wet.connect(room); room.connect(press);
    press.threshold.value = -16; press.ratio.value = 5; this.low = c.createGain(); press.connect(this.low); this.low.connect(this.out); this.out.connect(c.destination); this.tones = []; this.out.gain.value = 0;
    this.noise = c.createBuffer(1, c.sampleRate, c.sampleRate); d = this.noise.getChannelData(0); for (i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  Band.prototype.to = function (g, send, pan) { var x = g; if (pan && this.c.createStereoPanner) { x = this.c.createStereoPanner(); x.pan.value = pan; g.connect(x); } x.connect(this.dry); if (send) { var s = this.c.createGain(); s.gain.value = send; x.connect(s); s.connect(this.wet); } };
  Band.prototype.env = function (t, a, peak, hold, rel) { var g = this.c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(peak, t + a); g.gain.setValueAtTime(peak, t + Math.max(a, hold)); g.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(a, hold) + rel); return g; };
  Band.prototype.osc = function (type, f, t, end, to, cents) { var o = this.c.createOscillator(); o.type = type; o.frequency.value = f; if (cents) o.detune.value = cents; o.connect(to); o.start(t); o.stop(end); };
  Band.prototype.piano = function (n, t, len, v, pan) {
    var self = this, f = hz(n), long = 1.1 + (90 - n) / 28; [[1, 1, 1], [2.001, 0.42, 0.62], [3.004, 0.16, 0.42], [4.01, 0.07, 0.25]].forEach(function (p) { var g = self.c.createGain(), r = long * p[2] + len * 0.4; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v * p[1], t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + r); self.osc('sine', f * p[0], t, t + r + 0.05, g); self.to(g, 0.9, pan); });
  };
  Band.prototype.strings = function (notes, t, len, v, dark) {
    var self = this, low = this.c.createBiquadFilter(), g = this.env(t, len * 0.35, v, len * 0.8, len * 0.5); low.type = 'lowpass'; low.frequency.value = dark || 1100; low.connect(g); this.to(g, 0.8);
    notes.forEach(function (n) { [-7, 6].forEach(function (d) { self.osc('sawtooth', hz(n), t, t + len * 1.35 + 0.05, low, d); }); });
  };
  Band.prototype.bass = function (n, t, len, v) { var low = this.c.createBiquadFilter(), g = this.env(t, 0.012, v, len * 0.7, 0.12); low.type = 'lowpass'; low.frequency.setValueAtTime(900, t); low.frequency.exponentialRampToValueAtTime(240, t + len); low.connect(g); this.to(g, 0.08); this.osc('sawtooth', hz(n), t, t + len + 0.2, low); this.osc('sine', hz(n), t, t + len + 0.2, g); };
  Band.prototype.brass = function (n, t, len, v, pan) {
    var low = this.c.createBiquadFilter(), g = this.env(t, 0.035, v, len * 0.86, 0.16), f = hz(n), self = this; low.type = 'lowpass'; low.Q.value = 0.8; low.frequency.setValueAtTime(f * 1.2, t); low.frequency.linearRampToValueAtTime(Math.min(6500, f * 6), t + 0.07); low.frequency.linearRampToValueAtTime(f * 3.4, t + len); low.connect(g); this.to(g, 0.7, pan);
    [-8, 0, 9].forEach(function (d) { self.osc('sawtooth', f, t, t + len + 0.2, low, d); });
  };
  Band.prototype.hiss = function (t, len, v, type, f0, f1, send, rise) {
    var s = this.c.createBufferSource(), b = this.c.createBiquadFilter(), g = this.c.createGain(); s.buffer = this.noise; s.loop = true; b.type = type; b.Q.value = 0.7; b.frequency.setValueAtTime(f0, t); b.frequency.exponentialRampToValueAtTime(f1, t + len);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + (rise || 0.004)); g.gain.exponentialRampToValueAtTime(0.0001, t + len); s.connect(b); b.connect(g); this.to(g, send || 0); s.start(t, Math.random() * 0.8); s.stop(t + len + 0.05);
  };
  Band.prototype.drum = function (t, v, f) { var o = this.c.createOscillator(), g = this.c.createGain(); o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * 0.36, t + 0.16); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.34); o.connect(g); this.to(g, 0.25); o.start(t); o.stop(t + 0.36); };

  /* ---------- one bar. e: 0 waiting, 1 racing, 2 two in a row, 3 a run of three or more ---------- */
  Band.prototype.bar = function (world, i, t, e) {
    var P = world === 'winter' ? PEAK : LAKE, s = P.step, L = s * P.steps, b = i % 16, ch = P.chords[b], up = ch.slice(1), self = this, k, tune = e > 0 && (i >= 2 || e > 1);
    if (world !== 'winter') {
      [0, 1, 2, 3, 2, 1].forEach(function (q, j) { var n = q ? ch[q] : ch[0] + 12; self.piano(n, t + j * s + (j % 3 ? 0.008 : 0), s * 2, j % 3 ? 0.055 : 0.085, -0.25); });
      this.strings(up, t, L, e > 1 ? 0.030 : 0.020, e > 2 ? 2100 : 1000);
      if (e > 0) { this.bass(ch[0], t, s * 2.6, 0.13); this.bass(ch[0] + (b % 4 === 3 ? 7 : 0), t + 3 * s, s * 2.4, 0.09); }
      if (tune) P.tune[b].forEach(function (n) { self.piano(n[2] + 12, t + n[0] * s, n[1] * s, 0.115, 0.2); if (e > 1) self.piano(n[2], t + n[0] * s, n[1] * s, 0.07, 0.1); if (e > 2) self.brass(n[2], t + n[0] * s, n[1] * s, 0.030, 0.15); });
      if (e > 1) { this.drum(t, 0.30, 92); this.drum(t + 3 * s, 0.16, 80); }
      if (e > 2) { for (k = 0; k < 6; k++) this.hiss(t + k * s, 0.07, k % 3 ? 0.018 : 0.034, 'highpass', 7000, 6000, 0.2); this.hiss(t + 3 * s, 0.24, 0.075, 'bandpass', 1900, 1100, 0.7); }
    } else {
      for (k = 0; k < 8; k++) if (e > 0 || k % 4 === 0) this.bass(ch[0] + (k % 2 ? 12 : 0), t + k * s, s * 0.8, e > 0 ? 0.11 : 0.07);
      [0, 1, 2, 3, 1, 2, 3, 2].forEach(function (q, j) { self.piano((q ? ch[q] : ch[1]) + 12, t + j * s, s, e > 1 ? 0.040 : 0.032, j % 2 ? 0.35 : -0.35); });
      this.strings(up, t, L, 0.022, e > 1 ? 1900 : 1100);
      if (tune) P.tune[b].forEach(function (n) { self.brass(n[2], t + n[0] * s, n[1] * s, 0.050, 0.12); if (e > 1) self.brass(up.filter(function (u) { return u < n[2] - 2; }).pop() || n[2] - 12, t + n[0] * s, n[1] * s, 0.028, -0.2); if (e > 2) self.brass(n[2] + 12, t + n[0] * s, n[1] * s, 0.016, 0); });
      if (e > 0) { this.drum(t, 0.38, 120); this.drum(t + 4 * s, 0.32, 120); if (e > 1) this.drum(t + 7 * s, 0.20, 120); [2, 6].forEach(function (q) { self.hiss(t + q * s, 0.22, e > 1 ? 0.13 : 0.08, 'bandpass', 2100, 1200, 0.8); }); }
      if (e > 1) for (k = 0; k < 8; k++) this.hiss(t + k * s, 0.05, k % 2 ? 0.030 : 0.018, 'highpass', 8000, 7000);
      if (e > 2 && b % 4 === 3) [4, 5, 6, 7].forEach(function (q) { self.drum(t + q * s, 0.26, 210 - q * 14); });
    }
    return L;
  };
  // small sounds for what you do: a stroke or a push, a surge, a slip
  Band.prototype.move = function (kind, world, t) {
    var snow = world === 'winter', self = this;
    if (kind === 1) this.hiss(t, 0.75, 0.10, 'bandpass', snow ? 3200 : 1300, snow ? 1500 : 420, 0.35, 0.09);
    if (kind === 2) { [0, 0.2, 0.4].forEach(function (d, i) { self.hiss(t + d, 0.6, 0.10 + i * 0.03, 'bandpass', snow ? 3400 : 1500, snow ? 1500 : 450, 0.4, 0.06); }); this.hiss(t + 0.3, 2.6, 0.12, 'highpass', 4200, 6500, 0.8, 0.35); (snow ? [70, 74, 77, 82] : [69, 74, 78, 81]).forEach(function (n, i) { self.piano(n, t + 0.08 * i, 0.6, 0.12, 0.3 - i * 0.2); }); }
    if (kind === 6) { this.hiss(t, 0.45, 0.10, 'bandpass', 900, 2600, 0.2, 0.25); return; }        // breathing in, then out
    if (kind === 7) { this.hiss(t, 0.80, 0.09, 'bandpass', 1900, 500, 0.2, 0.08); return; }
    if (kind > 3) { this.hiss(t, 0.20, 0.34, 'highpass', 1800, 700, 0.5, 0.002); this.drum(t, 0.42, 150); if (kind === 4) [88, 95].forEach(function (n) { self.piano(n, t + 0.16, 0.30, 0.13, 0.1); }); else this.hiss(t + 0.17, 0.22, 0.10, 'lowpass', 500, 160, 0.15, 0.01); }        // a shot; then the plate rings, or the bank takes it
    if (kind === -1) { this.drum(t, 0.34, 74); this.hiss(t, 0.4, 0.07, 'lowpass', 900, 200, 0.2, 0.02); }
  };

  // The start: three short tones and a long one, a second apart, the long one on Go. The same for every race. s: seconds until Go, by the race's own
  // clock, so all the phones in a room sound together. The music steps back while they sound.
  Band.prototype.count = function (s) {
    var self = this, go = this.c.currentTime + s, low = this.low.gain, a = Math.max(this.c.currentTime, go - 3.3); low.cancelScheduledValues(0); low.setValueAtTime(1, a); low.linearRampToValueAtTime(0.16, a + 0.25); low.setValueAtTime(0.16, go + 0.9); low.linearRampToValueAtTime(1, go + 1.8);
    [[-3, 880, 0.17], [-2, 880, 0.17], [-1, 880, 0.17], [0, 1320, 0.95]].forEach(function (b) { var t = go + b[0], g; if (t < self.c.currentTime + 0.01) return; g = self.env(t, 0.006, 0.34, b[2], 0.05); g.connect(self.out); [[1, 1], [2, 0.16], [3, 0.10]].forEach(function (p) { var o = self.c.createOscillator(), v = self.c.createGain(); v.gain.value = p[1]; o.frequency.value = b[1] * p[0]; o.connect(v); v.connect(g); o.start(t); o.stop(t + b[2] + 0.08); self.tones.push(o); }); });
  };
  Band.prototype.hush = function () { this.tones.forEach(function (o) { try { o.stop(); } catch (e) { /* already over */ } }); this.tones = []; this.low.gain.cancelScheduledValues(0); this.low.gain.setValueAtTime(1, this.c.currentTime); };

  /* ---------- when to play ---------- */
  var KIT = window.__od && window.__od.kit, band = null, on = !KIT || KIT.store.get('sound', true) !== false, playing = null, bar = 0, next = 0, seen = 0, quiet = 0, counted = 0, b = document.getElementById('sound');
  function now() {                      // what is on the screen: which world, how much band, and the last answer
    var g = window.__tg && window.__tg.beat && window.__tg.beat(); if (g) return g; var r = window.__od.race(); if (!r || document.getElementById('hud').hidden) return null; var h = r.hits || [], run = 0, i = h.length; while (i && h[i - 1]) { run++; i--; }
    return { world: r.mode === 'all' ? (r.qs[Math.max(0, r.i)].season === 'W' ? 'winter' : 'summer') : r.mode, e: Math.min(3, 1 + (run > 1 ? run - 1 : 0)), n: h.length, kind: h.length ? (h[h.length - 1] ? (run % 3 ? 1 : 2) : -1) : 0 };
  }
  // An iPhone on silent mutes a web page's own sounds unless the page says it is playing music. Newer ones take the word 'playback'; older ones
  // need a sound file playing, so a silent one loops. Only while the sound is on: muted, the phone's other music is left alone.
  var still = null;
  function voice(up) {
    try { if (navigator.audioSession) { navigator.audioSession.type = up ? 'playback' : 'auto'; return; } } catch (e) { /* older phones */ }
    if (!/iP(hone|ad|od)/.test(navigator.userAgent)) return;
    if (!up) { if (still) still.pause(); return; }
    if (!still) { var n = 4000, d = new DataView(new ArrayBuffer(44 + n)), w = function (at, t) { for (var i = 0; i < 4; i++) d.setUint8(at + i, t.charCodeAt(i)); }; w(0, 'RIFF'); d.setUint32(4, 36 + n, true); w(8, 'WAVE'); w(12, 'fmt '); d.setUint32(16, 16, true); d.setUint16(20, 1, true); d.setUint16(22, 1, true); d.setUint32(24, 8000, true); d.setUint32(28, 8000, true); d.setUint16(32, 1, true); d.setUint16(34, 8, true); w(36, 'data'); d.setUint32(40, n, true); for (var i = 0; i < n; i++) d.setUint8(44 + i, 128);
      still = new Audio(URL.createObjectURL(new Blob([d.buffer], { type: 'audio/wav' }))); still.loop = true; still.setAttribute('playsinline', ''); }
    if (still.paused) { var p = still.play(); if (p) p.catch(function () { /* the next tap tries again */ }); }
  }
  function wake() {
    if (!on || document.hidden) return; if (!band) { var C = window.AudioContext || window.webkitAudioContext; if (!C) return; voice(true); band = new Band(new C()); } else voice(true);
    if (band.c.state !== 'running') { var p = band.c.resume(); if (p) p.catch(function () { /* the next tap tries again */ }); }
  }
  function fade(v, s) { var g = band.out.gain, t = band.c.currentTime; g.cancelScheduledValues(t); g.setValueAtTime(Math.max(0.0001, g.value), t); g.linearRampToValueAtTime(v, t + s); }
  function tick() {
    var g = now(); b.hidden = !g; if (!g || !on || !band || band.c.state !== 'running') { if (playing && band && (!g || !on)) { fade(0, on ? 1.4 : 0.15); playing = null; quiet = band.c.currentTime + 1.6; } return; }
    var t = band.c.currentTime; if (playing !== g.world) { if (playing) { fade(0, 0.5); playing = null; quiet = t + 0.6; return; } if (t < quiet) return; playing = g.world; bar = 0; next = t + 0.12; seen = g.n; fade(0.8, 0.8); }
    if (g.start && counted !== g.start.id && g.start.s > 0.05 && g.start.s < 3.7) { counted = g.start.id; band.count(g.start.s); }
    if (!g.start && counted) { counted = 0; band.hush(); }
    if (g.n !== seen) { if (g.n > seen) band.move(g.kind, g.world, t + 0.02); seen = g.n; } if (next < t) next = t + 0.05; while (next < t + 0.55) next += band.bar(g.world, bar++, next, g.e);
  }
  function show() { b.setAttribute('aria-pressed', on); b.setAttribute('aria-label', on ? 'Turn the sound off' : 'Turn the sound on'); b.classList.toggle('off', !on); }
  window.__music = { Band: Band, now: now, play: function (k) { if (on && band && band.c.state === 'running') band.move(k, 'winter', band.c.currentTime + 0.01); }, state: function () { return { on: on, playing: playing, bar: bar, ctx: band ? band.c.state : null }; } };        // for testing
  if (!b || !KIT) return; show(); b.onclick = function () { on = !on; KIT.store.set('sound', on); show(); if (on) wake(); else if (band) { band.hush(); counted = 0; } tick(); if (!on) { voice(false); if (band) setTimeout(function () { if (!on) band.c.suspend(); }, 400); } };
  ['pointerup', 'touchend', 'click', 'keydown'].forEach(function (k) { document.addEventListener(k, wake, { passive: true }); }); document.addEventListener('visibilitychange', function () { if (!band) return; if (document.hidden) { band.hush(); counted = 0; band.c.suspend(); voice(false); } else wake(); });
  setInterval(tick, 120);
})();
