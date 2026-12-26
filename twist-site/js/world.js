/* The 3D world shared by every page: surface, light, dial, roller-coaster track, city. */
(function () {
'use strict';
var T = THREE, PI = Math.PI, HS = 13, N = 128, FLOOR = -3.7, R0 = 8.9, TH = 3.3 / Twist.PI2;
T.ColorManagement.legacyMode = false;
var C = { white: 0xfafaf8, red: 0xd6210f, blue: 0x1a4a9f, yellow: 0xf9c80e, ink: 0x111214, grey: 0xe3e6e7 };

/* soft boxes baked into an environment map */
function studio(ren, scene) {
  var s = new T.Scene(); s.background = new T.Color(0xc9cdd1);
  function box(x, y, z, w, h, i) { var m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(i, i, i), side: 2 })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); }
  box(-3, 12, 3, 9, 5, 2.3); box(-12, 6, 6, 5, 12, 2.6); box(13, 4, -4, 4, 12, 1.6); box(0, -10, 0, 30, 30, .55);
  var p = new T.PMREMGenerator(ren); scene.environment = p.fromScene(s, .03).texture; p.dispose();
}

/* Mondrian panes in the function's own coordinates. The two thick lines are where f is exactly zero. */
var I = 99, PANES = [ // x0,y0,x1,y1, 0 white 1 red 2 blue 3 grey
  [0,0,2.9,2.2,1],[2.9,0,I,1.25,0],[2.9,1.25,I,3.7,0],[0,2.2,1.5,I,0],[1.5,2.2,2.9,5,3],[1.5,5,2.9,I,0],[2.9,3.7,I,I,0],
  [-2.3,-3,0,0,1],[-I,-1.6,-2.3,0,0],[-4.6,-3,-2.3,-1.6,3],[-I,-3,-4.6,-1.6,0],[-1.2,-I,0,-3,0],[-I,-I,-1.2,-3,0],
  [-2.8,0,0,2.7,2],[-I,0,-2.8,1.1,0],[-I,1.1,-2.8,2.7,0],[-1.3,2.7,0,I,0],[-4.3,2.7,-1.3,I,0],[-I,2.7,-4.3,I,3],
  [0,-2.3,2.4,0,2],[2.4,-1.3,I,0,0],[2.4,-4.4,I,-1.3,0],[0,-4.4,2.4,-2.3,0],[0,-I,3.6,-4.4,0],[3.6,-I,I,-4.4,3]];
function pattern(mat) {
  mat.onBeforeCompile = function (s) {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 fuv;varying vec2 vF;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvF=fuv;');
    var f = function (n) { return n.toFixed(2); }, col = ['vec3(.8,.8,.785)', 'vec3(.6,.012,.004)', 'vec3(.0105,.068,.347)', 'vec3(.58,.6,.61)'];
    /* one quadrant at a time: a pixel tests about six panes, not twenty-five */
    var q = { pp: '', nn: '', np: '', pn: '' };
    PANES.forEach(function (p) {
      q[(p[2] > 0 ? 'p' : 'n') + (p[3] > 0 ? 'p' : 'n')] += 'if(vF.x>=' + f(p[0]) + '&&vF.x<' + f(p[2]) + '&&vF.y>=' + f(p[1]) + '&&vF.y<' + f(p[3]) + '){pc=' + col[p[4]] +
        ';d=min(vF-vec2(' + f(p[0]) + ',' + f(p[1]) + '),vec2(' + f(p[2]) + ',' + f(p[3]) + ')-vF);}\n';
    });
    var body = 'vec3 pc=vec3(.8);vec2 d=vec2(9.);vec2 fw=fwidth(vF)*.75+1e-4;\nif(vF.x>=0.){if(vF.y>=0.){' + q.pp + '}else{' + q.pn + '}}else{if(vF.y>=0.){' + q.np + '}else{' + q.nn + '}}\n' +
      'vec2 a=1.-smoothstep(vec2(.065)-fw,vec2(.065)+fw,d);vec2 z=1.-smoothstep(vec2(.125)-fw,vec2(.125)+fw,abs(vF));\n' +
      'diffuseColor.rgb=mix(pc,vec3(.001),max(max(a.x,a.y),max(z.x,z.y)));\n';
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vF;').replace('#include <map_fragment>', body);
  };
}

