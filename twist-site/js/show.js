/* The front page. A film loops behind the first words; when you step in, the live world takes its place as the explorer.
   Below it, a filmed sequence of the same surface follows the scroll. */
(function () {
'use strict';
var UI = TwistUI, D = Math.PI / 180, PI = Math.PI, $ = function (i) { return document.getElementById(i); }, calm = UI.calm, gate = window.TwistOpen || {};
UI.header('Home');
function ease(t) { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); }

/* ---- the live world ---- */
var opt = { city: true, free: false }, cv = $('gl'), show = $('show'), W = TwistWorld(cv, opt), SIDE = 5.6, seatOf = null;
var mode = 'home', left = -1e4, drawn = false, user = { phi: 0 }, now = { phi: 0 }, rise = calm ? 1 : 0, ridePhi = 200 * D, paused = calm, above = false, said = '';
var CAM = { home: { az: .98, pol: 1.12, dist: 36, ty: -.2, oy: .17, dial: 0, w: 0, sit: 0 }, explore: { az: -.62, pol: 1.02, dist: 45, ty: -1, oy: -.03, dial: 1, w: 0, sit: 0 }, world: { az: -.55, pol: .7, dist: 62, ty: -1, oy: 0, dial: 0, w: 1, sit: 1 } };
var cur = Object.assign({}, CAM.home);

var sT = UI.slider($('turn'), { label: 'Turn', glyph: 'turn', min: 0, max: 360, step: 1, fmt: function (v) { return Math.round(v) + '°'; }, on: function (v) { user.phi = v; } });
function setPause(p) { paused = p; $('pause').textContent = p ? 'Start the ride' : 'Pause the ride'; }
function setAbove(a) { above = a; $('zoom').hidden = mode === 'world' && !a; $('seat').textContent = a ? 'Take a seat' : 'See it from above'; W.look.taz = Math.round(W.look.az / 2 / PI) * 2 * PI; W.look.tpol = 0; W.look.tz = 1; }
$('pause').onclick = function () { setPause(!paused); }; $('seat').onclick = function () { setAbove(!above); }; setPause(paused);
function zoom(f) { W.look.tz = Math.max(.35, Math.min(1.8, W.look.tz * f)); }
$('zin').onclick = function () { zoom(.8); }; $('zout').onclick = function () { zoom(1.25); };

/* the address says where you are, so the Back button and links from other pages both work */
var inside = false, from = null, pushed = false, tabs = [].slice.call(document.querySelectorAll('.ex .seg button')), rest = [].slice.call(document.querySelectorAll('header,.skip,main>section:not(.hero),footer,.hi,.hold'));
function where() { return location.hash === '#explore' ? 'explore' : location.hash === '#world' ? 'world' : 'home'; }
function go() {
  var m = where(), was = mode; if (m === was) return; mode = m; inside = m !== 'home';
  if (inside && was === 'home') { from = document.activeElement; if (m === 'explore' && !user.phi) user.phi = 135; }
  show.classList.toggle('in', inside); document.documentElement.classList.toggle('exploring', inside); $('ex').hidden = !inside; opt.free = inside;
  if (inside) { show.setAttribute('role', 'dialog'); show.setAttribute('aria-modal', 'true'); show.setAttribute('aria-label', 'Explore TWIST in 3D'); } else ['role', 'aria-modal', 'aria-label'].forEach(function (a) { show.removeAttribute(a); });
  rest.forEach(function (e) { e.inert = inside; });
  $('setF').hidden = m !== 'explore'; $('setW').hidden = m !== 'world'; tabs.forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.m === m); });
  if (m === 'explore') { $('zoom').hidden = false; sT.set(user.phi); }
  if (m === 'world') { if (!seatOf) { W.setTrack(9.8); seatOf = TwistRide(W); } setAbove(false); }
  W.look.taz = Math.round(W.look.az / 2 / PI) * 2 * PI; W.look.tpol = 0; W.look.tz = 1; said = '';
  W.size(); if (W.kick) W.kick(); left = performance.now(); roll();
  if (inside && was === 'home') $('close').focus({ preventScroll: true });
  if (!inside && from) { from.focus({ preventScroll: true }); from = null; }
}
function leave() { if (pushed) { pushed = false; history.back(); } else { history.replaceState(null, '', location.pathname + location.search); go(); } }
addEventListener('hashchange', go);
document.addEventListener('click', function (e) { var a = e.target.closest('a[href="#explore"],a[href="#world"]'); if (a) pushed = true; });
tabs.forEach(function (b) { b.onclick = function () { history.replaceState(null, '', '#' + b.dataset.m); go(); }; });
$('close').onclick = leave; addEventListener('keydown', function (e) { if (e.key === 'Escape' && inside) leave(); });

