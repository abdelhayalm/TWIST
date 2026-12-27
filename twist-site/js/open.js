/* The opening screen: the logo pours out of its hourglass over a rail, the train crosses it, and the screen opens along the rail.
   The rail is the equation itself: the volume at every angle from 0° to 360°, for a view four times longer than wide. */
(function () {
'use strict';
var box = document.getElementById('open'), G = window.TwistOpen = { shut: !!box }; /* shut: the ride behind waits */
if (!box) return;
var calm = TwistUI.calm, y0, room, w = box.clientWidth, h = box.clientHeight, D = Math.PI / 180, top = box.querySelector('.top'), low = box.querySelector('.low'), done = false, moves = [];
box.style.animation = 'none'; top.insertAdjacentHTML('beforeend', TwistLogo.svg()); var logo = top.lastElementChild; TwistLogo.draw(logo, calm ? 9 : 0);

function open() {
  if (done) return; done = true; G.shut = false; if (G.onopen) G.onopen(); removeEventListener('keydown', open); removeEventListener('wheel', open);
  box.style.pointerEvents = 'none'; box.style.background = 'none';
  if (calm) return box.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 300, fill: 'forwards' }).finished.then(function () { box.remove(); });
  moves.forEach(function (m) { m[1].animate([{ opacity: 1 }, { opacity: 0 }], { duration: 160, fill: 'forwards' }); });
  var how = { duration: 1150, easing: 'cubic-bezier(.7,0,.2,1)', fill: 'forwards' };
  low.animate([{ transform: 'none' }, { transform: 'translateY(' + (h - y0 + room) + 'px)' }], how);
  top.animate([{ transform: 'none' }, { transform: 'translateY(' + -(y0 + room) + 'px)' }], how).finished.then(function () { box.remove(); });
}
box.addEventListener('pointerdown', open); addEventListener('keydown', open); addEventListener('wheel', open, { passive: true });
if (calm) { setTimeout(open, 800); return; }

