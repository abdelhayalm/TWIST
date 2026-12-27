/* The ride on the Journey page: the yellow train, the zero gates, the painted city and the seat you look from. */
(function () {
'use strict';
var T = THREE;
window.TwistRide = function (W) {
  var C = W.C, ink = new T.MeshBasicMaterial({ color: C.ink }), all = new T.Group(), up = new T.Vector3(), F = null, mt = new T.Matrix4(), i;
  W.scene.add(all);
  function paint(c) { return new T.MeshStandardMaterial({ color: c, roughness: .3, envMapIntensity: .8 }); }
  function part(g, m, x, y, z, to) { var o = new T.Mesh(g, m); o.position.set(x, y, z); o.castShadow = !m.isMeshBasicMaterial; to.add(o); return o; }

  /* ---- train: yellow, like every answer on the page. In each seat sit red and blue, side by side ---- */
  var CARS = 3, GAP = 1.78, cars = [], yellow = paint(C.yellow), red = paint(C.red), blue = paint(C.blue), head = new T.SphereGeometry(.2, 24, 16);
  function side(nose) { /* the car seen from the side, z forward */
    var s = new T.Shape(), b = -.74, f = .74; s.moveTo(b + .1, 0); s.lineTo(f - .06, 0); s.quadraticCurveTo(f + .02, 0, f + .02, .1);
    if (nose) s.bezierCurveTo(f + .02, .3, .5, .46, .18, .48); else { s.lineTo(f + .02, .32); s.quadraticCurveTo(f + .02, .4, f - .08, .4); s.lineTo(.22, .4); }
    s.lineTo(.1, .3); s.lineTo(-.44, .3); s.lineTo(-.5, .72); s.quadraticCurveTo(-.52, .8, -.6, .8); s.lineTo(b + .08, .8); s.quadraticCurveTo(b, .8, b, .7); s.lineTo(b, .1); s.quadraticCurveTo(b, 0, b + .1, 0); return s;
  }
  function body(nose) { var g = new T.ExtrudeGeometry(side(nose), { depth: .86, bevelEnabled: true, bevelSize: .035, bevelThickness: .035, bevelSegments: 3, curveSegments: 10 }); g.translate(0, 0, -.43); g.rotateY(-Math.PI / 2); return g; }
  var plain = body(false), lead = body(true);
  function board(w, h, words, size) { /* a white board with a black edge */
    var k = document.createElement('canvas'), x = k.getContext('2d'); k.width = w; k.height = h; x.fillStyle = '#111214'; x.fillRect(0, 0, w, h); x.fillStyle = '#fafaf8'; x.fillRect(11, 11, w - 22, h - 22);
    x.fillStyle = '#111214'; x.font = '700 ' + size + 'px -apple-system,"Helvetica Neue",Arial,sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(words, w / 2, h / 2 + 5);
    var m = new T.CanvasTexture(k); m.encoding = T.sRGBEncoding; m.anisotropy = 4; return new T.MeshBasicMaterial({ map: m, side: T.DoubleSide });
  }
  var plateG = new T.PlaneGeometry(.62, .28), plateM = board(256, 116, '∞ − ∞', 72);
  for (i = 0; i < CARS; i++) {
    var c = new T.Group(); c.matrixAutoUpdate = false; all.add(c); cars.push(c);
    part(i === CARS - 1 ? lead : plain, yellow, 0, .2, 0, c); part(new T.BoxGeometry(.7, .1, 1.62), ink, 0, .15, 0, c);
    part(new T.BoxGeometry(.98, .07, 1.5), ink, 0, .36, 0, c);                                    /* the black line round the car */
    part(plateG, plateM, 0, .62, -.79, c).rotation.y = Math.PI;
    part(head, red, -.22, .84, -.2, c); part(head, blue, .22, .84, -.2, c);
    [-.45, .45].forEach(function (z) { [-.3, .3].forEach(function (x) { var w = part(new T.CylinderGeometry(.12, .12, .1, 16), ink, x, .13, z, c); w.rotation.z = Math.PI / 2; }); });
  }

  /* ---- a black gate where the volume is exactly zero ---- */
  var gates = [], zeroG = new T.PlaneGeometry(.95, .95), zeroM = board(128, 128, '0', 88);
  for (i = 0; i < 4; i++) {
    var g = new T.Group(), a = i * Math.PI / 2, H = 4.5, low = -W.FLOOR; g.rotation.y = -a; all.add(g); gates.push([g, a]);
    [-1.05, 1.05].forEach(function (x) { part(new T.BoxGeometry(.17, H + low, .17), ink, x, (H - low) / 2, 0, g); }); part(new T.BoxGeometry(2.27, .17, .17), ink, 0, H, 0, g);
    part(zeroG, zeroM, 0, H + .5, -.09, g).rotation.y = Math.PI;
  }

  /* ---- the city gets its panes: black lines where a painter would put them, now and then a colour ---- */
  W.scene.traverse(function (o) {
    if (!o.isInstancedMesh || !o.instanceColor || o.material.roughness !== .7) return;
    o.material.onBeforeCompile = function (s) {
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vP,vS,vK;varying float vH;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvS=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));vP=(position+.5)*vS;vK=normal;vH=fract(sin(dot(instanceMatrix[3].xz,vec2(12.98,78.23)))*4375.5);');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vP,vS,vK;varying float vH;float hh(float n){return fract(sin(n*91.7+vH*47.3)*4375.5);}float ln(float d,float w){return 1.-smoothstep(.055,.055+w*1.5,abs(d));}')
        .replace('#include <color_fragment>', '#include <color_fragment>\n{vec3 k=abs(vK);float fc=dot(step(.5,vK),vec3(1.,2.,3.))+dot(step(.5,-vK),vec3(4.,5.,6.));vec2 p=k.x>.5?vP.zy:k.y>.5?vP.xz:vP.xy,z=k.x>.5?vS.zy:k.y>.5?vS.xz:vS.xy,pw=fwidth(p);' +
          'float n=max(2.,floor(z.y/2.6)),row=z.y/n,r=floor(p.y/row),two=floor(r/2.),cut=z.x*(.26+.48*hh(two+fc*7.)),sd=step(cut,p.x),L=ln(p.x-cut,pw.x),lift=row*(r+.5*hh(r+fc*3.+sd*9.));' +
          'float bar=step(.45,hh(r*5.+sd*3.+fc));if(r>.5)L=max(L,ln(p.y-row*r,pw.y)*max(sd,step(1.5,mod(r,2.)+1.)));L=max(L,ln(p.y-lift-row*.3,pw.y)*bar);' +
          'float id=hh(r*3.1+sd*17.+fc*5.+step(lift+row*.3,p.y)*bar*29.);vec3 c=diffuseColor.rgb;float light=step(.3,min(c.r,min(c.g,c.b)));vec3 t=id<.045?vec3(.68,.02,.01):id<.1?vec3(.95,.58,.01):id<.14?vec3(.02,.07,.35):id<.3?c*.84:c;diffuseColor.rgb=mix(mix(c,t,light),vec3(.006),L*light);}');
    }; o.material.needsUpdate = true;
  });

  /* ---- the line of the ride, worked out once. The train follows the exact rail; your seat and the speed follow a
     rounded copy of it, so every climb and drop is one unbroken curve ---- */
  var N = 1440, TAU = 2 * Math.PI, R0 = W.trackR(), y = [], len = [0], v = [], rate = [], eye = [], aim;
  function at(t, ph) { var f = ((ph / TAU) % 1 + 1) % 1 * N, i = Math.floor(f), q = f - i; return t[i % N] * (1 - q) + t[(i + 1) % N] * q; }
  function round(t, w) { /* average over w radians to each side, the middle counting most */
    var n = Math.round(w / TAU * N), o = [], i, j, s, m; for (i = 0; i < N; i++) { for (s = m = 0, j = -n; j <= n; j++) { var k = 1 + Math.cos(Math.PI * j / (n + 1)); s += k * t[(i + j + N) % N]; m += k; } o.push(s / m); } return o;
  }
  for (i = 0; i < N; i++) y.push(W.railY(i / N * TAU));
  for (i = 0; i < N; i++) {
    var rise = y[(i + 1) % N] - y[i], flat = R0 * TAU / N, step = Math.hypot(rise, flat), top = -9; len.push(len[i] + step);
    for (var j = -20; j <= 60; j++) top = Math.max(top, y[(i + j + N) % N]); eye.push(top + 2);       /* clear of the rail under you and just ahead */
    v.push(Math.sqrt(9 + 15 * Math.max(0, 3.4 - y[i]))); rate.push(v[i] * flat / step / R0);           /* gravity decides the speed */
  }
  eye = round(eye, .34); aim = round(y, .42); v = round(v, .4); rate = round(rate, .4);
  function along(ph, d) { /* the angle d further down the rail, measured on the rail itself */
    var f = ((ph / TAU) % 1 + 1) % 1 * N, i = Math.floor(f), s = len[i] + (len[i + 1] - len[i]) * (f - i) + d, turn = Math.floor(s / len[N]); s -= turn * len[N];
    var lo = 0, hi = N; while (hi - lo > 1) { var m = (lo + hi) >> 1; if (len[m] <= s) lo = m; else hi = m; } return (lo + (s - len[lo]) / (len[hi] - len[lo]) + turn * N) / N * TAU;
  }
  var bk = new T.Vector3(), fr = new T.Vector3(); function spot(ph, o) { return o.set(R0 * Math.cos(ph), at(y, ph), R0 * Math.sin(ph)); }

  /* ---- the seat: last in the train, eyes level, leaning into the bend as speed builds ---- */
  var A = new T.PerspectiveCamera(), B = new T.PerspectiveCamera(), tgt = new T.Vector3(), mid = new T.Vector3(0, .2, 0), eu = new T.Euler(0, 0, 0, 'YXZ'), lq = new T.Quaternion(), pull = 0, odd = false;
  /* p: the same values given to W.place, plus speed */
  function seat(p) {
    var R = W.trackR(), a = p.ridePhi, e = p.ride, k = p.trk; all.visible = k > .02 && p.train; all.scale.y = Math.max(.02, k); all.position.y = W.FLOOR * (1 - all.scale.y);
    if (all.visible) {
      F = F || W.frame(a);
      cars.forEach(function (c, i) { /* each car stands on two axles, so it tips over a crest the way a real one does */
        var s = 2.7 + GAP * i; spot(along(a, s - .45), bk); spot(along(a, s + .45), fr); F.t.subVectors(fr, bk).normalize(); F.n.set(0, 1, 0).addScaledVector(F.t, -F.t.y).normalize(); F.s.crossVectors(F.n, F.t);
        mt.makeBasis(F.s, F.n, F.t); mt.setPosition(bk.add(fr).multiplyScalar(.5)); c.matrix.copy(mt);
      });
      gates.forEach(function (g) { g[0].position.set(R * Math.cos(g[1]), 0, R * Math.sin(g[1])); });
    }
    if (e < .0005) return;
    if ((odd = !odd)) W.ren.shadowMap.needsUpdate = false; /* shadows are redrawn every second frame: nobody can tell, and the ride stays smooth */
    var cam = W.cam, ph = Math.max(.0008, p.pol), fast = Math.min(1, Math.max(0, (p.speed - 3) / 7)); pull += (fast - pull) * .06;
    A.position.set(p.dist * Math.sin(ph) * Math.sin(p.az), p.dist * Math.cos(ph) + p.ty, p.dist * Math.sin(ph) * Math.cos(p.az)); A.lookAt(0, p.ty, 0);
    var b = a + 5.6 / R; B.position.set(R * Math.cos(a), at(eye, a), R * Math.sin(a));
    tgt.set(R * Math.cos(b), at(aim, b) + .35, R * Math.sin(b)).lerp(mid, .07); W.frame(a, F); up.set(0, 1, 0).addScaledVector(F.s, .05 + .15 * pull); B.up.copy(up); B.lookAt(tgt);
    eu.set(Math.max(-.5, Math.min(.6, -W.look.pol * .6)), W.look.az, 0); B.quaternion.multiply(lq.setFromEuler(eu));
    cam.position.lerpVectors(A.position, B.position, e); cam.quaternion.slerpQuaternions(A.quaternion, B.quaternion, Math.min(1, e * 1.15)); cam.fov = 26 + ((cam.aspect < 1 ? 76 : 60) + 9 * pull - 26) * e; cam.updateProjectionMatrix();
  }
  seat.speed = function (ph) { return at(v, ph); }; seat.rate = function (ph) { return at(rate, ph); };
  return seat;
};
})();