/* ---- the film behind the words: it runs only while it is on screen, and never for someone who asked for less motion or less data ---- */
var reel = $('reel'), hold = $('hold'), held = calm || !!(navigator.connection && navigator.connection.saveData), seen = true;
function roll() {
  if (!held && seen && !inside && !gate.shut) { var p = reel.play(); if (p) p.catch(function () { if (reel.paused && !inside && seen) { held = true; mark(); } }); } else reel.pause();
  mark();
}
function mark() { hold.classList.toggle('off', held); hold.setAttribute('aria-label', held ? 'Play the film' : 'Pause the film'); }
hold.onclick = function () { held = !held; roll(); };
reel.addEventListener('click', function () { pushed = true; location.hash = 'explore'; });
new IntersectionObserver(function (e) { seen = e[0].isIntersecting; roll(); }).observe(reel);
gate.onopen = roll; if (!held) reel.preload = 'auto';

/* W.world listens to the wheel only when it is built free, so the explorer adds its own */
cv.addEventListener('wheel', function (e) { if (inside) { e.preventDefault(); zoom(Math.exp(e.deltaY * .0012)); } }, { passive: false });

if (devicePixelRatio > 1.3) W.q = .84;
W.run(function (dt, force) {
  if (mode === 'home' && drawn && performance.now() - left > 700) return false; /* the film is in front. One picture is drawn at the start, so that stepping in is instant */
  drawn = true;
  var c = CAM[mode], f = calm ? 1 : 1 - Math.exp(-dt * 4.5), moving = false, q;
  if (rise < 1 && !gate.shut) { rise = Math.min(1, rise + dt / 2.4); moving = true; }
  for (q in cur) { var to = c[q]; if (q === 'sit' && above) to = 0; if (Math.abs(to - cur[q]) > 4e-4) { cur[q] += (to - cur[q]) * f; moving = true; } else cur[q] = to; }
  var goal = mode === 'home' ? 0 : user.phi; if (Math.abs(goal - now.phi) > 2e-3) { now.phi += (goal - now.phi) * (calm ? 1 : 1 - Math.exp(-dt * 9)); moving = true; } else now.phi = goal;
  if (W.lookStep(dt)) moving = true;
  if (mode === 'world' && !paused) { ridePhi = (ridePhi + seatOf.rate(ridePhi) * dt) % (2 * PI); moving = true; }
  if (!moving && !force) return false;

  var w = ease(cur.w), sit = ease(cur.sit) * w, X = SIDE + (2.9 - SIDE) * w, Y = SIDE + (5.3 - SIDE) * w, phi = now.phi * D;
  if (w) { var d = ridePhi - phi; d -= Math.round(d / PI) * PI; phi += d * w; if (w === 1) phi = ridePhi; } /* half a turn looks the same, so the short way round is enough */
  var small = W.w <= 820, r = W.w / W.h, fit = mode === 'home' ? Math.max(1, (small ? 1.12 : 1.35) / r) : Math.max(1, (small ? 1.05 : 1.45) / r);
  var p = { phi: phi, X: X, Y: Y, h: ease(rise), az: cur.az + (sit > .5 ? 0 : W.look.az), pol: Math.max(0, Math.min(1.5, cur.pol + W.look.pol)), dist: cur.dist * fit * W.look.zoom, ty: cur.ty, dial: cur.dial, trk: w, city: w, ride: sit, ridePhi: ridePhi, speed: seatOf ? seatOf.speed(ridePhi) : 0, train: w > 0, ox: 0, oy: inside ? (small ? -.12 : cur.oy - .04) : cur.oy, ball: cur.dial > .5 ? 'dial' : 0 };
  W.place(p); if (seatOf) seatOf(p);
  if (inside) {
    var world = mode === 'world', a = world ? ridePhi : phi, t = Twist.whole(a), lab = world ? 'Volume at ' + Math.round(a / D) % 360 + '°' : 'Left over';
    $('ans').textContent = UI.signed(t); if (lab !== said) { said = lab; $('ansL').textContent = lab; }
  }
  return true;
});
go();