function World(canvas, opt) {
  opt = opt || {};
  var ren = new T.WebGLRenderer({ canvas: canvas, antialias: true, alpha: true });
  ren.outputEncoding = T.sRGBEncoding; ren.shadowMap.enabled = true; ren.shadowMap.type = T.VSMShadowMap; ren.shadowMap.autoUpdate = false;
  var scene = new T.Scene(), cam = new T.PerspectiveCamera(26, 1, .1, 260);
  studio(ren, scene);
  scene.fog = new T.Fog(C.white, 900, 1000);
  var sun = new T.DirectionalLight(0xffffff, .62); sun.position.set(-9, 17, 8); sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024); sun.shadow.radius = 6; sun.shadow.blurSamples = 10; sun.shadow.bias = -.0008; sun.shadow.normalBias = .05;
  var sc = sun.shadow.camera; sc.left = sc.bottom = -20; sc.right = sc.top = 20; sc.near = 1; sc.far = 50; scene.add(sun);
  var floor = new T.Mesh(new T.PlaneGeometry(90, 90), new T.ShadowMaterial({ opacity: .2 }));
  floor.rotation.x = -PI / 2; floor.position.y = FLOOR; floor.receiveShadow = true; scene.add(floor);

  /* ---- surface ---- */
  var cnt = (N + 1) * (N + 1), geo = new T.BufferGeometry(), pos = new Float32Array(cnt * 3), nor = new Float32Array(cnt * 3), fuv = new Float32Array(cnt * 2), idx = [], i, j;
  for (j = 0; j < N; j++) for (i = 0; i < N; i++) { var q0 = j * (N + 1) + i; idx.push(q0, q0 + 1, q0 + N + 2, q0, q0 + N + 2, q0 + N + 1); }
  geo.setIndex(idx); geo.setAttribute('position', new T.BufferAttribute(pos, 3)); geo.setAttribute('normal', new T.BufferAttribute(nor, 3)); geo.setAttribute('fuv', new T.BufferAttribute(fuv, 2));
  var mat = new T.MeshStandardMaterial({ roughness: .36, envMapIntensity: .66, side: T.DoubleSide }); pattern(mat);
  var sheet = new T.Mesh(geo, mat); sheet.castShadow = sheet.receiveShadow = true; sheet.frustumCulled = false; scene.add(sheet);
  var M = 4 * N, eg = new T.BufferGeometry(), ep = new Float32Array((M + 1) * 6), ei = [];
  for (i = 0; i < M; i++) ei.push(2 * i, 2 * i + 1, 2 * i + 3, 2 * i, 2 * i + 3, 2 * i + 2);
  eg.setIndex(ei); eg.setAttribute('position', new T.BufferAttribute(ep, 3));
  var edge = new T.Mesh(eg, new T.MeshBasicMaterial({ color: C.ink, side: 2 })); edge.frustumCulled = false; edge.castShadow = true; scene.add(edge);
  var rim = [];
  for (i = 0; i < N; i++) rim.push(i);
  for (i = 0; i < N; i++) rim.push(i * (N + 1) + N);
  for (i = N; i > 0; i--) rim.push(N * (N + 1) + i);
  for (i = N; i > 0; i--) rim.push(i * (N + 1));
  /* unit grid, denser near the middle; gx,gy for boxes, (gr,ga) for any outline r(angle) */
  var gs = [], gr = new Float32Array(cnt), gc = new Float32Array(cnt), gn = new Float32Array(cnt), ga = new Float32Array(cnt), k = 0;
  for (i = 0; i <= N; i++) { var t = i / N * 2 - 1; gs.push(Math.sinh(2.1 * t) / Math.sinh(2.1)); }
  for (j = 0; j <= N; j++) for (i = 0; i <= N; i++, k++) {
    var gx = i / N * 2 - 1, gy = j / N * 2 - 1, m = Math.max(Math.abs(gx), Math.abs(gy)), an = m ? Math.atan2(gy, gx) : 0;
    gr[k] = Math.sinh(2.1 * m) / Math.sinh(2.1); ga[k] = an; gc[k] = Math.cos(an); gn[k] = Math.sin(an);
  }
  var last = '';
  /* o: phi, X, Y | r(angle), h (0..1), hs (height scale), below (keep only the part under zero) */
  function shape(o) {
    var key = [o.phi, o.X, o.Y, o.h, o.rKey || '', o.below || 0].join(); if (key === last) return; last = key;
    var c = Math.cos(o.phi), s = Math.sin(o.phi), H = (opt.hs || HS) * o.h, k = 0;
    for (var j = 0; j <= N; j++) for (var i = 0; i <= N; i++, k++) {
      var x, y;
      if (o.r) { var R = gr[k] * o.r(ga[k]); x = R * gc[k]; y = R * gn[k]; } else { x = gs[i] * o.X; y = gs[j] * o.Y; }
      var u = x * c - y * s, v = x * s + y * c, A = 1 + u * u, B = 1 + v * v, f = u * v / (A * B), fx = 0, fy = 0;
      var flat = o.below && f > 0; if (!flat || f < .08) { /* close to the zero line the true slope is kept, so the shading has no teeth */ var fu = v * (1 - u * u) / (A * A * B), fv = u * (1 - v * v) / (A * B * B); fx = H * (fu * c + fv * s); fy = H * (-fu * s + fv * c); }
      var l = 1 / Math.sqrt(1 + fx * fx + fy * fy);
      pos[3 * k] = x; pos[3 * k + 1] = flat ? 0 : H * f; pos[3 * k + 2] = -y; nor[3 * k] = -fx * l; nor[3 * k + 1] = l; nor[3 * k + 2] = fy * l; fuv[2 * k] = u; fuv[2 * k + 1] = v;
    }
    for (i = 0; i <= M; i++) { var r = rim[i % M] * 3; for (var q = 0; q < 2; q++) { ep[6 * i + 3 * q] = pos[r]; ep[6 * i + 3 * q + 1] = pos[r + 1] - q * .2; ep[6 * i + 3 * q + 2] = pos[r + 2]; } }
    geo.attributes.position.needsUpdate = geo.attributes.normal.needsUpdate = geo.attributes.fuv.needsUpdate = eg.attributes.position.needsUpdate = true;
    ren.shadowMap.needsUpdate = true;
  }

  /* ---- dial on the floor ---- */
  var dial = new T.Group(); dial.position.y = FLOOR + .05; scene.add(dial);
  var inkM = new T.MeshBasicMaterial({ color: C.ink });
  var ringM = new T.Mesh(new T.TorusGeometry(R0, .035, 8, 200), inkM); ringM.rotation.x = PI / 2; dial.add(ringM);
  for (i = 0; i < 24; i++) { var a = i * PI / 12, big = i % 3 === 0, tk = new T.Mesh(new T.BoxGeometry(big ? .75 : .32, .05, big ? .1 : .05), inkM); tk.position.set(R0 * Math.cos(a), 0, R0 * Math.sin(a)); tk.rotation.y = -a; dial.add(tk); }
  var ball = new T.Mesh(new T.SphereGeometry(.42, 32, 24), new T.MeshStandardMaterial({ color: C.yellow, roughness: .25, envMapIntensity: .9 })); ball.castShadow = true; scene.add(ball);

  /* ---- roller-coaster: the height of the rail at angle a is the volume computed at angle a ---- */
  var TS = 480, track = new T.Group(), VT = new Float32Array(TS + 1), railG = [], TP = { R: R0, key: '' }; track.visible = false; scene.add(track);
  for (i = 0; i < 2; i++) {
    var g = new T.BufferGeometry(), RS = 6, ix = [];
    for (j = 0; j < TS; j++) for (k = 0; k < RS; k++) { var b0 = j * RS + k, b1 = j * RS + (k + 1) % RS; ix.push(b0, b0 + RS, b1, b1, b0 + RS, b1 + RS); }
    g.setIndex(ix); g.setAttribute('position', new T.BufferAttribute(new Float32Array((TS + 1) * RS * 3), 3)); railG.push(g);
    var rm = new T.Mesh(g, inkM); rm.frustumCulled = false; track.add(rm);
  }
  var TIES = 160, POSTS = 36, ties = new T.InstancedMesh(new T.BoxGeometry(.2, .07, .86), new T.MeshStandardMaterial({ roughness: .5, envMapIntensity: .7 }), TIES),
      posts = new T.InstancedMesh(new T.CylinderGeometry(.045, .045, 1, 6), inkM, POSTS);
  ties.frustumCulled = posts.frustumCulled = false; track.add(ties); track.add(posts);
  function railY(ph) { var f = ((ph / (2 * PI)) % 1 + 1) % 1 * TS, i = Math.floor(f), t = f - i; return (VT[i] * (1 - t) + VT[(i + 1) % TS] * t) * TH; }
  function smoothY(ph, w) { for (var i = -4, s = 0; i <= 4; i++) s += railY(ph + w * i / 4); return s / 9; }
  function frame(ph, F) {
    F = F || { p: new T.Vector3(), t: new T.Vector3(), n: new T.Vector3(), s: new T.Vector3() };
    var e = .012, R = TP.R; F.p.set(R * Math.cos(ph), railY(ph), R * Math.sin(ph));
    F.t.set(R * (Math.cos(ph + e) - Math.cos(ph - e)), railY(ph + e) - railY(ph - e), R * (Math.sin(ph + e) - Math.sin(ph - e))).normalize();
    F.n.set(0, 1, 0).addScaledVector(F.t, -F.t.y).normalize(); F.s.crossVectors(F.t, F.n); return F;
  }
  function setTrack(X, Y, R) {
    var key = [X.toFixed(3), Y.toFixed(3), R.toFixed(2)].join(); if (key === TP.key) return; TP.key = key; TP.R = R;
    var Q = TS / 4, i, k, poly = Twist.rect(X, Y);
    for (i = 0; i <= Q / 2; i++) { var v = Twist.volume(i / TS * 2 * PI, poly).total; [i, Q - i].forEach(function (n) { VT[n] = VT[n + 2 * Q] = v; VT[(n + Q) % TS] = VT[(n + 3 * Q) % TS] = -v; }); }
    VT[0] = VT[Q] = VT[2 * Q] = VT[3 * Q] = 0; VT[TS] = VT[0];
    var F = frame(0), p = new T.Vector3(), mt = new T.Matrix4(), col = new T.Color(), red = new T.Color(C.red), blue = new T.Color(C.blue), grey = new T.Color(0x8d9296);
    railG.forEach(function (g, w) {
      var P = g.attributes.position.array, o = 0;
      for (i = 0; i <= TS; i++) { frame(i / TS * 2 * PI, F); for (k = 0; k < 6; k++) { var a = k / 6 * 2 * PI; p.copy(F.p).addScaledVector(F.s, (w ? .3 : -.3) + .055 * Math.cos(a)).addScaledVector(F.n, .055 * Math.sin(a)); P[o++] = p.x; P[o++] = p.y; P[o++] = p.z; } }
      g.attributes.position.needsUpdate = true;
    });
    for (i = 0; i < TIES; i++) { var ph = (i + .5) / TIES * 2 * PI, y; frame(ph, F); p.copy(F.p).addScaledVector(F.n, -.09); mt.makeBasis(F.t, F.n, F.s); mt.setPosition(p); ties.setMatrixAt(i, mt); y = railY(ph); ties.setColorAt(i, Math.abs(y) < .02 ? grey : y > 0 ? red : blue); }
    for (i = 0; i < POSTS; i++) { ph = i / POSTS * 2 * PI; y = railY(ph) - .12; var h = Math.max(.01, y - FLOOR); mt.makeScale(1, h, 1); mt.setPosition(R * Math.cos(ph), FLOOR + h / 2, R * Math.sin(ph)); posts.setMatrixAt(i, mt); }
    ties.instanceMatrix.needsUpdate = ties.instanceColor.needsUpdate = posts.instanceMatrix.needsUpdate = true;
  }

  /* ---- the city you ride through. It folds flat into the floor when the camera leaves the ride ---- */
  var city = null;
  function buildCity() {
    city = new T.Group(); city.position.y = FLOOR; scene.add(city);
    var seed = 7, rnd = function () { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }, B = [], n = 0;
    while (B.length < 46 && n++ < 900) {
      var a = rnd() * 2 * PI, r = 14.5 + rnd() * 30, w = 1.6 + rnd() * 4.6, d = 1.6 + rnd() * 4.6, h = .6 + Math.pow(rnd(), 1.7) * (3 + (r - 12) * .5), x = Math.round(r * Math.cos(a)), z = Math.round(r * Math.sin(a));
      if (Math.hypot(Math.max(0, Math.abs(x) - w / 2), Math.max(0, Math.abs(z) - d / 2)) < 11.8 || B.some(function (o) { return Math.abs(o[0] - x) < (o[2] + w) / 2 + .7 && Math.abs(o[1] - z) < (o[3] + d) / 2 + .7; })) continue;
      B.push([x, z, w, d, h]);
    }
    var box = new T.BoxGeometry(1, 1, 1), im = new T.InstancedMesh(box, new T.MeshStandardMaterial({ roughness: .7, envMapIntensity: .75 }), B.length), ol = new T.InstancedMesh(box, new T.MeshBasicMaterial({ color: C.ink, side: T.BackSide }), B.length), mt = new T.Matrix4(),
      pal = [C.white, C.white, C.red, C.white, C.grey, C.white, C.blue, C.white, C.white, C.yellow, C.grey, C.white, C.white, C.ink];
    B.forEach(function (b, i) {
      mt.makeScale(b[2], b[4], b[3]); mt.setPosition(b[0], b[4] / 2, b[1]); im.setMatrixAt(i, mt); im.setColorAt(i, new T.Color(pal[i % pal.length]));
      mt.makeScale(b[2] + .26, b[4] + .13, b[3] + .26); mt.setPosition(b[0], b[4] / 2 + .065, b[1]); ol.setMatrixAt(i, mt);
    });
    im.frustumCulled = ol.frustumCulled = false; city.add(im); city.add(ol);
    [[-31, 1], [-20, 1], [-12.4, 1], [12.4, 1], [18, 1], [30, 1], [-28, 0], [-17, 0], [-12.4, 0], [12.4, 0], [22, 0], [33, 0]].forEach(function (l, i) {
      var m = new T.Mesh(new T.BoxGeometry(l[1] ? .22 : 100, .02, l[1] ? 100 : .22), inkM); m.position.set(l[1] ? l[0] : 0, .01, l[1] ? 0 : l[0]); city.add(m);
    });
  }
  if (opt.city) buildCity();

  /* ---- camera ---- */
  var A = new T.PerspectiveCamera(), Bc = new T.PerspectiveCamera(), F = frame(0), tgt = new T.Vector3(), mid = new T.Vector3(0, .2, 0), up = new T.Vector3();
  var W = { ren: ren, scene: scene, cam: cam, ball: ball, HS: opt.hs || HS, FLOOR: FLOOR, C: C, q: 1, w: 1, h: 1, setTrack: setTrack, railY: railY, frame: frame, trackR: function () { return TP.R; }, TH: TH };
  W.size = function () {
    var p = canvas.parentNode; W.w = p.clientWidth; W.h = p.clientHeight;
    ren.setPixelRatio(Math.min(devicePixelRatio, 1.6) * W.q); ren.setSize(W.w, W.h, false); cam.aspect = W.w / W.h; cam.updateProjectionMatrix();
  };
  /* p: phi X Y r h below | az pol dist ty | dial trk city ride ridePhi ox oy ballMode */
  W.place = function (p) {
    shape(p);
    var ph = Math.max(.0008, p.pol);
    A.position.set(p.dist * Math.sin(ph) * Math.sin(p.az), p.dist * Math.cos(ph) + p.ty, p.dist * Math.sin(ph) * Math.cos(p.az)); A.up.set(0, 1, 0); A.lookAt(0, p.ty, 0);
    var ride = p.ride || 0;
    if (ride > .0005) {
      /* the seat follows an averaged height, so the hills are felt but the horizon stays calm */
      var a = p.ridePhi, R1 = TP.R + .1, b = a + 5 / TP.R;
      Bc.position.set(R1 * Math.cos(a), Math.max(smoothY(a, .3) + 1.25, railY(a) + .85, railY(a + .1) + .6), R1 * Math.sin(a));
      tgt.set(TP.R * Math.cos(b), smoothY(b, .35) + .25, TP.R * Math.sin(b)).lerp(mid, .2);
      frame(a, F); up.set(0, 1, 0).addScaledVector(F.s, .1); Bc.up.copy(up); Bc.lookAt(tgt);
      var e = ride;
      cam.position.lerpVectors(A.position, Bc.position, e); cam.quaternion.slerpQuaternions(A.quaternion, Bc.quaternion, Math.min(1, e * 1.15)); cam.fov = 26 + ((cam.aspect < 1 ? 78 : 64) - 26) * e;
    } else { cam.position.copy(A.position); cam.quaternion.copy(A.quaternion); cam.fov = 26; }
    if (p.ox || p.oy) cam.setViewOffset(W.w, W.h, -W.w * (p.ox || 0), -W.h * (p.oy || 0), W.w, W.h); else { cam.clearViewOffset(); cam.updateProjectionMatrix(); }
    scene.fog.near = ride > .3 ? 22 : 900; scene.fog.far = ride > .3 ? 22 + 34 / Math.max(.3, ride) : 1000;
    dial.visible = (p.dial || 0) > .02; dial.scale.setScalar(Math.max(.02, p.dial || 0));
    track.visible = (p.trk || 0) > .02; track.scale.y = Math.max(.02, p.trk || 0); track.position.y = FLOOR * (1 - track.scale.y);
    ball.visible = !!p.ball; if (p.ball === 'rail') { var R = TP.R; ball.position.set(R * Math.cos(p.phi), railY(p.phi) * track.scale.y + track.position.y + .45, R * Math.sin(p.phi)); } else ball.position.set(R0 * Math.cos(p.phi), FLOOR + .47, R0 * Math.sin(p.phi));
    if (city) { city.visible = p.city > .01; city.scale.y = Math.max(.01, p.city); }
  };
  W.render = function () { ren.render(scene, cam); };

  /* Run step(dt) every frame while the canvas is on screen; draw only when step says something moved.
     If the machine cannot keep up, moving frames get softer; the frame you stop on is always sharp. */
  W.run = function (step) {
    var vis = true, was = false, lastT = 0, slow = 0, keep = 0, force = true;
    function setQ(q) { W.q = q; W.size(); }
    new IntersectionObserver(function (e) { vis = e[0].isIntersecting; force = true; }).observe(canvas.parentNode);
    new ResizeObserver(function () { W.size(); force = true; }).observe(canvas.parentNode);
    (function tick(t) {
      requestAnimationFrame(tick); var raw = t - lastT, dt = Math.min(.05, raw / 1000 || 0); lastT = t;
      if (!vis || document.hidden) return;
      var moving = step(dt, force) || force;
      if (!moving) { if (was) { was = false; if (W.q < 1) { keep = W.q; setQ(1); W.render(); } } return; }
      force = false;
      if (!was) { was = true; slow = 0; if (keep) { setQ(keep); keep = 0; } }
      else if (raw > 24 && raw < 400) { if (++slow > 6 && W.q > .6) { setQ(Math.max(.6, W.q * .85)); slow = 0; } }
      else if (slow) slow--;
      W.render();
    })(0);
    W.kick = function () { force = true; };
  };
  /* drag to look around; the page adds W.look to its own camera */
  W.look = { az: 0, pol: 0, zoom: 1, taz: 0, tpol: 0, tz: 1, on: true };
  (function () {
    var L = W.look, dn = null;
    canvas.addEventListener('pointerdown', function (e) { if (!L.on) return; dn = [e.clientX, e.clientY]; canvas.setPointerCapture(e.pointerId); });
    canvas.addEventListener('pointerup', function () { dn = null; }); canvas.addEventListener('pointercancel', function () { dn = null; });
    canvas.addEventListener('pointermove', function (e) { if (!dn) return; L.taz -= (e.clientX - dn[0]) * .007; if (e.pointerType !== 'touch' || opt.free) L.tpol -= (e.clientY - dn[1]) * .005; L.tpol = Math.max(-1.5, Math.min(1.5, L.tpol)); dn = [e.clientX, e.clientY]; });
    if (opt.free) canvas.addEventListener('wheel', function (e) { e.preventDefault(); L.tz = Math.max(.35, Math.min(1.8, L.tz * Math.exp(e.deltaY * .0012))); }, { passive: false });
    canvas.addEventListener('keydown', function (e) {
      var d = { ArrowLeft: [.12, 0], ArrowRight: [-.12, 0], ArrowUp: [0, -.08], ArrowDown: [0, .08] }[e.key];
      if (d) { L.taz += d[0]; L.tpol = Math.max(-1.5, Math.min(1.5, L.tpol + d[1])); e.preventDefault(); } else if (opt.free && (e.key === '+' || e.key === '=' || e.key === '-')) { L.tz = Math.max(.35, Math.min(1.8, L.tz * (e.key === '-' ? 1.12 : .89))); e.preventDefault(); }
    });
    W.lookStep = function (dt) { var f = 1 - Math.exp(-dt * 7), d = Math.abs(L.taz - L.az) + Math.abs(L.tpol - L.pol) + Math.abs(L.tz - L.zoom); L.az += (L.taz - L.az) * f; L.pol += (L.tpol - L.pol) * f; L.zoom += (L.tz - L.zoom) * f; return d > 4e-4; };
  })();
  return W;
}
window.TwistWorld = World; window.TwistStudio = studio;
})();
