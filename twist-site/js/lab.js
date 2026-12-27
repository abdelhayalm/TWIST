(function () {
'use strict';
var UI = TwistUI, D = Math.PI / 180, PI = Math.PI, $ = function (i) { return document.getElementById(i); };
UI.header('Lab');
/* The surface has no edges here. The picture shows its middle, out to SEE; every number is for all of it. */
var W = TwistWorld($('gl'), { free: true }), showCut = TwistCut(W), eq = UI.equation($('eq'), 'full'), SEE = 7;
var st = { shape: 'endless', order: 'y', phi: 45 }, cur = { phi: 45 }, cam = { az: -.62, pol: 1.02 }, camT = { az: -.62, pol: 1.02 }, res, whole, curve = [], cut = null, sweep = false, dirty = true, stale = true, recut = false;
var NOTE = {
  endless: 'Add along x and y, both without end. What is left follows −π² sin 2φ.',
  circle: 'Add in rings, out to a circle without end. Red and blue cancel at every angle.'
};

function flip() { return st.shape === 'circle' ? 0 : st.order === 'x' ? -1 : 1; }
/* what is left over; with `to`, only up to the cut */
function measure(phi, to) { return flip() * (to === undefined ? Twist.whole(phi) : Twist.part(phi, to)); }
function slice(phi, x) { return flip() * Twist.slice(phi, x); }
/* the paper adds up slices at 45° and every quarter turn from there */
function sliced() { return st.shape === 'endless' && st.phi % 90 === 45; }

/* ---- charts: one line each, red above zero and blue below ---- */
var NS = 'http://www.w3.org/2000/svg';
function Chart(svg, out, o) {
  var L = 34, R = 8, T = 10, B = 22, w, h, data = [], hover = null, id = svg.id;
  function X(v) { return L + (v - o.x()[0]) / (o.x()[1] - o.x()[0]) * (w - L - R); } function Y(v) { var m = o.max(); return T + (m - v) / (2 * m) * (h - T - B); }
  function draw() {
    w = svg.clientWidth; h = svg.clientHeight; if (!w || !h) return; svg.setAttribute('viewBox', '0 0 ' + w + ' ' + h);
    var y0 = Y(0), d = data.map(function (p, i) { return (i ? 'L' : 'M') + X(p[0]).toFixed(1) + ' ' + Y(p[1]).toFixed(1); }).join(''), s = '', m = o.max();
    s += '<defs><clipPath id="u' + id + '"><rect x="0" y="-9" width="' + w + '" height="' + (y0 + 9) + '"/></clipPath><clipPath id="d' + id + '"><rect x="0" y="' + y0 + '" width="' + w + '" height="' + h + '"/></clipPath></defs>';
    o.yt().forEach(function (t) { s += '<line x1="' + L + '" x2="' + (w - R) + '" y1="' + Y(t[0]) + '" y2="' + Y(t[0]) + '" stroke="' + (t[0] ? '#d3d7d9' : '#111214') + '" stroke-width="' + (t[0] ? 1 : 1.5) + '"/><text x="' + (L - 6) + '" y="' + (Y(t[0]) + 4.5) + '" text-anchor="end">' + t[1] + '</text>'; });
    o.xt().forEach(function (t, i, a) { s += '<text x="' + X(t[0]) + '" y="' + (h - 4) + '" text-anchor="' + (i ? i === a.length - 1 ? 'end' : 'middle' : 'start') + '">' + t[1] + '</text>'; });
    var area = d + 'L' + X(o.x()[1]) + ' ' + y0 + 'L' + X(o.x()[0]) + ' ' + y0 + 'Z';
    var done = o.done && o.done(); if (done !== null && done !== undefined) s += '<defs><clipPath id="c' + id + '"><rect x="' + L + '" y="0" width="' + Math.max(0, X(done) - L) + '" height="' + h + '"/></clipPath></defs>'; else done = null;
    [['u', '#d6210f'], ['d', '#1a4a9f']].forEach(function (c) { s += '<g clip-path="url(#' + c[0] + id + ')"><path d="' + area + '" fill="' + c[1] + '" opacity=".12"/>' + (done !== null ? '<path clip-path="url(#c' + id + ')" d="' + area + '" fill="' + c[1] + '"/>' : '') + '<path d="' + d + '" fill="none" stroke="' + c[1] + '" stroke-width="2.5" stroke-linejoin="round"/></g>'; });
    var pin = o.pin && o.pin(), at = hover === null ? pin : near(hover);
    if (hover !== null && at) s += '<line x1="' + X(at[0]) + '" x2="' + X(at[0]) + '" y1="' + T + '" y2="' + (h - B) + '" stroke="#111214"/>';
    if (at) s += '<circle cx="' + X(at[0]) + '" cy="' + Y(at[1]) + '" r="6" fill="#f9c80e" stroke="#111214" stroke-width="2.5"/>';
    svg.innerHTML = s; out.textContent = at ? o.read(at) : o.rest ? o.rest() : '';
  }
  function near(v) { return data.reduce(function (a, p) { return Math.abs(p[0] - v) < Math.abs(a[0] - v) ? p : a; }, data[0]); }
  function val(e) { var b = svg.getBoundingClientRect(); return o.x()[0] + (e.clientX - b.left - L) / (w - L - R) * (o.x()[1] - o.x()[0]); }
  var held = false; function pick(e) { o.click(Math.max(o.x()[0], Math.min(o.x()[1], val(e)))); }
  svg.addEventListener('pointermove', function (e) { hover = val(e); if (held) pick(e); draw(); }); svg.addEventListener('pointerleave', function () { hover = null; draw(); });
  svg.addEventListener('pointerdown', function (e) { held = true; svg.setPointerCapture(e.pointerId); pick(e); }); ['pointerup', 'pointercancel'].forEach(function (n) { svg.addEventListener(n, function (e) { held = false; if (e.pointerType === 'touch') { hover = null; draw(); } }); });
  new ResizeObserver(draw).observe(svg);
  return function (d) { if (d) data = d; draw(); };
}
var P2 = Twist.PI2, smax = 1, sx = SEE;
var c1 = Chart($('g1'), $('o1'), { x: function () { return [0, 360]; }, max: function () { return 11; }, yt: function () { return [[P2, 'π²'], [0, '0'], [-P2, '−π²']]; }, xt: function () { return [[0, '0°'], [90, '90°'], [180, '180°'], [270, '270°'], [360, '360°']]; },
  pin: function () { return [cur.phi, whole]; }, read: function (p) { return +p[0].toFixed(1) + '°: ' + UI.num(p[1]); }, click: function (v) { st.phi = Math.round(v); tu.set(st.phi); own(); } });
var c2 = Chart($('g2'), $('o2'), { x: function () { return [-sx, sx]; }, max: function () { return smax; }, yt: function () { return [[2, '2'], [0, '0'], [-2, '−2']]; }, xt: function () { return [[-sx, '−' + sx], [0, axis() + ' = 0'], [sx, String(sx)]]; },
  done: function () { return cut; }, pin: function () { return cut === null ? null : [cut, slice(cur.phi * D, cut)]; }, read: function (p) { return axis() + ' = ' + UI.num(p[0], 1) + ': ' + UI.num(p[1]); },
  rest: function () { return UI.num(whole - measure(cur.phi * D, sx) + measure(cur.phi * D, -sx)) + ' beyond ±' + sx; }, click: function (v) { sweep = false; setCut(v); } });
function axis() { return st.order === 'x' ? 'y' : 'x'; } /* adding along y first leaves one slice for each x */

/* ---- controls ---- */
/* a slider whose number can also be typed. The slider moves in steps, the typed number is kept exactly */
function dial(el, o) {
  var s = UI.slider(el, { label: o.label, glyph: o.glyph, min: o.min, max: o.max, step: o.step, fmt: o.fmt, on: function (v) { o.on(v); show(v); own(); } }), out = el.querySelector('output'), t = document.createElement('input'), v0;
  t.className = 'type'; t.inputMode = 'decimal'; t.setAttribute('aria-label', o.label + ', type a number'); out.hidden = true; out.after(t);
  function show(v) { v0 = v; if (document.activeElement !== t) t.value = o.fmt(v); }
  function commit() {
    var v = parseFloat(t.value.replace(',', '.')), ok = v >= o.min && v <= o.max; t.classList.toggle('bad', !ok); if (!ok || v === v0) return;
    o.on(v); s.set(v); v0 = v; own();
  }
  t.onfocus = function () { t.value = +v0.toPrecision(6); t.select(); }; t.onblur = function () { commit(); t.classList.remove('bad'); t.value = o.fmt(v0); }; t.onkeydown = function (e) { if (e.key === 'Enter') { commit(); t.select(); } };
  return { set: function (v) { s.set(v); show(v); } };
}
var tu = dial($('turn'), { label: 'Turn φ', glyph: 'turn', min: 0, max: 360, step: .5, fmt: function (v) { return +v.toFixed(2) + '°'; }, on: function (v) { st.phi = v; } });
tu.set(st.phi);
function press(box, v) { [].forEach.call(box.children, function (b) { b.setAttribute('aria-pressed', b.dataset.v === v); }); }
/* the cut: everything after it is taken away, and every number on the page counts only what is left */
function setCut(v) {
  if ((v === null) !== (cut === null)) aim = true; cut = v; recut = true;
  $('all').hidden = v === null; $('sweep').textContent = sweep ? 'Stop' : 'Add up the slices'; $('tV').textContent = v === null ? 'Left over' : 'Left over so far';
  $('g2').setAttribute('aria-valuetext', v === null ? 'no cut' : axis() + ' = ' + UI.num(v, 1)); $('g2').setAttribute('aria-valuenow', v === null ? 0 : v.toFixed(2)); $('g2').setAttribute('aria-valuemin', -sx); $('g2').setAttribute('aria-valuemax', sx);
  if (aim !== null) { aim = null; setCam(view); }
}
$('sweep').onclick = function () { if (!sliced()) { if (st.shape === 'circle') setShape('endless'); st.phi = Math.min(3, Math.floor(st.phi / 90)) * 90 + 45; tu.set(st.phi); own(); fit(); } sweep = !sweep; setCut(sweep ? -sx : cut); };
$('all').onclick = function () { sweep = false; setCut(null); $('sweep').focus(); };
$('g2').onkeydown = function (e) { var d = { ArrowLeft: -.02, ArrowDown: -.02, ArrowRight: .02, ArrowUp: .02 }[e.key], v = e.key === 'Home' ? -sx : e.key === 'End' ? sx : d ? Math.max(-sx, Math.min(sx, (cut || 0) + d * sx)) : null; if (v === null) return; e.preventDefault(); sweep = false; setCut(v); };
/* experiments: one tap sets everything. Each one is a result from the paper */
var TRY = [
  ['45°', { shape: 'endless', order: 'y', phi: 45 }, 'The most that can be left: −π², about −9.87.'],
  ['22.5°', { shape: 'endless', order: 'y', phi: 22.5 }, 'Half that turn leaves −π²/√2, about −6.98.'],
  ['One degree', { shape: 'endless', order: 'y', phi: 1 }, 'Even one degree leaves something: −0.34.'],
  ['Swap the order', { shape: 'endless', order: 'x', phi: 45 }, 'Add along x first and +π² is left. Add along y first and it is −π². Same surface, same turn.']];
TRY.forEach(function (e) {
  var b = document.createElement('button'); b.textContent = b.dataset.v = e[0]; $('tries').append(b);
  b.onclick = function () { var k, o = e[1]; for (k in o) if (k !== 'shape') st[k] = o[k]; $('cSpin').checked = false; tu.set(st.phi); setShape(o.shape); press($('tries'), e[0]); $('shapeNote').textContent = e[2]; };
});
function own() { if ($('tries').querySelector('[aria-pressed=true]')) { press($('tries')); $('shapeNote').textContent = NOTE[st.shape]; } } /* you changed something: it is your own case now */
function setShape(s) {
  st.shape = s; press($('shape'), s); press($('order'), st.order); press($('tries')); sweep = false; setCut(null);
  $('shapeNote').textContent = NOTE[s]; $('order').hidden = s === 'circle'; $('ax').textContent = axis(); dirty = stale = true;
}
/* the slices are shown only at the angles where they can be added up */
function fit() { var on = sliced(); $('g2').toggleAttribute('hidden', !on); $('no2').hidden = on; if (!on) $('o2').textContent = ''; if (!on && cut !== null) { sweep = false; setCut(null); } }
$('shape').onclick = function (e) { if (e.target.dataset.v) setShape(e.target.dataset.v); };
$('order').onclick = function (e) { if (e.target.dataset.v) { st.order = e.target.dataset.v; setShape('endless'); } };
var upper = $('eq').querySelector('[data-k="X+"]'), upperY = $('eq').querySelector('[data-k="Y+"]'), view = 'orbit', aim = null;
var CAM = { orbit: [-.62, 1.02], top: [0, 0], side: [0, 1.5] }, FACE = { x: { orbit: [.78, 1.05], side: [PI / 2, 1.45] }, y: { orbit: [2.36, 1.05], side: [PI, 1.45] } }; /* when there is a cut, look at its face */
function setCam(n) { var c = cut !== null && FACE[axis()][n] || CAM[n]; view = n; camT.az = c[0]; camT.pol = c[1]; W.look.taz = W.look.tpol = 0; W.look.tz = 1; [].forEach.call(document.querySelectorAll('.cams button'), function (b) { b.setAttribute('aria-pressed', b.dataset.c === n); }); }
document.querySelector('.cams').onclick = function (e) { if (e.target.dataset.c) setCam(e.target.dataset.c); }; setCam('orbit'); setShape('endless');
['cTrack', 'cDial', 'cSpin'].forEach(function (i) { $(i).onchange = function () { dirty = true; }; });

W.run(function (dt, force) {
  var mv = W.lookStep(dt) || force, f = UI.calm ? 1 : 1 - Math.exp(-dt * 12), q, d;
  if ($('cSpin').checked) { st.phi = (st.phi + dt * 18) % 360; tu.set(st.phi); }
  d = st.phi - cur.phi; if (Math.abs(d) > 1e-3) { cur.phi = Math.abs(d) < .05 || Math.abs(d) > 300 ? st.phi : cur.phi + d * f; dirty = true; }
  for (q in cam) { d = camT[q] - cam[q]; if (d) { cam[q] = Math.abs(d) < 3e-4 ? camT[q] : cam[q] + d * f * .6; mv = true; } }
  if (sweep) { var to = cut + dt * sx / 3; if (to >= sx) { sweep = false; to = null; } setCut(to); } /* the last slice is in: the whole surface and the whole answer */
  if (!dirty && !recut && !mv) return false;
  var round = st.shape === 'circle', alongY = st.order === 'x', phi = cur.phi * D;
  if (dirty || recut) {
    var fresh = dirty, i; dirty = recut = false; if (fresh) { whole = measure(phi); fit(); }
    res = cut === null ? whole : measure(phi, cut);
    eq({ phi: phi, X: Infinity, Y: Infinity, total: res, plain: round ? 'R → ∞' : '' });
    if (round) $('eq').querySelector('[data-k="X-"]').textContent = '';
    else { upper.textContent = cut !== null && !alongY ? UI.num(cut) : '∞'; upperY.textContent = cut !== null && alongY ? UI.num(cut) : '∞'; }
    $('rV').textContent = UI.num(res); $('rP').textContent = UI.num(res / P2 * 100, 1) + '%';
    if (stale) { stale = false; curve = []; for (i = 0; i <= 360; i += 2) curve.push([i, measure(i * D)]); }
    if (fresh) c1(curve);
    if (sliced()) { if (fresh) { var pts = []; smax = 2.6; for (i = 0; i <= 160; i++) { var x = (i / 80 - 1) * sx; pts.push([x, slice(phi, x)]); } c2(pts); } else c2(null); }
    showCut(cut, phi, cut === null ? null : [0, SEE], alongY);
    if ($('cTrack').checked && !round) W.setTrack(11.4, flip());
  }
  var asp = W.w / W.h, rail = $('cTrack').checked && !round, size = rail ? W.trackR() * 1.12 : 9;
  $('cTrack').disabled = round;
  W.place({ phi: phi, X: SEE, Y: SEE, r: round ? function () { return SEE + 1; } : null, rKey: st.shape, h: 1, az: cam.az + W.look.az, pol: Math.max(0, Math.min(1.52, cam.pol + W.look.pol)), dist: size * 4.6 * Math.max(1, 1.15 / asp) * W.look.zoom * (cut !== null && view === 'orbit' ? 1.14 : 1), ty: -.5, dial: $('cDial').checked && !rail ? 1.18 : 0, trk: rail ? 1 : 0, ball: rail ? 'rail' : 0 });
  return true;
});
})();
