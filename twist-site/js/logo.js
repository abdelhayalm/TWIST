/* The TWIST logo. TwistLogo.svg() gives the drawing, TwistLogo.draw(svg, t) sets it to second t; at TwistLogo.end (2.9) everything has come to rest. TwistLogo.turn(svg, a) turns the hourglass alone by the angle a. The times inside are divided by SPEED.
   The I is a ribbon, red on one face and blue on the other. Given half a turn, it is an hourglass.
   The other letters are pulled out of its waist on a ribbon of their own, which turns with it and opens out flat. */
(function () {
'use strict';
var SPEED = 1.35, K = '#111214', R = '#d6210f', B = '#1a4a9f', H = 72, GAP = 1.2, D = 13, S = 14, G = 4, uid = 0;
var X = { t: 0, w: 58, i: 142, s: 179, u: 243.5, end: 297.5 }, mid = X.i + 15;
var one = function (x) { return Math.max(0, Math.min(1, x)); }, f = function (v) { return v.toFixed(2); };
var ramp = function (t, a, b) { var x = one((t - a) / (b - a)); return x * x * x * (x * (x * 6 - 15) + 10); };
var out = function (t, a, b) { return 1 - Math.pow(1 - one((t - a) / (b - a)), 4); };
function poly(p) { return 'M' + p.map(function (q) { return f(q[0]) + ' ' + f(q[1]); }).join('L') + 'Z'; }
var smooth = function (x) { x = one(x); return x * x * (3 - 2 * x); };
function box(x, a, b, c, d) { return [[x + a, b], [x + c, b], [x + c, d], [x + a, d]]; }

/* the S: a pen 15 thick along one curve, cut down the middle */
function curve() {
  var P = [43, 22, 41, 11, 32, 7.5, 22, 7.5, 11, 7.5, 2.5, 12, 2.5, 20.5, 2.5, 40, 43.5, 30, 43.5, 50.5, 43.5, 60, 34, 64.5, 22.5, 64.5, 10, 64.5, 1.5, 60, 0, 48], c = [], i, j, n = 60, L = [], Q = [];
  for (i = 0; i < 30; i += 6) for (j = i ? 1 : 0; j <= n; j++) { var t = j / n, s = 1 - t, a = s * s * s, b = 3 * s * s * t, d = 3 * s * t * t, e = t * t * t; c.push([a * P[i] + b * P[i + 2] + d * P[i + 4] + e * P[i + 6], a * P[i + 1] + b * P[i + 3] + d * P[i + 5] + e * P[i + 7]]); }
  c.forEach(function (q, i) { var a = c[Math.max(0, i - 1)], b = c[Math.min(c.length - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) / 7.5; L.push([X.s + 7.5 + q[0] - dy / l, q[1] + dx / l]); Q.push([X.s + 7.5 + q[0] + dy / l, q[1] - dx / l]); });
  function cut(from, to, left) {
    var x = X.s + 29.5 + (left ? .5 : -.5), inside = function (q) { return left ? q[0] <= x : q[0] >= x; };
    function side(a) { var o = []; for (var i = from; i <= to; i++) { var q = a[i], p = a[i - 1]; if (i > from && inside(q) !== inside(p)) o.push([x, p[1] + (q[1] - p[1]) * (x - p[0]) / (q[0] - p[0])]); if (inside(q)) o.push(q); } return o; }
    return side(L).concat(side(Q).reverse());
  }
  return [cut(0, 80, false), cut(40, 170, true), cut(130, 260, false), cut(220, 300, true)];
}
/* one slanted bar of the W, from its place on the top line to its place on the bottom line */
function bar(top, low) { var w = X.w; return [[w + top, 0], [w + top + S, 0], [w + low + S, H], [w + low, H]]; }
var C = curve();
/* the pieces of the black letters overlap a little, so each letter is one solid shape; every outline gets a point at least every 1.5 so that it can bend */
var P = [
  box(X.t, 0, 0, 35, 15), box(X.t, 34, 0, 54, 15), box(X.t, 19.5, 14, 34.5, 72),
  bar(0, D), bar(2 * D + G, D + G), bar(2 * D + 2 * G, 3 * D + 2 * G), bar(4 * D + 3 * G, 3 * D + 3 * G),
  C[0], C[1], C[2], C[3],
  box(X.u, 0, 0, 20, 15), box(X.u, 19, 0, 54, 15), box(X.u, 19.5, 14, 34.5, 72)
].map(function (p) { var o = []; p.forEach(function (q, i) { var e = p[(i + 1) % p.length], n = Math.max(1, Math.ceil(Math.hypot(e[0] - q[0], e[1] - q[1]) / 1.5)); for (var j = 0; j < n; j++) o.push([q[0] + (e[0] - q[0]) * j / n, q[1] + (e[1] - q[1]) * j / n]); }); return o; });

function svg() {
  return '<svg class="logo" viewBox="0 0 ' + X.end + ' 72" role="img" aria-label="TWIST">' + P.map(function (p) { return '<path class="lp" fill="' + K + '" d="' + poly(p) + '"/>'; }).join('') + '<path class="lr" fill="' + R + '"/><path class="lb" fill="' + B + '"/></svg>';
}

/* the ribbon at second t */
function ribbon(t, more) {
  var grow = ramp(t, 0, .85), amp = 15 * out(t, .02, .9), x = one((t - .15) / 2.15), fade = Math.pow(1 - x, 1.6);
  var top = -34 * (1 - ramp(t, .1, 1.5)), bot = top + (H + 34 * Math.sin(Math.PI * ramp(t, .1, 1.7)) * .6 - top) * grow; if (t > 1.7) bot = H; /* it is written from the top down, runs past the line, and comes back */
  /* two full twists while the letters come out; then the waist dips, lifts and stays in the middle */
  var turns = 1 + 1.6 * (1 - ramp(t, .2, 1.3)), swing = -4 * Math.PI * ramp(t, .2, 3) - .8 * Math.sin(2 * Math.PI * (t - 2.5) / 1) * ramp(t, 2.3, 2.8) * (1 - ramp(t, 2.7, 3.9)), sway = 9 * fade * Math.sin(Math.PI * one(t / .5) / 2);
  return { top: top, bot: bot, amp: amp, turns: turns, swing: swing + more, sway: sway, wave: t * 3.4 };
}
function drawI(q, t, more) {
  var r = ribbon(t, more || 0), len = r.bot - r.top, n = 720, pts = [], d = { r: '', b: '' }, i;
  if (len < 1 || r.amp < .3) { q('.lr').setAttribute('d', ''); q('.lb').setAttribute('d', ''); return; }
  for (i = 0; i <= n; i++) { var u = i / n, c = Math.cos(Math.PI * (u - .5) * r.turns + Math.PI / 2 + r.swing); pts.push({ y: r.top + len * u, x: mid + r.sway * Math.sin(u * 4.2 + r.wave), c: c, w: r.amp * (.12 + .88 * Math.pow(Math.abs(c), .9)) }); }
  /* each face runs from one crossing to the next and stops half a gap short of it */
  function at(a, b, k) { return { y: a.y + (b.y - a.y) * k, x: a.x + (b.x - a.x) * k, w: a.w + (b.w - a.w) * k }; }
  var run = [pts[0]], face = pts[0].c > 0 ? 'r' : 'b', y0 = -1e3, y1;
  function close() { var a = run.filter(function (p) { return p.y >= y0 && p.y <= y1; }); if (a.length > 1) d[face] += poly(a.map(function (p) { return [p.x - p.w, p.y]; }).concat(a.slice().reverse().map(function (p) { return [p.x + p.w, p.y]; }))); }
  for (i = 1; i <= n; i++) { var A = pts[i - 1], Z = pts[i]; if ((A.c > 0) !== (Z.c > 0)) { var m = at(A, Z, A.c / (A.c - Z.c)); y1 = m.y - GAP; close(); face = Z.c > 0 ? 'r' : 'b'; run = []; y0 = m.y + GAP; } run.push(Z); }
  y1 = 1e3; close();
  q('.lr').setAttribute('d', d.r); q('.lb').setAttribute('d', d.b);
}
function draw(el, t) {
  drawI(function (s) { return el.querySelector(s); }, t);
  var g = el.querySelectorAll('.lp'), reach = mid + 2, away = reach * (1 - smooth((t - .75) / 2.15)), turn = 2 * Math.PI * (1 - smooth((t - .75) / 2.55)), narrow = 1 - ramp(t, 1.9, 3.15), wave = 12 * (1 - ramp(t, 1.5, 3.3));
  P.forEach(function (p, i) {
    if (t >= 3.3) { g[i].setAttribute('d', poly(p)); return; }
    g[i].setAttribute('d', poly(p.map(function (q) {
      var side = q[0] < mid ? -1 : 1, d = Math.max(0, Math.abs(q[0] - mid) - away); /* how far out of the waist this point is by now */
      var tall = (1 - narrow + narrow * smooth(d / 60)) * Math.cos(turn * (1 - .75 * d / reach));
      return [mid + side * d, H / 2 + (q[1] - H / 2) * tall + side * wave * smooth(d / 45) * Math.sin(d / 24 - t * 3.6)];
    })));
  });
}
window.TwistLogo = { svg: svg, draw: function (el, t) { draw(el, t * SPEED); }, turn: function (el, a) { drawI(function (s) { return el.querySelector(s); }, 9, a); }, end: 3.9 / SPEED };
})();
