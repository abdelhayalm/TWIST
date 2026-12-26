/* Cutting the surface: everything after the cut is taken away and the open face is filled, red where the slice is above zero, blue where it is below. */
(function () {
'use strict';
window.TwistCut = function (W) {
  var T = THREE, plane = new T.Plane(new T.Vector3(-1, 0, 0), 1e3), FN = 200, face = new T.Group(), parts, last = '';
  W.ren.localClippingEnabled = true; W.scene.add(face); face.visible = false;
  W.scene.children.forEach(function (m, i) { if (m.geometry && m.geometry.attributes.fuv) [m, W.scene.children[i + 1]].forEach(function (s) { s.material.clippingPlanes = [plane]; s.material.clipShadows = true; }); });
  parts = [W.C.red, W.C.blue, W.C.ink, W.C.ink].map(function (c) {
    var g = new T.BufferGeometry(), ix = [], i; for (i = 0; i < 2 * FN - 1; i++) if (i !== FN - 1) ix.push(2 * i, 2 * i + 1, 2 * i + 3, 2 * i, 2 * i + 3, 2 * i + 2);
    g.setIndex(ix); g.setAttribute('position', new T.BufferAttribute(new Float32Array(2 * FN * 6), 3));
    var m = new T.Mesh(g, new T.MeshBasicMaterial({ color: c, side: 2 })); m.frustumCulled = false; face.add(m); return g.attributes.position;
  });
  /* at: where to cut, or null for the whole surface | s: the stretch [from, to] of the slice on one side of zero, mirrored on the other, or null when the cut misses | alongY: cut across y instead of x */
  return function (at, phi, s, alongY) {
    var key = at === null ? 'whole' : [at, phi, s, alongY].join(); if (key === last) return; last = key;
    face.visible = at !== null && !!s; plane.constant = at === null ? 1e3 : at; plane.normal.set(alongY ? 0 : -1, 0, alongY ? 1 : 0); W.ren.shadowMap.needsUpdate = true;
    if (!face.visible) return;
    var c = Math.cos(phi), n = Math.sin(phi), lo = Math.asinh(s[0]), hi = Math.asinh(s[1]);
    for (var k = 0; k < 2 * FN; k++) {
      var half = k < FN ? -1 : 1, t = (k % FN) / (FN - 1), v = half * Math.sinh(half < 0 ? hi + (lo - hi) * t : lo + (hi - lo) * t), x = alongY ? v : at, y = alongY ? at : v, h = W.HS * Twist.height(x * c - y * n, x * n + y * c);
      [[0, Math.max(h, 0), 0], [0, Math.min(h, 0), 0], [h + .02, h - .2, .03], [.05, -.05, .02]].forEach(function (b, i) { for (var q = 0; q < 2; q++) parts[i].setXYZ(2 * k + q, x + (alongY ? 0 : b[2]), b[q], -y - (alongY ? b[2] : 0)); });
    }
    parts.forEach(function (p) { p.needsUpdate = true; });
  };
};
})();
