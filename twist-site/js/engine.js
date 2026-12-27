/* TWIST maths engine. No drawing here, only numbers.
   f(u,v) = uv / ((1+u²)(1+v²)),  G(x,y) = f(x cosφ − y sinφ, x sinφ + y cosφ)
   Volume of G over a polygon, by Green's theorem in the function's own frame: the inner
   integral is exact, the edges use 8-point Gauss quadrature on panels graded towards the axes.
   The axes u=0 and v=0 add nothing to the boundary integral, so the volume above zero and the
   volume below zero come from the same sum, split by the sign of uv. */
(function (root) {
  'use strict';
  var GN = [-0.9602898564975363, -0.7966664774136267, -0.5255324099163290, -0.1834346424956498, 0.1834346424956498, 0.5255324099163290, 0.7966664774136267, 0.9602898564975363],
      GW = [0.1012285362903763, 0.2223810344533745, 0.3137066458778873, 0.3626837833783620, 0.3626837833783620, 0.3137066458778873, 0.2223810344533745, 0.1012285362903763],
      GRADE = [0];
  for (var j = 0; j < 60; j++) GRADE.push(0.02 * Math.pow(1.45, j));

  function height(u, v) { return u * v / ((1 + u * u) * (1 + v * v)); }

  function volume(phi, poly) {
    var c = Math.cos(phi), s = Math.sin(phi), above = 0, below = 0, n = poly.length;
    for (var i = 0; i < n; i++) {
      var a = poly[i], z = poly[(i + 1) % n],
          pu = a[0] * c - a[1] * s, pv = a[0] * s + a[1] * c,
          du = z[0] * c - z[1] * s - pu, dv = z[0] * s + z[1] * c - pv,
          L = Math.hypot(du, dv), b = [0, 1];
      if (Math.abs(du) < 1e-12) continue;
      for (var k = 0; k < 2; k++) {
        var d = k ? dv : du;
        if (Math.abs(d) < 1e-12) continue;
        var t0 = -(k ? pv : pu) / d;
        for (var g = 0; g < GRADE.length; g++) {
          var o = GRADE[g] / L, t1 = t0 - o, t2 = t0 + o;
          if (t1 > 0 && t1 < 1) b.push(t1);
          if (t2 > 0 && t2 < 1) b.push(t2);
          if (t1 <= 0 && t2 >= 1) break;
        }
      }
      b.sort(function (p, q) { return p - q; });
      for (var m = 0; m < b.length - 1; m++) {
        var h = (b[m + 1] - b[m]) / 2, mid = (b[m + 1] + b[m]) / 2, sum = 0;
        if (h <= 0) continue;
        for (var q = 0; q < 8; q++) {
          var t = mid + h * GN[q], u = pu + du * t, v = pv + dv * t;
          sum -= u / (1 + u * u) * 0.5 * Math.log1p(v * v) * du * h * GW[q];
        }
        if ((pu + du * mid) * (pv + dv * mid) >= 0) above += sum; else below += sum;
      }
    }
    return { above: above, below: -below, total: above + below };
  }

  function rect(X, Y) { return [[-X, -Y], [X, -Y], [X, Y], [-X, Y]]; }
  function radial(r, n) {
    for (var p = [], i = 0; i < n; i++) { var a = i / n * 2 * Math.PI, R = r(a); p.push([R * Math.cos(a), R * Math.sin(a)]); }
    return p;
  }
  /* The whole surface. It has no edges, and its total is the formula in Dr Woodley's paper, with the signs of his table.
     The same number comes out of volume() when the piece it measures grows without end inside the outline L·exp(−π/4·cos 2θ). */
  function whole(phi) { return -Math.PI * Math.PI * Math.sin(2 * phi); }
  /* The paper adds up slices at 45°: slice(x) = ∓π√2 / (2 + x²). part is the sum of all the slices before x. Both hold at 45° and every quarter turn from there */
  function slice(phi, x) { return whole(phi) / Math.PI * Math.SQRT2 / (2 + x * x); }
  function part(phi, x) { return whole(phi) * (Math.atan(x / Math.SQRT2) / Math.PI + .5); }
  /* the journey's view: square at k=1, k times longer than wide after that */
  function view(k) { return [5.6 * Math.pow(k, -0.45), 5.6 * Math.pow(k, 0.55)]; }

  var api = { height: height, volume: volume, rect: rect, radial: radial, whole: whole, part: part, slice: slice, view: view, PI2: Math.PI * Math.PI };
  if (typeof module !== 'undefined') module.exports = api; else root.Twist = api;
})(this);
