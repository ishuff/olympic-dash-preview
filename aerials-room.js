/* Olympics Dash, Aerials: several phones, one event. The scoreboard (Air.js) keeps the facts; this fetches and tells them, and keeps this phone on the scoreboard's
   time. It knows nothing of pictures or marks: AerialRules says what is on, and Aerials shows it.

   The time. Every answer says when the question reached the scoreboard (in) and when the answer left it (now). The question cannot have arrived before it was sent,
   nor the answer have left after it was received, so each one gives an earliest and a latest for the difference between the two clocks. All of them together
   leave a narrow gap, and the middle of it is taken. A held answer is as good as a quick one. Once the show is on, a better figure is eased in, never jumped to.

   The calls. While somebody is jumping a phone asks one question that is held until the landing is known, then one that is held until a replay can no longer be asked for. */
(function (root) {
  'use strict';
  var R = root.AerialRules, BEAT = 15000, HOLD = 12000, HEDGE = 1500, SOON = 600;
  // o: { url, group, me, id, startAt, people, fetch, clock, hidden, ready, out }
  function Wire(o) {
    this.o = o; this.lo = -Infinity; this.hi = Infinity; this.off = null; this.last = 0; this.calls = []; this.holding = false; this.told = {}; this.mine = {}; this.first = 0; this.ended = false; this.off_ = false; this.beat = 0; this.failed = 0;
    this.ev = R.begin({ id: o.id, seed: o.id + '|' + o.startAt, startAt: o.startAt, people: o.people, rounds: R.ROUNDS, lead: 0, me: o.me }); this.ev.wait = null;
    var self = this; this.timer = setInterval(function () { self.step(); }, 200); this.bye = function () { self.leaving(); }; if (root.document) { root.document.addEventListener('visibilitychange', this.bye); root.addEventListener('pagehide', this.bye); } this.step();
  }
  var W = Wire.prototype;
  W.clock = function () { return this.o.clock ? this.o.clock() : Date.now(); };
  W.aim = function () { return this.lo > -Infinity && this.hi < Infinity ? (this.lo + this.hi) / 2 : 0; };
  W.now = function () { var c = this.clock(), a = this.aim(), d; if (this.off === null || !this.ev.go[0] || Math.abs(a - this.off) > 1500) this.off = a; else { d = Math.max(0, c - this.last) * 0.04; this.off += Math.max(-d, Math.min(d, a - this.off)); } this.last = c; return c + this.off; };
  W.close = function () { this.off_ = true; clearInterval(this.timer); if (root.document) { root.document.removeEventListener('visibilitychange', this.bye); root.removeEventListener('pagehide', this.bye); } };
  // the phone is being put away in the middle of the questions: what they have right so far goes at once, in case it does not come back in time
  W.leaving = function () {
    if (this.off_ || root.document.visibilityState !== 'hidden' || !this.first) return; var w = R.where(this.ev, this.now(), null), m = w && w.phase === 'sprint' && this.mine[w.r]; if (!m || this.sent === w.r + '|' + m[0]) return; this.sent = w.r + '|' + m[0];
    var b = { room: 'air', id: this.o.me, race: this.o.id, r: w.r, right: m[0], all: m[1] }; if (this.o.group) b.g = this.o.group; try { (this.o.fetch || root.fetch.bind(root))(this.o.url, { method: 'POST', keepalive: true, headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(b) }).catch(function () { /* the last regular report stands */ }); } catch (e) { /* as above */ }
  };

  W.post = function (body, wait) {
    var self = this, o = this.o, ctl = root.AbortController ? new AbortController() : null, t1 = this.clock(), t = setTimeout(function () { if (ctl) ctl.abort(); }, (wait || 0) + 9000); body = Object.assign({ room: 'air', id: o.me, race: o.id }, body); if (o.group) body.g = o.group;
    this.beat = t1; this.calls.push(body.w ? 'hold ' + body.w[0] : body.tap !== undefined ? 'tap' : body.ask ? 'ask' : body.sum ? 'end' : body.right !== undefined ? 'so far' : 'look'); var opt = { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body) }; if (ctl) opt.signal = ctl.signal;
    return (o.fetch || root.fetch.bind(root))(o.url, opt).then(function (r) { if (!r.ok) throw new Error('reply'); return r.json(); }).then(function (d) {
      clearTimeout(t); if (!d.ok || !d.now) throw new Error(d.error || 'reply'); var t2 = self.clock(), lo = d.now - t2, hi = d.in - t1; self.lo = Math.max(self.lo, lo); self.hi = Math.min(self.hi, hi); if (self.lo > self.hi) { self.lo = lo; self.hi = hi; }        // one of the clocks was moved: begin again from this one
      self.failed = 0; if (!self.off_) self.take(d); return d;
    }).catch(function (e) { clearTimeout(t); self.failed++; throw e; });
  };
  W.take = function (d) {
    var ev = this.ev; if (d.out) { this.close(); if (this.o.out) this.o.out(d); return; } ev.lead = d.lead; ev.wait = d.wait;
    d.go.forEach(function (g, k) { ev.go[k] = g[0]; ev.right[k] = g[1]; Object.keys(d.tap[k]).forEach(function (id) { ev.tap[k][id] = d.tap[k][id][0]; ev.at[k][id] = d.tap[k][id][1]; }); Object.keys(d.ask[k]).forEach(function (id) { ev.again[k][id] = d.ask[k][id]; }); });
    if (!this.first++ && this.o.ready) this.o.ready(this);
  };
  // something that must arrive: said again if no answer comes soon, without waiting for the first to fail
  W.tell = function (body) { var self = this, done = false, n = 0; (function go() { if (done || self.off_ || n >= 6) return; n++; self.post(body).then(function () { done = true; }, function () { /* the next copy is on its way */ }); setTimeout(go, n === 1 && body.tap !== undefined ? SOON : HEDGE * (n < 3 ? 1 : 2)); })(); };        // a landing has the lead to arrive in, so its second copy goes at once
  W.hold = function (body, till) { var self = this, t = this.now(); this.holding = true; this.post(Object.assign(body, { till: Math.round(till) }), Math.max(0, till - t)).then(function () { self.holding = false; self.step(); }, function () { setTimeout(function () { self.holding = false; }, 600); }); };

  // what this phone's person did
  W.send = function (kind, r, v) { if (kind === 'sofar') this.mine[r] = [v, 0]; if (kind === 'right') { this.mine[r] = [v, 1]; this.step(); } if (kind === 'tap') this.tell({ r: r, tap: v }); if (kind === 'again') this.tell({ r: r, ask: v }); };

  W.step = function () {
    if (this.off_) return; if (this.o.hidden && this.o.hidden()) { this.slept = true; return; } if (this.slept) { this.slept = false; this.post({ r: 0 }).catch(function () { /* the next call will tell */ }); } var self = this, ev = this.ev, me = this.o.me, c = this.clock();
    if (this.first < 3 && this.calls.length < 3) { if (!this.calls.length || this.first >= this.calls.length || c - this.beat > 2500) this.post({ r: 0 }).catch(function () { /* again soon */ }); return; } if (!this.first) { if (c - this.beat > 2500) this.post({ r: 0 }).catch(function () { }); return; }
    var t = this.now(), w = R.where(ev, t, null), r, k; if (!w || this.holding) return; r = w.r;
    if (w.phase === 'sprint') {
      var m = this.mine[r] || [0, 0], cap = Math.round(w.t0 + R.SECS * 1000); if (m[1] || w.t > R.SECS + 0.4) { this.hold({ r: r, right: m[0], all: 1, w: ['go'], cap: cap }, t + HOLD); return; }
      if (c - this.beat > BEAT) this.post({ r: r, right: m[0] }).catch(function () { self.beat -= BEAT - 2000; }); return;
    }
    if (w.phase === 'medals') { if (!this.ended && !this.busy) { this.busy = true; this.post({ r: r, sum: R.table(ev, r, R.ids(ev)).map(function (x) { return [x.p.id, x.total]; }) }).then(function () { self.ended = true; self.close(); }, function () { setTimeout(function () { self.busy = false; }, 1500); }); } return; }
    if (w.phase !== 'gather' && w.phase !== 'jump') return;
    for (k = 0; k < w.show.slots.length; k++) {
      var q = w.show.slots[k], id = q.p.id, T = ev.go[r] + q.from * 1000, snow = T + q.jump.touch * 1000, end = T + q.askBy * 1000;
      if (id !== me && ev.at[r][id] === undefined && t > snow - ev.lead * 1000 - 1200 && t < snow + R.HEAR * 1000 - 200) { this.hold({ r: r, w: ['tap', id] }, snow + R.HEAR * 1000); return; }
      if (ev.lead && ev.again[r][id] === undefined && t > snow - 600 && t < end - 300) { this.hold({ r: r, w: ['ask', id] }, end); return; }
    }
  };
  root.AerialRoom = Wire;
})(typeof window !== 'undefined' ? window : globalThis);
if (typeof module !== 'undefined') module.exports = globalThis.AerialRoom;
