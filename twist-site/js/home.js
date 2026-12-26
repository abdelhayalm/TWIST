(function () {
'use strict';
var UI = TwistUI, D = Math.PI / 180, $ = function (i) { return document.getElementById(i); }, calm = UI.calm;
UI.header('Journey');
var W = TwistWorld($('gl'), { city: true }), eq1 = UI.equation($('eq1'), 'compact'), eq2 = UI.equation($('eq2'), 'full'), bal = UI.balance($('bal')), rib = UI.ribbons(),
    stage = $('stage'), journey = $('journey'), beats = [].slice.call(document.querySelectorAll('.beat')), RIDE = [20, 100], seat = TwistRide(W), showCut = TwistCut(W), upper = $('eq1').querySelector('[data-k="X+"]');
var user = { phi: 45, k: 4 };

/* one row per stop; the camera and the shape travel between them */
var K = [
  { ride: 1, az: -.55, pol: .55, dist: 60, ty: 0, phi: 0, k: 1, h: 1, dial: 0, trk: 1, city: 1, ox: .19 },
  { ride: 0, az: 0, pol: 0, dist: 34, ty: 0, phi: 0, k: 1, h: 0, dial: 0, trk: 0, city: 0, ox: .14 },
  { ride: 0, az: -.62, pol: 1.17, dist: 34, ty: -.4, phi: 0, k: 1, h: 1, dial: 0, trk: 0, city: 0, ox: .14 },
  { ride: 0, az: -.42, pol: .92, dist: 41, ty: -1.4, phi: 45, k: 1, h: 1, dial: 1, trk: 0, city: 0, ox: .14 },
  { ride: 0, az: -.95, pol: .98, dist: 47, ty: -1.2, phi: 45, k: 6, h: 1, dial: 1, trk: 0, city: 0, ox: .14 },
  { ride: 0, az: .8, pol: 1.02, dist: 53, ty: -1.2, phi: 45, k: 6, h: 1, dial: 1, trk: 0, city: 0, ox: .165, cut: -.35 },
  { ride: 0, az: .7, pol: 1, dist: 53, ty: -1.2, phi: 45, k: 6, h: 1, dial: 1, trk: 0, city: 0, ox: .165 },
  { ride: 0, az: .6, pol: .98, dist: 55, ty: -1.2, phi: 45, k: -4, h: 1, dial: 1, trk: 0, city: 0, ox: .165 },
  { ride: 0, az: -.62, pol: 1.02, dist: 60, ty: -.6, phi: 45, k: 4, h: 1, dial: 0, trk: 1, city: 0, ox: .14 }];
K.forEach(function (o) { if (o.cut === undefined) o.cut = 1; o.wide = Math.abs(o.k - 1) > 4 ? 1 : 0; }); /* cut: 1 is the whole surface, -1 is nothing left */
/* k above 1 is longer along y; below 1 the same view lies along x, so 6 and -4 are the same size */
function box(k) { return k >= 1 ? Twist.view(k) : Twist.view(2 - k).reverse(); }
var LAST = K.length - 1, SPAN = 1.16; /* screens of scrolling per stop */
journey.style.height = (LAST * SPAN + 1.35) * 100 + 'svh';

/* the ride: gravity decides the speed */
var ridePhi = 200 * D, speed = 5, paused = calm, board = calm ? 1 : 0, half = 0; /* board: 0 above the whole track, 1 in the seat */
W.setTrack(RIDE[0], RIDE[1], 9.8);
function rideStep(dt) {
  var v = Math.sqrt(9 + 2 * 7.5 * Math.max(0, 3.4 - W.railY(ridePhi))); speed += (v - speed) * Math.min(1, dt * 5);
  var F = W.frame(ridePhi), slope = Math.max(.25, Math.hypot(F.t.x, F.t.z)); ridePhi = (ridePhi + speed * slope / W.trackR() * dt) % (2 * Math.PI);
}
var pb = $('pause'); function setPause(p) { paused = p; pb.textContent = p ? 'Start the ride' : 'Pause the ride'; }
pb.onclick = function () { setPause(!paused); }; setPause(paused);
$('go').onclick = function () { scrollTo({ top: SPAN * innerHeight + 2, behavior: calm ? 'auto' : 'smooth' }); };

/* the two pairs of sliders share one state */
var sl = [];
[['turn1', 'str1'], ['turn2', 'str2']].forEach(function (p) {
  sl.push([UI.slider($(p[0]), { label: 'Turn', glyph: 'turn', min: 0, max: 360, step: 1, fmt: function (v) { return Math.round(v) + '°'; }, on: function (v) { user.phi = v; sync(); } }),
           UI.slider($(p[1]), { label: 'Stretch', glyph: 'view', min: 1, max: 6, step: .1, fmt: function (v) { return (Math.round(v * 10) / 10) + '×'; }, on: function (v) { user.k = v; sync(); } })]);
});
function sync() { sl.forEach(function (s) { s[0].set(user.phi); s[1].set(user.k); }); K[LAST].phi = user.phi; K[LAST].k = user.k; live(); }
/* everything under the stage reads the sliders directly */
function live() {
  var v = Twist.view(user.k), r = Twist.volume(user.phi * D, Twist.rect(v[0], v[1]));
  eq2({ phi: user.phi * D, X: v[0], Y: v[1], total: r.total }); bal(r);
  $('jar').style.transform = 'scaleY(' + (.92 * Math.abs(r.total) / Twist.PI2).toFixed(4) + ')';
  var pts = [], d = ''; for (var a = 0; a <= 360; a += 6) pts.push([a / 1.8, 60 - Twist.volume(a * D, Twist.rect(v[0], v[1])).total * 5.4]);
  pts.forEach(function (p, i) { d += (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1); });
  $('mini').innerHTML = '<path d="M0 60H200" stroke="#111214" stroke-width="2"/><path d="' + d + '" fill="none" stroke="#111214" stroke-width="5" stroke-linejoin="round"/><circle cx="' + user.phi / 1.8 + '" cy="' + (60 - r.total * 5.4) + '" r="9" fill="#f9c80e" stroke="#111214" stroke-width="4"/>';
}
sync();

var cur = null, pos = 0, beat = -1, shown = '';
function ease(t) { return t * t * (3 - 2 * t); }
function key(t) {
  t = Math.max(0, Math.min(LAST, t)); var i = Math.min(LAST - 1, Math.floor(t)), f = t - i, e = ease(Math.max(0, Math.min(1, (f - .14) / .72))), o = {};
  for (var q in K[0]) o[q] = K[i][q] + (K[i + 1][q] - K[i][q]) * e; return o;
}
function target() { return Math.max(0, (scrollY - journey.offsetTop) / innerHeight / SPAN); }
pos = target();
if (devicePixelRatio > 1.3) W.q = .84; /* a little softer while it moves, so the ride never stutters; the world sharpens it by itself when it stops */
W.run(function (dt, force) {
  var to = target(), d = to - pos, moving = Math.abs(d) > 2e-4; pos += d * (calm ? 1 : 1 - Math.exp(-dt * 6)); if (!moving) pos = to;
  var g = key(pos), first = !cur; if (first) cur = g;
  var f = calm || first ? 1 : 1 - Math.exp(-dt * 12);
  for (var q in g) { var e = g[q] - cur[q]; if (Math.abs(e) > 3e-4) { moving = true; cur[q] += e * (q === 'phi' || q === 'k' ? f : 1); } else cur[q] = g[q]; }
  var b = pos < .5 ? 0 : Math.max(1, Math.min(LAST, Math.floor(pos + .72))); /* the words change as soon as the shape starts to */
  if (b !== beat) { beat = b; stage.dataset.beat = b; beats.forEach(function (x) { x.classList.toggle('on', +x.dataset.b === b); }); $('intro').inert = b !== 0; W.look.taz = Math.round(W.look.az / 6.2832) * 6.2832; W.look.tpol = 0; }
  if (W.lookStep(dt)) moving = true;
  if (cur.ride > .02 && !paused) { rideStep(dt * (board < 1 ? .03 + .97 * ease(Math.max(0, board * 2 - 1)) : 1)); /* the train waits for you */ moving = true; W.look.taz *= Math.exp(-dt * .5); W.look.tpol *= Math.exp(-dt * .5); }
  if (board < 1) { board = Math.min(1, board + dt / 4.2); moving = true; }
  if (!moving && !force) return false;

  var riding = pos < .5, v = box(cur.k), phi = riding ? ridePhi : cur.phi * D, X = riding ? RIDE[0] : v[0], Y = riding ? RIDE[1] : v[1], R = W.trackR();
  if (pos > LAST - 1) { R = Math.max(8.9, Math.max(v[0], v[1]) + 1.7); W.setTrack(v[0], v[1], R); } else if (pos < 1.4) { R = 9.8; W.setTrack(RIDE[0], RIDE[1], R); }
  var small = W.w <= 820, end = Math.max(0, pos - LAST + 1), fit = small ? Math.max(1.02, .8 / (W.w / W.h)) : Math.max(1, 1.5 / (W.w / W.h));
  var dist = cur.dist * fit * (small ? (1 + .2 * end) * (1 + .5 * cur.wide) : 1) * (1 + end * (R / 13 - 1) * .8) * W.look.zoom;
  /* while you ride, the surface in the middle turns with you: the same angle as the rail under the train. Half a turn looks the same, so it can unwind to zero */
  var on = ease(cur.ride); if (cur.ride > .99) half = Math.round(ridePhi / Math.PI) * Math.PI; var swing = ridePhi - half; swing -= Math.round(swing / 2 / Math.PI) * 2 * Math.PI;
  var view = { phi: cur.phi * D + swing * on, X: v[0] + (2.9 - v[0]) * on, Y: v[1] + (5.3 - v[1]) * on, h: cur.h, az: cur.az + (cur.ride < .5 ? W.look.az : 0), pol: Math.max(0, Math.min(1.5, cur.pol + W.look.pol)), dist: dist, ty: cur.ty,
    dial: cur.dial, trk: cur.trk, city: cur.city, ride: on * ease(ease(board)), ridePhi: ridePhi, speed: speed, train: pos < 1.4, ox: small ? 0 : cur.ox, oy: small ? (riding ? -.2 : .1 - .13 * end) : -.07 * cur.ride,
    ball: pos > LAST - .5 ? 'rail' : cur.dial > .5 ? 'dial' : 0 }; W.place(view); seat(view);
  var at = cur.cut > .999 || riding ? null : cur.cut * X; showCut(at, phi, at === null ? null : [0, Y], false);

  var r = Twist.volume(phi, at === null ? Twist.rect(X, Y) : [[-X, -Y], [at, -Y], [at, Y], [-X, Y]]); eq1({ phi: phi, X: X, Y: Y, total: r.total }); upper.textContent = at === null ? UI.len(X) : UI.num(at); $('ans').textContent = UI.num(r.total);
  var lab = riding ? 'Volume at ' + Math.round(phi / D) % 360 + '°' : at !== null ? 'Volume up to the cut' : 'Volume inside this view'; if (lab !== shown) { shown = lab; $('ansL').textContent = lab; }
  var up = riding ? 1 : cur.h; $('sA').textContent = UI.num(r.above * up); $('sB').textContent = UI.num(r.below * up); rib(phi);
  return true;
});
})();