/* the rail, a little longer than the screen on both sides */
y0 = h * .7;
var amp = Math.min(h * .075, w * .1) / Twist.PI2, car = Math.max(44, Math.min(84, w * .062)), x0 = -4.5 * car, x1 = w + 1.2 * car, N = 480, P = [], len = [0], i;
room = amp * 10 + 24; /* past the edge of the screen, hills and all */
function rail(x) { return y0 - Twist.whole(x / w * 360 * D) * amp; }
for (i = 0; i <= N; i++) { var x = x0 + (x1 - x0) * i / N; P.push([x, rail(x)]); if (i) len.push(len[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); }
var line = P.map(function (p) { return p[0].toFixed(1) + ' ' + p[1].toFixed(1); }).join('L'), bar = Math.max(5, Math.min(9, w * .0055)), s = '', step = Math.max(9, w / 110);
function svg(inner) { return '<svg width="' + w + '" height="' + h + '" viewBox="0 0 ' + w + ' ' + h + '">' + inner + '</svg>'; }
for (x = step / 2; x < w + step; x += step * 5) s += '<path d="M' + x.toFixed(1) + ' ' + rail(x).toFixed(1) + 'V' + (h + 9) + '" stroke="#111214" stroke-width="' + (bar * .34).toFixed(1) + '"/>';
for (x = step / 2; x < w + step; x += step) { var y = rail(x), d = Math.atan2(rail(x + 1) - rail(x - 1), 2); s += '<path d="M0 0V' + (bar * 2.1).toFixed(1) + '" transform="translate(' + x.toFixed(1) + ' ' + y.toFixed(1) + ') rotate(' + (d / D).toFixed(1) + ')" stroke="' + (Math.abs(y - y0) < 1 ? '#8d9296' : y < y0 ? '#d6210f' : '#1a4a9f') + '" stroke-width="' + (step * .42).toFixed(1) + '"/>'; }
top.insertAdjacentHTML('afterbegin', svg('<path fill="#fafaf8" d="M0 0L' + line + 'L' + x1 + ' 0L' + x0 + ' 0L' + x0 + ' ' + P[0][1] + 'Z"/><path fill="none" stroke="#111214" stroke-width="' + bar.toFixed(1) + '" d="M' + line + '"/>'));
low.insertAdjacentHTML('afterbegin', svg('<path fill="#fafaf8" d="M' + line + 'V' + (h + 9) + 'H' + x0 + 'Z"/>' + s + '<path fill="none" stroke="#111214" stroke-width="' + bar.toFixed(1) + '" d="M' + line + '"/>'));
box.style.background = 'none';

/* the train: three cars on two axles each, quicker in the valleys. The whole path is handed to the browser at once, so nothing on the page can make it stutter */
function at(s) { var a = 0, b = N; s = Math.max(0, Math.min(len[N], s)); while (b - a > 1) { var m = (a + b) >> 1; if (len[m] <= s) a = m; else b = m; } var f = (s - len[a]) / (len[b] - len[a]); return [P[a][0] + (P[b][0] - P[a][0]) * f, P[a][1] + (P[b][1] - P[a][1]) * f]; }
var time = [0], pos = [0], go = len[N] - 3.6 * car, n = 160, K = 72;
for (i = 1; i <= n; i++) { var a = go * i / n; pos.push(a); time.push(time[i - 1] + 1 / Math.sqrt(1 + .055 * ((at(a + 2 * car)[1] - y0) / amp + 5.2))); }
function when(t) { t *= time[n]; for (var i = 1; i < n && time[i] < t; i++); return pos[i - 1] + (pos[i] - pos[i - 1]) * (t - time[i - 1]) / (time[i] - time[i - 1]); }
for (var c = 0; c < 3; c++) {
  var nose = c === 2, el = document.createElement('div'), F = []; el.className = 'car'; el.style.width = car + 'px';
  el.innerHTML = '<svg viewBox="-80 -98 160 100"><g stroke="#111214" stroke-width="5" stroke-linejoin="round"><circle cx="-14" cy="-66" r="17" fill="' + (c % 2 ? '#d6210f' : '#1a4a9f') + '"/><path fill="#f9c80e" d="M-66 -12H62Q72 -12 72 -24' + (nose ? 'C72 -46 48 -60 18 -62' : 'V-46Q72 -54 62 -54H22') + 'L10 -44H-42L-50 -84Q-52 -94 -60 -94H-66Q-74 -94 -74 -84V-22Q-74 -12 -66 -12Z"/></g><g fill="#111214"><circle cx="-42" cy="-10" r="11"/><circle cx="42" cy="-10" r="11"/></g></svg>';
  box.appendChild(el);
  for (i = 0; i <= K; i++) { var q = when(i / K) + car * (.4 + 1.12 * c), e = at(q - car * .26), f = at(q + car * .26); F.push({ transform: 'translate(' + ((e[0] + f[0]) / 2 - car / 2).toFixed(2) + 'px,' + ((e[1] + f[1]) / 2 - bar / 2 - car * .6125).toFixed(2) + 'px) rotate(' + Math.atan2(f[1] - e[1], f[0] - e[0]).toFixed(4) + 'rad)' }); }
  el.style.transform = F[0].transform; moves.push([F, el]);
}
requestAnimationFrame(function () { requestAnimationFrame(function () { /* two frames later the scene behind has been drawn once, and the way is clear */
  if (done) return; var t0 = performance.now(); (function draw(t) { t = Math.max(0, t - t0) / 1000; TwistLogo.draw(logo, t); if (t < TwistLogo.end && box.isConnected) requestAnimationFrame(draw); })(t0);
  moves.forEach(function (m, i) { var a = m[1].animate(m[0], { duration: 2100, delay: 1300, fill: 'both' }); if (!i) a.finished.then(open); });
}); });
})();
