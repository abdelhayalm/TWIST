/* Logo, header, live equation, balance picture, infinity ribbons. */
(function () {
'use strict';
var PI = Math.PI, UI = window.TwistUI = {}, calm = UI.calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
var num = UI.num = function (v, d) { d = d === undefined ? 2 : d; var s = Math.abs(v).toFixed(d); return (v < 0 && +s !== 0 ? '−' : '') + s; };
UI.signed = function (v) { var s = num(v); return v > 0 && s !== '0.00' ? '+' + s : s; };
UI.len = function (v) { return v === Infinity ? '∞' : v >= 1e4 ? v.toExponential(1).replace('.0', '').replace('e+4', '×10⁴').replace('e+5', '×10⁵').replace('e+6', '×10⁶') : v >= 100 || v === Math.round(v) && v >= 20 ? v.toFixed(0) : v >= 20 ? v.toFixed(1) : v.toFixed(2); };

/* ---- logo: the I is a ribbon with half a twist. Red above, blue below, zero where it crosses ---- */
function ribbon(phase) {
  var a = '', b = '', W = 10.5, H = 72, n = 48, seg = { r: [], b: [] }, cur = null, out = { r: '', b: '' };
  for (var i = 0; i <= n; i++) {
    var w = W * Math.cos(phase + PI * i / n), k = w >= 0 ? 'r' : 'b', y = H * i / n, hw = Math.max(.9, Math.abs(w));
    if (k !== cur) { if (cur) seg[cur].push([hw, y]); flush(); cur = k; seg[k] = []; if (i) seg[k].push([.9, y - H / n]); }
    seg[k].push([hw, y]);
  }
  flush();
  function flush() { if (!cur || !seg[cur].length) return; var s = seg[cur], l = s.map(function (p) { return (147 - p[0]).toFixed(2) + ' ' + p[1].toFixed(2); }), r = s.slice().reverse().map(function (p) { return (147 + p[0]).toFixed(2) + ' ' + p[1].toFixed(2); }); out[cur] += 'M' + l.concat(r).join('L') + 'Z'; seg[cur] = []; }
  return out;
}
UI.logo = function () {
  var p = ribbon(0);
  return '<svg class="logo" viewBox="0 0 284 72" role="img" aria-label="TWIST"><g fill="none" stroke="currentColor" stroke-width="15" stroke-miterlimit="12">' +
    '<path d="M0 7.5H52M26 7.5V72"/><path d="M61 -6L78 66L96.500 6L115 66L132 -6"/><path d="M215 22C213 11 204 7.500 194 7.500C183 7.500 174.500 12 174.500 20.500C174.500 40 215.500 30 215.500 50.500C215.500 60 206 64.500 194.500 64.500C182 64.500 173.500 60 172 48"/><path d="M232 7.5H284M258 7.5V72"/></g>' +
    '<path class="lr" fill="#d6210f" d="' + p.r + '"/><path class="lb" fill="#1a4a9f" d="' + p.b + '"/></svg>';
};
UI.spin = function (svg) {
  if (calm || svg._s) return; svg._s = true; var t0 = performance.now(), r = svg.querySelector('.lr'), b = svg.querySelector('.lb');
  (function f(t) { var x = Math.min(1, (t - t0) / 1500), e = 1 - Math.pow(1 - x, 4), p = ribbon(e * 2 * PI); r.setAttribute('d', p.r); b.setAttribute('d', p.b); if (x < 1) requestAnimationFrame(f); else svg._s = false; })(t0);
};
UI.header = function (page) {
  var h = document.querySelector('header'), L = [['index.html', 'Journey'], ['mountain.html', 'The Mountain'], ['lab.html', 'Lab']];
  h.innerHTML = '<a class="home" href="index.html" aria-label="TWIST, start">' + UI.logo() + '</a><nav aria-label="Main">' + L.map(function (l) { return '<a href="' + l[0] + '"' + (l[1] === page ? ' aria-current="page"' : '') + '>' + l[1] + '</a>'; }).join('') + '</nav>';
  var s = h.querySelector('svg'); setTimeout(function () { UI.spin(s); }, 500); h.querySelector('.home').addEventListener('pointerenter', function () { UI.spin(s); });
};

/* ---- the live equation. Black tiles are the numbers you control, yellow is the answer ---- */
function tile(k) { return '<b class="t" data-k="' + k + '"></b>'; }
function integral(k) { return '<span class="int"><i>∫</i><span class="lim">' + tile(k + '+') + tile(k + '-') + '</span></span>'; }
var U = '<span class="nb">' + tile('c') + '<i>x</i> <span data-k="s1"></span> ' + tile('s') + '<i>y</i></span>', V = '<span class="nb">' + tile('s') + '<i>x</i> <span data-k="s2"></span> ' + tile('c') + '<i>y</i></span>';
UI.equation = function (el, kind) {
  var ints = '<span class="ints">' + integral('X') + integral('Y') + '</span>';
  el.classList.add('eqn', kind);
  el.setAttribute('role', 'img');
  if (kind === 'full') el.innerHTML = '<span class="lhs"><i>V</i> =</span>' + ints + '<span class="frac"><span class="nb">(' + U + ') (' + V + ')</span><span class="den"><span class="nb">(1 + (' + U + ')²)</span> <span class="nb">(1 + (' + V + ')²)</span></span></span><span class="end"><i>dy dx</i> <span class="nb">= <b class="t ans" data-k="v"></b></span></span>';
  else el.innerHTML = '<span class="lhs"><i>V</i> =</span>' + ints + '<span class="fn"><i>f</i>(' + U + ', ' + V + ')</span> <i class="nb">dy dx</i>';
  var nodes = [].slice.call(el.querySelectorAll('[data-k]')), was = {};
  return function (st) {
    var c = Math.cos(st.phi), s = Math.sin(st.phi), lx = st.plain || UI.len(st.X), ly = st.plain || UI.len(st.Y),
      val = { c: num(c), s: num(Math.abs(s)), s1: s >= 0 ? '−' : '+', s2: '', 'X+': st.plain ? '' : lx, 'X-': st.plain || '−' + lx, 'Y+': st.plain ? '' : ly, 'Y-': st.plain || '−' + ly, v: num(st.total) };
    val.s2 = c >= 0 ? '+' : '−';
    nodes.forEach(function (n, i) {
      var k = n.dataset.k, x = val[k];
      /* second bracket reads (sin x + cos y): its first number is signed, its second follows a written sign */
      if (k === 's' && nodes[i + 1] && nodes[i + 1].dataset.k === 's2') x = num(s); else if (k === 'c' && i && nodes[i - 1].dataset.k === 's2') x = num(Math.abs(c));
      if (was[i] === x) return; var first = was[i] === undefined; was[i] = x; n.textContent = x;
      if (!first && n.classList.contains('t')) { n.classList.add('hot'); clearTimeout(n._h); n._h = setTimeout(function () { n.classList.remove('hot'); }, 420); }
    });
    clearTimeout(el._a); el._a = setTimeout(function () { el.setAttribute('aria-label', 'Volume equals the integral of f over x from ' + val['X-'] + ' to ' + lx + ' and y from ' + val['Y-'] + ' to ' + ly + ', turned by ' + Math.round(st.phi * 180 / PI) + ' degrees, which is ' + val.v); }, 300);
  };
};

/* ---- balance: the red row and the blue row are the two volumes, yellow is what one row is short of ---- */
UI.balance = function (el) {
  el.classList.add('bal');
  el.innerHTML = '<div class="row"><div class="p red"><span>Above zero</span><b></b></div><div class="p gap"><span>Left over</span><b></b></div></div><div class="row"><div class="p blue"><span>Below zero</span><b></b></div><div class="p gap"><span>Left over</span><b></b></div></div>';
  var p = el.querySelectorAll('.p');
  return function (r) {
    var m = Math.max(r.above, r.below) || 1, d = r.above - r.below;
    p[0].style.flexGrow = r.above / m; p[2].style.flexGrow = r.below / m; p[1].style.flexGrow = Math.max(0, -d) / m; p[3].style.flexGrow = Math.max(0, d) / m;
    p[1].hidden = -d / m < .004; p[3].hidden = d / m < .004;
    p[1].classList.toggle('thin', -d / m < .2); p[3].classList.toggle('thin', d / m < .2); p[0].classList.toggle('thin', r.above / m < .2); p[2].classList.toggle('thin', r.below / m < .2);
    p[0].lastChild.textContent = num(r.above); p[2].lastChild.textContent = num(r.below); p[1].lastChild.textContent = p[3].lastChild.textContent = num(d);
  };
};

/* ---- sliders ---- */
UI.slider = function (el, o) {
  var id = 's' + Math.random().toString(36).slice(2, 7);
  el.classList.add('ctl');
  el.innerHTML = '<label for="' + id + '"><span>' + (o.glyph === 'turn' ? '<svg viewBox="-16 -16 32 32" aria-hidden="true"><g><rect x="-10" y="-10" width="20" height="20"/><path d="M-10 0H10M0-10V10"/></g></svg>' : o.glyph === 'view' ? '<svg class="wide" viewBox="-30 -16 60 32" aria-hidden="true"><rect/></svg>' : '') + o.label + '</span><output></output></label><input id="' + id + '" type="range" min="' + o.min + '" max="' + o.max + '" step="' + o.step + '">';
  var inp = el.querySelector('input'), out = el.querySelector('output'), g = el.querySelector('svg>*');
  function show(v) {
    out.textContent = o.fmt(v); inp.setAttribute('aria-valuetext', o.fmt(v)); inp.style.setProperty('--f', (v - o.min) / (o.max - o.min) * 100 + '%');
    if (o.glyph === 'turn') g.setAttribute('transform', 'rotate(' + v + ')');
    if (o.glyph === 'view') { var a = 10 * Math.pow(v, .5), b = 10 / Math.pow(v, .5); g.setAttribute('x', -a); g.setAttribute('y', -b); g.setAttribute('width', 2 * a); g.setAttribute('height', 2 * b); }
  }
  inp.addEventListener('input', function () { show(+inp.value); o.on(+inp.value); });
  return { set: function (v) { inp.value = v; show(v); } };
};

/* ---- twisted infinities: red for all the volume above zero, blue for all the volume below ---- */
UI.ribbons = function () {
  var T = THREE, els = [].slice.call(document.querySelectorAll('canvas.inf')); if (!els.length) return function () {};
  var rc = document.createElement('canvas'), rr = new T.WebGLRenderer({ canvas: rc, antialias: true, alpha: true }), Wd = 960, H = 480;
  rr.outputEncoding = T.sRGBEncoding; rr.setSize(Wd, H, false);
  var rs = new T.Scene(); TwistStudio(rr, rs); var l = new T.DirectionalLight(0xffffff, .9); l.position.set(-3, 5, 6); rs.add(l);
  var cam = new T.PerspectiveCamera(24, 2, .1, 50); cam.position.z = 6.1;
  var A = 200, Bn = 16, g = new T.BufferGeometry(), P = new Float32Array((A + 1) * (Bn + 1) * 3), ix = [], i, j;
  for (i = 0; i < A; i++) for (j = 0; j < Bn; j++) { var a = i * (Bn + 1) + j, b = a + Bn + 1; ix.push(a, b, a + 1, b, b + 1, a + 1); }
  g.setIndex(ix); g.setAttribute('position', new T.BufferAttribute(P, 3));
  var m = new T.MeshPhysicalMaterial({ roughness: .38, clearcoat: .6, clearcoatRoughness: .15, envMapIntensity: .75, side: 2 }), mesh = new T.Mesh(g, m); mesh.frustumCulled = false; rs.add(mesh);
  function pt(t) { var q = 1 + Math.sin(t) * Math.sin(t); return [2.05 * Math.cos(t) / q, 2.35 * Math.sin(t) * Math.cos(t) / q, .3 * Math.sin(t)]; }
  function build(turn) {
    for (var i = 0, k = 0; i <= A; i++) {
      var t = i / A * 2 * PI, p = pt(t), q = pt(t + .002), tx = q[0] - p[0], ty = q[1] - p[1], tz = q[2] - p[2], l = Math.hypot(tx, ty, tz); tx /= l; ty /= l; tz /= l;
      var n = Math.hypot(tx, ty), nx = -ty / n, ny = tx / n, bx = -tz * ny, by = tz * nx, bz = tx * ny - ty * nx, c = Math.cos(turn + t), s = Math.sin(turn + t);
      for (var j = 0; j <= Bn; j++) {
        var a = j / Bn * 2 * PI, ca = Math.cos(a), sa = Math.sin(a), w = .3 * Math.sign(ca) * Math.pow(Math.abs(ca), .6), h = .1 * Math.sign(sa) * Math.pow(Math.abs(sa), .6), u = w * c - h * s, v = w * s + h * c;
        P[k++] = p[0] + nx * u + bx * v; P[k++] = p[1] + ny * u + by * v; P[k++] = p[2] + bz * v;
      }
    }
    g.attributes.position.needsUpdate = true; g.computeVertexNormals();
    var N = g.attributes.normal.array, o, e; for (i = 0; i <= A; i++) { o = i * (Bn + 1) * 3; e = o + Bn * 3; for (j = 0; j < 3; j++) N[o + j] = N[e + j] = (N[o + j] + N[e + j]) / 2; }
    for (j = 0; j <= Bn; j++) for (i = 0; i < 3; i++) { o = j * 3 + i; e = A * (Bn + 1) * 3 + o; N[o] = N[e] = (N[o] + N[e]) / 2; }
  }
  var lastPhi = 0;
  els.forEach(function (c) { c.width = c.dataset.big ? Wd : Wd / 3; c.height = c.width / 2; });
  function draw(phi, force) {
    lastPhi = phi;
    els.forEach(function (c) {
      if (!c._v) return; var neg = c.dataset.s === '-', tw = phi + (c.dataset.big && !calm ? scrollY / 420 : 0); if (!force && c._t !== undefined && Math.abs(c._t - tw) < .002) return; c._t = tw;
      m.color.setHex(neg ? 0x1a4a9f : 0xd6210f); build((neg ? -1 : 1) * tw + .35); rr.setViewport(0, H - c.height, c.width, c.height); rr.render(rs, cam);
      var x = c.getContext('2d'); x.clearRect(0, 0, c.width, c.height); x.drawImage(rc, 0, 0, c.width, c.height, 0, 0, c.width, c.height);
    });
  }
  var io = new IntersectionObserver(function (es) { es.forEach(function (e) { e.target._v = e.isIntersecting; }); draw(lastPhi, true); }); els.forEach(function (c) { io.observe(c); });
  if (els.some(function (c) { return c.dataset.big; })) addEventListener('scroll', function () { requestAnimationFrame(function () { draw(lastPhi); }); }, { passive: true });
  return draw;
};
})();
