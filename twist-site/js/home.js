(function () {
'use strict';
var UI = TwistUI, D = Math.PI / 180, $ = function (i) { return document.getElementById(i); }, calm = UI.calm;
UI.header('Journey');
var W = TwistWorld($('gl'), { city: true }), eq1 = UI.equation($('eq1'), 'compact'), eq2 = UI.equation($('eq2'), 'full'), rib = UI.ribbons(),
    stage = $('stage'), journey = $('journey'), beats = [].slice.call(document.querySelectorAll('.beat')), seat, showCut = TwistCut(W), upper = $('eq1').querySelector('[data-k="X+"]');
var gate = window.TwistOpen || {}, user = { phi: 45 };

/* one row per stop; the camera and the shape travel between them. s is how much of the endless surface the picture shows, from the middle to a side */
var K = [
  { ride: 1, az: -.55, pol: .55, dist: 60, ty: 0, phi: 0, s: 5.6, h: 1, dial: 0, trk: 1, city: 1, ox: .19 },
  { ride: 0, az: 0, pol: 0, dist: 34, ty: 0, phi: 0, s: 5.6, h: 0, dial: 0, trk: 0, city: 0, ox: .14 },
  { ride: 0, az: -.62, pol: 1.17, dist: 34, ty: -.4, phi: 0, s: 5.6, h: 1, dial: 0, trk: 0, city: 0, ox: .14 },
  { ride: 0, az: -.42, pol: .92, dist: 41, ty: -1.4, phi: 45, s: 5.6, h: 1, dial: 1, trk: 0, city: 0, ox: .14 },
  { ride: 0, az: -.7, pol: 1.02, dist: 74, ty: -1.2, phi: 45, s: 15, h: 1, dial: 0, trk: 0, city: 0, ox: .14 },
  { ride: 0, az: .8, pol: 1.02, dist: 58, ty: -1.2, phi: 45, s: 10, h: 1, dial: 0, trk: 0, city: 0, ox: .165, cut: -.12 },
  { ride: 0, az: .7, pol: 1, dist: 58, ty: -1.2, phi: 45, s: 10, h: 1, dial: 0, trk: 0, city: 0, ox: .165 },
  { ride: 0, az: -.3, pol: .95, dist: 42, ty: -1.2, phi: 135, s: 5.6, h: 1, dial: 1, trk: 0, city: 0, ox: .165 },
  { ride: 0, az: -.62, pol: 1.02, dist: 60, ty: -.6, phi: 45, s: 5.6, h: 1, dial: 0, trk: 1, city: 0, ox: .14 }];
K.forEach(function (o) { if (o.cut === undefined) o.cut = 1; o.wide = o.s > 9 ? 1 : 0; }); /* cut: 1 is the whole surface, -1 is nothing left */
var LAST = K.length - 1, SPAN = 1.16; /* screens of scrolling per stop */
journey.style.height = (LAST * SPAN + 1.35) * 100 + 'svh';

/* the ride: gravity decides the speed */
var ridePhi = 200 * D, speed = 5, paused = calm, board = calm ? 1 : 0, half = 0; /* board: 0 above the whole track, 1 in the seat */
W.setTrack(9.8); seat = TwistRide(W);
function rideStep(dt) { ridePhi = (ridePhi + seat.rate(ridePhi) * dt) % (2 * Math.PI); speed = seat.speed(ridePhi); }
var pb = $('pause'); function setPause(p) { paused = p; pb.textContent = p ? 'Start the ride' : 'Pause the ride'; }
pb.onclick = function () { setPause(!paused); }; setPause(paused);
$('go').onclick = function () { scrollTo({ top: SPAN * innerHeight + 2, behavior: calm ? 'auto' : 'smooth' }); };

/* the two sliders share one state */
var sl = [];
['turn1', 'turn2'].forEach(function (p) {
  sl.push(UI.slider($(p), { label: 'Turn', glyph: 'turn', min: 0, max: 360, step: 1, fmt: function (v) { return Math.round(v) + '°'; }, on: function (v) { user.phi = v; sync(); } }));
});
function sync() { sl.forEach(function (s) { s.set(user.phi); }); K[LAST].phi = user.phi; live(); }
/* what is left over at every angle: one wave, red above zero and blue below */
var wave = 'M0 0'; for (var wa = 3; wa <= 360; wa += 3) wave += 'L' + wa + ' ' + (-Twist.whole(wa * D)).toFixed(3);
$('wave').innerHTML = '<defs><clipPath id="wu"><rect y="-11" width="360" height="11"/></clipPath><clipPath id="wd"><rect width="360" height="11"/></clipPath></defs><path d="' + wave + 'Z" fill="#d6210f" clip-path="url(#wu)"/><path d="' + wave + 'Z" fill="#1a4a9f" clip-path="url(#wd)"/><path d="M0 0H360" class="ln"/><path d="' + wave + '" class="ln"/>';
$('mini').innerHTML = '<path d="M0 60H200" stroke="#111214" stroke-width="2"/><path d="' + wave + '" transform="translate(0 60) scale(.5556 5.4)" fill="none" stroke="#111214" stroke-width="5" stroke-linejoin="round" vector-effect="non-scaling-stroke"/><circle r="9" fill="#f9c80e" stroke="#111214" stroke-width="4"/>';
/* everything under the stage reads the slider directly */
function live() {
  var v = Twist.whole(user.phi * D), dot = $('mini').lastChild;
  eq2({ phi: user.phi * D, X: Infinity, Y: Infinity, total: v });
  $('dot').style.left = user.phi / 3.6 + '%'; $('dot').style.top = 50 - v / 22 * 100 + '%'; dot.setAttribute('cx', user.phi / 1.8); dot.setAttribute('cy', 60 - v * 5.4);
  $('jar').style.transform = 'scaleY(' + (.92 * Math.abs(v) / Twist.PI2).toFixed(4) + ')';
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
  for (var q in g) { var e = g[q] - cur[q]; if (Math.abs(e) > 3e-4) { moving = true; cur[q] += e * (q === 'phi' || q === 's' ? f : 1); } else cur[q] = g[q]; }
  var b = pos < .5 ? 0 : Math.max(1, Math.min(LAST, Math.floor(pos + .72))); /* the words change as soon as the shape starts to */
  if (b !== beat) { beat = b; stage.dataset.beat = b; beats.forEach(function (x) { x.classList.toggle('on', +x.dataset.b === b); }); $('intro').inert = b !== 0; W.look.taz = Math.round(W.look.az / 6.2832) * 6.2832; W.look.tpol = 0; }
  if (W.lookStep(dt)) moving = true;
  if (cur.ride > .02 && !paused && !gate.shut) { rideStep(dt * (board < 1 ? .03 + .97 * ease(Math.max(0, board * 2 - 1)) : 1)); /* the train waits for you */ moving = true; W.look.taz *= Math.exp(-dt * .5); W.look.tpol *= Math.exp(-dt * .5); }
  if (board < 1 && !gate.shut) { board = Math.min(1, board + dt / 4.2); moving = true; }
  if (!moving && !force) return false;

  var riding = pos < .5, X = cur.s, phi = riding ? ridePhi : cur.phi * D, R = W.trackR();
  if (pos > LAST - 1) W.setTrack(R = 8.9); else if (pos < 1.4) W.setTrack(R = 9.8);
  var small = W.w <= 820, end = Math.max(0, pos - LAST + 1), fit = small ? Math.max(1.02, .8 / (W.w / W.h)) : Math.max(1, 1.5 / (W.w / W.h));
  var dist = cur.dist * fit * (small ? (1 + .2 * end) * (1 + .5 * cur.wide) : 1) * (1 + end * (R / 13 - 1) * .8) * W.look.zoom;
  /* while you ride, the surface in the middle turns with you: the same angle as the rail under the train. Half a turn looks the same, so it can unwind to zero */
  var on = ease(cur.ride); if (cur.ride > .99) half = Math.round(ridePhi / Math.PI) * Math.PI; var swing = ridePhi - half; swing -= Math.round(swing / 2 / Math.PI) * 2 * Math.PI;
  var view = { phi: cur.phi * D + swing * on, X: X + (2.9 - X) * on, Y: X + (5.3 - X) * on, h: cur.h, az: cur.az + (cur.ride < .5 ? W.look.az : 0), pol: Math.max(0, Math.min(1.5, cur.pol + W.look.pol)), dist: dist, ty: cur.ty,
    dial: cur.dial, trk: cur.trk, city: cur.city, ride: on * ease(ease(board)), ridePhi: ridePhi, speed: speed, train: pos < 1.4, ox: small ? 0 : cur.ox, oy: small ? (riding ? -.2 : .1 - .13 * end) : -.07 * cur.ride,
    ball: pos > LAST - .5 ? 'rail' : cur.dial > .5 ? 'dial' : 0 }; W.place(view); seat(view);
  var at = cur.cut > .999 || riding ? null : cur.cut * X; showCut(at, phi, at === null ? null : [0, X], false);
  /* the picture ends, the sum does not: as the cut nears the last slice you can see, the number it has reached runs on to infinity */
  var reach = at === null ? Infinity : at / Math.max(1e-6, 1 - Math.pow(cur.cut, 12));

  var v = at === null ? Twist.whole(phi) : Twist.part(phi, reach); eq1({ phi: phi, X: Infinity, Y: Infinity, total: v }); upper.textContent = at === null || reach > 1e4 ? '∞' : UI.num(reach); $('ans').textContent = UI.num(v);
  var lab = riding ? 'Volume at ' + Math.round(phi / D) % 360 + '°' : at !== null ? 'Added up so far' : 'Left over'; if (lab !== shown) { shown = lab; $('ansL').textContent = lab; }
  rib(phi);
  return true;
});
})();