/* ---- the whole film, near the end of the page: it loads when asked for, and stops when you leave it ---- */
var whole = $('whole'), play = $('playFilm');
whole.controls = false; play.hidden = false;
play.onclick = function () { play.hidden = true; whole.controls = true; whole.focus(); whole.play().catch(function () {}); };
new IntersectionObserver(function (e) { if (!e[0].isIntersecting && document.fullscreenElement !== whole) whole.pause(); }).observe(whole);
addEventListener('hashchange', function () { whole.pause(); });

/* ---- the filmed sequence ---- */
var box = $('scrub'), film = $('film'), x = film.getContext('2d'), caps = [].slice.call(document.querySelectorAll('.caps article')), sums = document.querySelector('.sums'), F = window.TwistFilm, N = F.phi.length, imgs = [], pos = 0, shown = -1, cap = -1, live = false, asked = false;
/* where each caption starts, as a frame number; between two of them the picture moves */
var STOP = F.stops, HOLD = .38;
function frameAt(t) { t = Math.max(0, Math.min(STOP.length - 1, t)); var i = Math.min(STOP.length - 2, Math.floor(t)), f = t - i; return STOP[i] + (STOP[i + 1] - STOP[i]) * ease((f - HOLD / 2) / (1 - HOLD)); }
function load() {
  if (asked) return; asked = true; var order = []; [8, 4, 2, 1].forEach(function (s) { for (var i = 0; i < N; i += s) if (order.indexOf(i) < 0) order.push(i); });
  function next() { if (!order.length) return; var i = order.shift(), m = new Image(); m.onload = function () { imgs[i] = m; shown = -1; if (live) requestAnimationFrame(tick); next(); }; m.onerror = next; m.src = 'media/film/' + ('00' + i).slice(-3) + '.webp'; }
  for (var k = 0; k < 4; k++) next();
}
function nearest(i) { for (var d = 0; d < N; d++) { if (imgs[i - d]) return i - d; if (imgs[i + d]) return i + d; } return -1; }
function size() { var r = Math.min(devicePixelRatio, 2), w = film.clientWidth, h = film.clientHeight; if (film.width !== Math.round(w * r) || film.height !== Math.round(h * r)) { film.width = Math.round(w * r); film.height = Math.round(h * r); shown = -1; } }
function paint(i) {
  var m = imgs[i], w = film.width, h = film.height, s, l, t; x.fillStyle = '#fafaf8'; x.fillRect(0, 0, w, h);
  var strip = sums.offsetHeight * w / film.clientWidth, room = h - strip;
  if (w / h > 1.25) { s = Math.max(w / m.width, h / m.height); l = (w - m.width * s) * .8; t = (h - m.height * s) / 2; } else { s = w / (m.width * .66); l = w - m.width * s * .985; t = room - m.height * s; }
  x.drawImage(m, l, t, m.width * s, m.height * s);
  if (t > 0) { var g = x.createLinearGradient(0, t, 0, t + m.height * s * .14); g.addColorStop(0, '#fafaf8'); g.addColorStop(1, 'rgba(250,250,248,0)'); x.fillStyle = g; x.fillRect(0, t - 1, w, m.height * s * .14 + 1); }
}
var ticking = false;
function tick() {
  if (ticking) return; ticking = true;
  requestAnimationFrame(function run() {
    var span = box.offsetHeight - innerHeight, to = Math.max(0, Math.min(1, (scrollY - box.offsetTop + 60) / span)) * (STOP.length - 1), d = to - pos; pos += calm ? d : d * .16; if (Math.abs(d) < 1e-3) pos = to;
    var want = Math.round(calm ? STOP[Math.round(pos)] : frameAt(pos)), i = nearest(want), c = Math.min(caps.length - 1, Math.floor(pos + .5));
    if (c !== cap) { cap = c; caps.forEach(function (e, j) { e.classList.toggle('on', j === c); }); }
    sums.classList.toggle('on', pos > .85);
    if (i >= 0 && i !== shown) { shown = i; paint(i); }
    $('nV').textContent = UI.num(Twist.whole(F.phi[want] * D));
    if (live && pos !== to) requestAnimationFrame(run); else ticking = false;
  });
}
new IntersectionObserver(function (e) { if (e[0].isIntersecting) load(); }, { rootMargin: '150% 0px' }).observe(box);
new IntersectionObserver(function (e) { live = e[0].isIntersecting; if (live) { size(); tick(); } }).observe(box);
addEventListener('scroll', function () { if (live) tick(); }, { passive: true });
addEventListener('resize', function () { size(); if (live) tick(); });
size(); tick();
})();
