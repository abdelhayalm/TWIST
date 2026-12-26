(function () {
'use strict';
var UI = TwistUI, D = Math.PI / 180, PI = Math.PI, $ = function (i) { return document.getElementById(i); };
UI.header('Lab');
var W = TwistWorld($('gl'), { free: true }), showCut = TwistCut(W), eq = UI.equation($('eq'), 'full');
var st = { shape: 'box', order: 'y', phi: 30, X: 3, Y: 12 }, cur = { phi: 30, X: 3, Y: 12 }, cam = { az: -.62, pol: 1.02 }, camT = { az: -.62, pol: 1.02 }, res, whole, curve = [], kept = null, cut = null, sweep = false, dirty = true, stale = true, recut = false;
var NOTE = {
  box: 'A box from −X to X and −Y to Y. Make it long to break the balance.',
  round: 'A circle or an ellipse. A circle always gives zero.',
  wave: 'A pinched outline whose answer follows −π² sin 2φ as it grows.',
  endless: 'No edges at all. Any turn that is not a right angle gives the full π², and the order you add in picks the sign.'
};

/* the wave outline, as a distance for each direction */
function outline(X) { return function (a) { return X * Math.exp(-PI / 4 * Math.cos(2 * a)); }; }
function flip() { return st.shape === 'endless' && st.order === 'x' ? -1 : 1; } /* f(u,v) = f(v,u), so adding along x first is the same sum with the turn reversed */
/* volume of the view; with `to`, only of the part before the cut */
function measure(phi, to, sides) {
  if (st.shape === 'endless') {
    var w = Math.abs(Math.sin(phi)) + Math.abs(Math.cos(phi)), v = flip() * Twist.endless(phi);
    return { above: Infinity, below: Infinity, total: to === undefined ? v : v * (Math.atan(to / w) / PI + .5) };
  }
  var p = st.shape === 'box' ? Twist.rect(cur.X, cur.Y) : curved(sides || 1200);
  return Twist.volume(phi, to === undefined ? p : before(p, to));
}
/* a round outline as many short sides, closer together where it bends most */
function curved(n) {
  if (st.shape === 'wave') return Twist.radial(outline(cur.X), n);
  for (var p = [], i = 0; i < n; i++) { var a = i / n * 2 * PI; p.push([cur.X * Math.cos(a), cur.Y * Math.sin(a)]); }
  return p;
}
function before(p, to) {
  var o = [], n = p.length;
  for (var i = 0; i < n; i++) { var a = p[i], b = p[(i + 1) % n], t = (to - a[0]) / (b[0] - a[0]); if (a[0] <= to) o.push(a); if ((a[0] <= to) !== (b[0] <= to)) o.push([to, a[1] + (b[1] - a[1]) * t]); }
  return o;
}
/* the stretch of y >= 0 that lies inside the view at x, as [from, to]; the other half mirrors it */
var TIP = Math.acos(1 / Math.sqrt(PI)); /* direction where the wave outline reaches furthest along x */
function span(x, X, Y) {
  x = Math.abs(x);
  if (st.shape === 'wave') {
    var g = outline(X), find = function (a, b) { for (var i = 0; i < 40; i++) { var m = (a + b) / 2; if (g(m) * Math.cos(m) >= x) a = m; else b = m; } return g(a) * Math.sin(a); };
    return x >= g(TIP) * Math.cos(TIP) ? null : [x > g(0) ? find(TIP, 0) : 0, find(TIP, PI / 2)];
  }
  return x > X ? null : [0, st.shape === 'round' ? Y * Math.sqrt(1 - x * x / X / X) : Y];
}
/* area of the slice at x inside the view */
function slice(phi, x) {
  if (st.shape === 'endless') return flip() * Twist.slice(phi, x);
  var s = span(x, cur.X, cur.Y); return !s ? 0 : s[0] ? strip(phi, x, s[0], s[1]) + strip(phi, x, -s[1], -s[0]) : strip(phi, x, -s[1], s[1]);
}
/* integral of G over y from a to b, with steps that are small near zero and grow outwards */
function strip(phi, x, a, b) {
  var c = Math.cos(phi), s = Math.sin(phi), n = 240, lo = Math.asinh(a), m = Math.asinh(b) - lo, sum = 0;
  for (var i = 0; i < n; i++) { var q = lo + (i + .5) / n * m, y = Math.sinh(q); sum += Twist.height(x * c - y * s, x * s + y * c) * Math.cosh(q); }
  return sum * m / n;
}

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
    var gh = o.ghost && o.ghost(); if (gh) s += '<path d="' + gh.map(function (p, i) { return (i ? 'L' : 'M') + X(p[0]).toFixed(1) + ' ' + Y(p[1]).toFixed(1); }).join('') + '" fill="none" stroke="#111214" stroke-width="1.5" stroke-dasharray="5 4"/>';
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
var P2 = Twist.PI2, smax = 1, sx = 5;
var c1 = Chart($('g1'), $('o1'), { x: function () { return [0, 360]; }, max: function () { return 11; }, yt: function () { return [[P2, 'π²'], [0, '0'], [-P2, '−π²']]; }, xt: function () { return [[0, '0°'], [90, '90°'], [180, '180°'], [270, '270°'], [360, '360°']]; },
  pin: function () { return [cur.phi, whole.total]; }, ghost: function () { return kept; }, read: function (p) { return +p[0].toFixed(1) + '°: ' + UI.num(p[1]); }, click: function (v) { st.phi = Math.round(v); tu.set(st.phi); own(); } });
var c2 = Chart($('g2'), $('o2'), { x: function () { return [-sx, sx]; }, max: function () { return smax; }, yt: function () { var t = smax > 2 ? Math.floor(smax) : smax > .8 ? 1 * Math.floor(smax * 2) / 2 : +(smax * .8).toPrecision(1); return [[t, String(t)], [0, '0'], [-t, '−' + t]]; }, xt: function () { return [[-sx, '−' + short(sx)], [0, 'x = 0'], [sx, short(sx)]]; },
  done: function () { return cut; }, pin: function () { return cut === null ? null : [cut, slice(cur.phi * D, cut)]; }, read: function (p) { return axis() + ' = ' + UI.num(p[0], 1) + ': ' + UI.num(p[1]); },
  rest: function () { var d = whole.total - (measure(cur.phi * D, sx).total - measure(cur.phi * D, -sx).total); return Math.abs(d) > .05 ? UI.num(d) + ' lies beyond ±' + short(sx) : ''; }, click: function (v) { sweep = false; setCut(v); } });
function axis() { return flip() < 0 ? 'y' : 'x'; }
function short(v) { return v === Math.round(v) ? String(v) : v.toFixed(1); }

/* ---- controls ---- */
function mag(v) { return Math.pow(10, v); }
/* a slider whose number can also be typed. The slider moves in steps, the typed number is kept exactly */
function dial(el, o) {
  var s = UI.slider(el, { label: o.label, glyph: o.glyph, min: o.to(o.min), max: o.to(o.max), step: o.step, fmt: function (v) { return o.fmt(o.from(v)); }, on: function (v) { o.on(o.from(v)); show(o.from(v)); own(); } }), out = el.querySelector('output'), t = document.createElement('input'), v0;
  t.className = 'type'; t.inputMode = 'decimal'; t.setAttribute('aria-label', o.label + ', type a number'); out.hidden = true; out.after(t);
  function show(v) { v0 = v; if (document.activeElement !== t) t.value = o.fmt(v); }
  function commit() {
    var v = parseFloat(t.value.replace(/,(?=\d{3}(\D|$))/g, '').replace(',', '.')), ok = v >= o.min && v <= o.max; t.classList.toggle('bad', !ok); if (!ok || v === v0) return;
    o.on(v); s.set(o.to(v)); v0 = v; own();
  }
  t.onfocus = function () { t.value = +v0.toPrecision(6); t.select(); }; t.onblur = function () { commit(); t.classList.remove('bad'); t.value = o.fmt(v0); }; t.onkeydown = function (e) { if (e.key === 'Enter') { commit(); t.select(); } };
  return { set: function (v) { s.set(o.to(v)); show(v); } };
}
function same(v) { return v; }
var tu = dial($('turn'), { label: 'Turn φ', glyph: 'turn', min: 0, max: 360, step: .5, to: same, from: same, fmt: function (v) { return +v.toFixed(2) + '°'; }, on: function (v) { st.phi = v; } }),
    sX = dial($('sx'), { label: 'X', min: 1, max: 1e4, step: .01, to: Math.log10, from: mag, fmt: UI.len, on: function (v) { st.X = v; } }),
    sY = dial($('sy'), { label: 'Y', min: 1, max: 1e6, step: .01, to: Math.log10, from: mag, fmt: UI.len, on: function (v) { st.Y = v; } });
tu.set(st.phi); sX.set(st.X); sY.set(st.Y);
function press(box, v) { [].forEach.call(box.children, function (b) { b.setAttribute('aria-pressed', b.dataset.v === v); }); }
/* the cut: everything after it is taken away, and every number on the page counts only what is left */
function setCut(v) {
  if ((v === null) !== (cut === null)) aim = true; cut = v; recut = true;
  $('all').hidden = v === null; $('sweep').textContent = sweep ? 'Stop' : 'Add up the slices'; $('tV').textContent = v === null ? 'Left over' : 'Left over so far';
  $('g2').setAttribute('aria-valuetext', v === null ? 'no cut' : axis() + ' = ' + UI.num(v, 1)); $('g2').setAttribute('aria-valuenow', v === null ? 0 : v.toFixed(2)); $('g2').setAttribute('aria-valuemin', -sx); $('g2').setAttribute('aria-valuemax', sx);
  if (aim !== null) { aim = null; setCam(view); }
}
$('sweep').onclick = function () { sweep = !sweep; setCut(sweep ? -sx : cut); };
$('all').onclick = function () { sweep = false; setCut(null); $('sweep').focus(); };
$('g2').onkeydown = function (e) { var d = { ArrowLeft: -.02, ArrowDown: -.02, ArrowRight: .02, ArrowUp: .02 }[e.key], v = e.key === 'Home' ? -sx : e.key === 'End' ? sx : d ? Math.max(-sx, Math.min(sx, (cut || 0) + d * sx)) : null; if (v === null) return; e.preventDefault(); sweep = false; setCut(v); };
$('keep').onclick = function () {
  if (kept) { kept = null; $('keep').textContent = 'Keep this curve'; $('kept').textContent = ''; }
  else { kept = curve; $('keep').textContent = 'Clear'; $('kept').textContent = 'Kept: ' + { box: 'Box', round: 'Round', wave: 'Wave', endless: 'Endless, ' + st.order + ' first' }[st.shape] + (st.shape === 'endless' ? '' : ' ' + UI.len(st.X) + (st.shape === 'wave' ? '' : ' by ' + UI.len(st.Y))); }
  c1(curve);
};
/* experiments: one tap sets everything */
var TRY = [
  ['Balance', { shape: 'box', X: 12, Y: 12, phi: 30 }, 'A square view. Turn it as much as you like: above and below stay equal.'],
  ['Stretch', { shape: 'box', X: 3, Y: 300, phi: 45 }, 'The same surface in a long view. Above and below no longer match.'],
  ['One degree', { shape: 'endless', order: 'y', phi: 1 }, 'With no edges, one degree of turn already leaves the full π².'],
  ['Swap the order', { shape: 'endless', order: 'x', phi: 45 }, 'Add along x first and +π² is left. Add along y first and it is −π². Same surface, same turn.'],
  ['Sine wave', { shape: 'wave', X: 1e4, phi: 22.5 }, 'A big view with this outline follows −π² sin 2φ. At 22.5° that is −6.98.']];
TRY.forEach(function (e) {
  var b = document.createElement('button'); b.textContent = b.dataset.v = e[0]; $('tries').append(b);
  b.onclick = function () { var k, o = e[1]; for (k in o) if (k !== 'shape') st[k] = o[k]; $('cSpin').checked = false; tu.set(st.phi); sX.set(st.X); sY.set(st.Y); setShape(o.shape); press($('tries'), e[0]); $('shapeNote').textContent = e[2]; };
});
function own() { if ($('tries').querySelector('[aria-pressed=true]')) { press($('tries')); $('shapeNote').textContent = NOTE[st.shape]; } } /* you changed something: it is your own case now */
function setShape(s) {
  st.shape = s; press($('shape'), s); press($('order'), st.order); press($('tries')); sweep = false; setCut(null);
  $('shapeNote').textContent = NOTE[s]; $('sx').hidden = s === 'endless'; $('sy').hidden = s === 'endless' || s === 'wave'; $('order').hidden = s !== 'endless'; $('ax').textContent = axis(); if (dxy) dxy.textContent = flip() < 0 ? 'dx dy' : 'dy dx'; dirty = stale = true;
}
$('shape').onclick = function (e) { if (e.target.dataset.v) setShape(e.target.dataset.v); };
$('order').onclick = function (e) { if (e.target.dataset.v) { st.order = e.target.dataset.v; setShape('endless'); } };
var dxy = $('eq').querySelector('.end i'), upper = $('eq').querySelector('[data-k="X+"]'), view = 'orbit', aim = null;
var CAM = { orbit: [-.62, 1.02], top: [0, 0], side: [0, 1.5] }, FACE = { x: { orbit: [.78, 1.05], side: [PI / 2, 1.45] }, y: { orbit: [2.36, 1.05], side: [PI, 1.45] } }; /* when there is a cut, look at its face */
function setCam(n) { var c = cut !== null && FACE[axis()][n] || CAM[n]; view = n; camT.az = c[0]; camT.pol = c[1]; W.look.taz = W.look.tpol = 0; W.look.tz = 1; [].forEach.call(document.querySelectorAll('.cams button'), function (b) { b.setAttribute('aria-pressed', b.dataset.c === n); }); }
document.querySelector('.cams').onclick = function (e) { if (e.target.dataset.c) setCam(e.target.dataset.c); }; setCam('orbit'); setShape('box');
['cTrack', 'cDial', 'cSpin'].forEach(function (i) { $(i).onchange = function () { dirty = true; }; });

W.run(function (dt, force) {
  var mv = W.lookStep(dt) || force, f = UI.calm ? 1 : 1 - Math.exp(-dt * 12), q, d;
  if ($('cSpin').checked) { st.phi = (st.phi + dt * 18) % 360; tu.set(st.phi); }
  d = st.phi - cur.phi; if (Math.abs(d) > 1e-3) { cur.phi = Math.abs(d) < .05 || Math.abs(d) > 300 ? st.phi : cur.phi + d * f; dirty = true; }
  /* sizes ease on a log scale, so 10 to 1000 feels like 1 to 100 */
  ['X', 'Y'].forEach(function (k) { var l = Math.log(st[k] / cur[k]); if (l) { cur[k] = Math.abs(l) < 2e-3 ? st[k] : cur[k] * Math.exp(l * f); dirty = stale = true; } });
  for (q in cam) { d = camT[q] - cam[q]; if (d) { cam[q] = Math.abs(d) < 3e-4 ? camT[q] : cam[q] + d * f * .6; mv = true; } }
  if (sweep) { var to = cut + dt * sx / 3; if (to >= sx) { sweep = false; to = null; } setCut(to); } /* the last slice is in: the whole surface and the whole answer */
  if (!dirty && !recut && !mv) return false;
  /* drawn size: true up to 16, then the drawing stops growing while the numbers keep going */
  var CAP = 16, end = st.shape === 'endless', turned = flip() < 0, X = turned ? CAP : end ? 6 : Math.min(cur.X, CAP), Y = turned ? 6 : end ? CAP : Math.min(cur.Y, CAP), r = null, reach = Math.max(X, Y);
  if (st.shape === 'wave') { var wx = Math.min(cur.X, CAP / 2.2); r = function (a) { return wx * Math.exp(-PI / 4 * Math.cos(2 * a)); }; reach = wx * 2.2; } else if (st.shape === 'round') { r = function (a) { var c = Math.cos(a) / X, s = Math.sin(a) / Y; return 1 / Math.sqrt(c * c + s * s); }; }
  if (dirty || recut) {
    var inf = end, fresh = dirty, phi = cur.phi * D; dirty = recut = false;
    if (fresh) { whole = measure(phi); $('big').hidden = end || Math.max(cur.X * (st.shape === 'wave' ? 2.2 : 1), st.shape === 'wave' ? 0 : cur.Y) <= CAP; }
    res = cut === null ? whole : measure(phi, cut);
    eq({ phi: phi, X: inf ? Infinity : cur.X, Y: inf ? Infinity : cur.Y, total: res.total, plain: st.shape === 'round' || st.shape === 'wave' ? 'R' : '' });
    upper.textContent = cut !== null ? (end || st.shape === 'box' ? '' : 'x ≤ ') + UI.num(cut) : end ? '∞' : st.shape === 'box' ? UI.len(cur.X) : '';
    $('rA').textContent = inf ? 'no limit' : UI.num(res.above); $('rB').textContent = inf ? 'no limit' : UI.num(res.below); $('rV').textContent = UI.num(res.total); $('rP').textContent = UI.num(res.total / P2 * 100, 1) + '%';
    if (stale) {
      stale = false; var Q = [], i, step = 2; for (i = 0; i <= 90; i += step) Q.push(measure(i * D, undefined, 240).total);
      curve = []; for (i = 0; i <= 360; i += step) { var a = i % 180, v = a <= 90 ? Q[a / step] : -Q[(a - 90) / step]; if (end && i % 90 === 0) { curve.push([i, i ? curve[curve.length - 1][1] : 0], [i, 0]); if (i < 360) curve.push([i, flip() * Twist.endless((i + 1) * D)]); } else curve.push([i, v]); }
    }
    if (fresh) {
    c1(curve);
    sx = end ? 6 : Math.min(8, st.shape === 'wave' ? cur.X * .75 : cur.X); var pts = [], n = 160; smax = .2;
    for (i = 0; i <= n; i++) { var x = (i / n * 2 - 1) * sx, a2 = slice(cur.phi * D, x); pts.push([x, a2]); smax = Math.max(smax, Math.abs(a2) * 1.15); } c2(pts);
    } else c2(null);
    showCut(cut, phi, cut === null ? null : span(cut, turned ? Y : st.shape === 'wave' ? wx : X, turned ? X : Y), turned);
    if ($('cTrack').checked) W.setTrack(end ? 1e3 : cur.X, end ? 1e6 : cur.Y, Math.max(8.9, reach * 1.02 + 1.6));
  }
  var asp = W.w / W.h, rail = $('cTrack').checked && (st.shape === 'box' || end), size = Math.max(9, reach * .95, rail ? W.trackR() * 1.12 : 0);
  $('cTrack').disabled = !(st.shape === 'box' || end);
  W.place({ phi: cur.phi * D, X: X, Y: Y, r: r, rKey: st.shape + X.toFixed(3) + Y.toFixed(3), h: 1, az: cam.az + W.look.az, pol: Math.max(0, Math.min(1.52, cam.pol + W.look.pol)), dist: size * 4.3 * Math.max(1, 1.15 / asp) * W.look.zoom * (cut !== null && view === 'orbit' ? 1.14 : 1), ty: -.5, dial: $('cDial').checked ? 1 : 0, trk: rail ? 1 : 0, ball: rail ? 'rail' : $('cDial').checked ? 'dial' : 0 });
  return true;
});
})();
