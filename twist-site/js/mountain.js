(function () {
'use strict';
var UI = TwistUI, T = THREE, D = Math.PI / 180, $ = function (i) { return document.getElementById(i); }, HS = 8;
UI.header('The Mountain');
var W = TwistWorld($('gl'), { hs: HS, free: true }), eq = UI.equation($('eq'), 'compact');
/* The jar is to scale: its floor area times the height of its mark is exactly pi squared, in the same units as the dunes. */
var JR = 2.08, AREA = Math.PI * JR * JR, JH = Twist.PI2 * HS / AREA, RIMY = JH + 1.1, BASE = W.FLOOR + .1, JX = 8.7;
var GRAINS = 100000, FLY = .32, REPOSE = .5, SIDE = 5.6, st = { phi: 135 }, cur = { phi: 135 }, res, t = 0, lvl = 0, goal = 0, moved = true, grainsOld = true;

/* a low sun, on this page only: ripples and slopes read by their shadows */
var lid; W.scene.children.forEach(function (o) { if (o.isDirectionalLight) { o.position.set(-13, 11.5, 3); o.intensity = .95; }
  /* where a mountain stood the ground is flat right up to the zero line: a lid cut by the exact curve, not by the grid */
  if (o.isMesh && o.geometry.attributes.fuv) {
    var was = o.material.onBeforeCompile, lidM = o.material.clone(); lidM.polygonOffset = true; lidM.polygonOffsetFactor = lidM.polygonOffsetUnits = -1;
    lidM.onBeforeCompile = function (s) {
      was(s); s.vertexShader = s.vertexShader.replace('#include <beginnormal_vertex>', 'vec3 objectNormal=vec3(0.,1.,0.);').replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed.y=.005;');
      s.fragmentShader = s.fragmentShader.replace('#include <clipping_planes_fragment>', 'if(vF.x*vF.y<0.)discard;');
    };
    lid = new T.Mesh(o.geometry, lidM); lid.frustumCulled = false; lid.receiveShadow = true;
  }
});
W.scene.add(lid);

/* ---- sand: fine grain, wind ripples, and runs of sand that follow the true lines of steepest descent ---- */
var nd = new Uint8Array(64 * 64 * 4), nx = 7; for (var ni = 0; ni < nd.length; ni++) { nx = nx * 48271 % 2147483647; nd[ni] = nx >> 8; }
var nz = new T.DataTexture(nd, 64, 64); nz.wrapS = nz.wrapT = T.RepeatWrapping; nz.minFilter = nz.magFilter = T.LinearFilter; nz.needsUpdate = true; /* soft noise, looked up instead of computed: half the work for the graphics chip */
var sandU = { nz: { value: nz }, cut: { value: new T.Vector4() }, upx: { value: 1 }, run: { value: new T.Vector2() } }, /* cut: wear level, fill level, gold up, gold down. run: strength, clock */
    sandM = new T.MeshStandardMaterial({ roughness: 1, envMapIntensity: .4, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -8 });
sandM.onBeforeCompile = function (s) {
  for (var q in sandU) s.uniforms[q] = sandU[q];
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 mix2;attribute vec2 fuv;varying vec3 vW;varying vec2 vM;varying vec2 vU;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=(modelMatrix*vec4(position,1.)).xyz;vM=mix2;vU=fuv;');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;varying vec2 vM;varying vec2 vU;uniform vec4 cut;uniform float upx;uniform vec2 run;\n' +
    'float h3(vec3 p){p=fract(p*vec3(.1031,.1130,.0973));p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}\n' +
    'uniform sampler2D nz;float vn(vec2 p){vec2 i=floor(p),f=p-i;return texture2D(nz,(i+f*f*(3.-2.*f)+.5)/64.).r;}\n' +
    'float ql(float u){return -.5*u*u-log(abs(1.-u*u)+.004);}')
    .replace('#include <map_fragment>', 'float gold=vM.x,open=step(1.5,vM.y),hf=0.;if(open>.5){hf=vU.x*vU.y/((1.+vU.x*vU.x)*(1.+vU.y*vU.y));if((hf>0.?hf-cut.x-.0012:-hf-cut.y-min(.0012,cut.y))<0.)discard;gold=hf>0.?cut.z:cut.w;}else if(vM.y<.012)discard;\n' +
      'vec3 upv=(viewMatrix*vec4(0.,1.,0.,0.)).xyz;float ny=abs(dot(normalize(vNormal),upv)),steep=1.-smoothstep(.55,.86,ny);\n' +
      /* the grain is always about two pixels wide, however close you get */
      'float px=length(vViewPosition)*upx,lo=log2(.52/px)+1.-open,l0=floor(lo),lf=lo-l0,s0=exp2(l0);float g1=mix(h3(floor(vW*s0)),h3(floor(vW*s0*2.)),lf),g2=h3(floor(vW*s0*.5)+7.);\n' +
      'float big=vn(vW.xz*.9)*.6+vn(vW.xz*2.7+4.)*.4;vec3 red=mix(vec3(.52,.014,.004),vec3(.86,.085,.03),big*.5+.3),yel=mix(vec3(.84,.46,.015),vec3(1.,.70,.08),big*.5+.35);\n' +
      'vec3 sc=mix(red,yel,gold);sc*=1.+(g1-.5)*.62+(g2-.5)*.16*open;sc+=smoothstep(.95,.995,g1)*.2;\n' +
      /* a cut face shows the layers the wind laid down */
      'if(open<.5&&ny<.3){float st=vW.y*5.+.5*vn(vec2(vW.x+vW.z,vW.y)*1.3);sc*=.93+.14*vn(vec2(st*2.6,3.))+.05*sin(st*6.);}\n' +
      /* ql(u)-ql(v) is constant along a line of steepest descent, so these streaks run exactly downhill */
      'if(run.x>.01&&open>.5&&hf>0.){float K=(ql(vU.x)-ql(vU.y))*7.,ff=clamp(1.3-fwidth(K)*1.6,0.,1.);float sk=vn(vec2(K,hf*46.+run.y*5.))*.65+vn(vec2(K*2.7,hf*90.+run.y*8.))*.35;sc*=1.+(sk-.5)*run.x*ff*.95;}\n' +
      'diffuseColor.rgb=sc;')
    .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' +
      /* ripples lie across the wind, fork and fade, and never hold on a steep slope */
      '{vec2 q=vW.xz;float w=q.x*.9+q.y*.43+.62*vn(q*.55)+.2*vn(q*1.7+9.);float ph=w*6.2832/.34,fade=clamp(1.45-px*6.,0.,1.)*open*(1.-steep)*(.35+.65*smoothstep(.25,.7,vn(q*.4+3.)));\n' +
      'float rp=cos(ph+.7*sin(ph));vec3 nw=vec3(.9,0.,.43)*rp*.3*fade;\n' +
      'nw+=vec3(vn(q*1.15+20.)-.5,0.,vn(q*1.15+40.)-.5)*.34*open;nw+=(vec3(g1,g2,h3(floor(vW*s0)+3.))-.5)*(.1+.2*open);normal=normalize(normal+(viewMatrix*vec4(nw,0.)).xyz);}');
};

/* ---- dunes: one height field. Mountains wear down evenly, chasms fill from the bottom, both by exact volume ---- */
var N = 150, V = (N + 1) * (N + 1), RIM = 4 * N, tot = V + 2 * (RIM + 1), P = new Float32Array(tot * 3), Nr = new Float32Array(tot * 3), M2 = new Float32Array(tot * 2), FU = new Float32Array(tot * 2), F0 = new Float32Array(V), GX = new Float32Array(V), GY = new Float32Array(V), wt = new Float32Array(V), ix = [], i, j, k;
for (j = 0; j < N; j++) for (i = 0; i < N; i++) { k = j * (N + 1) + i; ix.push(k, k + 1, k + N + 2, k, k + N + 2, k + N + 1); }
for (i = 0; i < RIM; i++) { k = V + 2 * i; ix.push(k, k + 1, k + 3, k, k + 3, k + 2); }
var rim = []; for (i = 0; i < N; i++) rim.push([i, 0, 1]); for (i = 0; i < N; i++) rim.push([i * (N + 1) + N, 1, 0]); for (i = N; i > 0; i--) rim.push([N * (N + 1) + i, 0, -1]); for (i = N; i > 0; i--) rim.push([i * (N + 1), -1, 0]); rim.push([0, 0, 1]);
var dg = new T.BufferGeometry(); dg.setIndex(ix); dg.setAttribute('position', new T.BufferAttribute(P, 3)); dg.setAttribute('normal', new T.BufferAttribute(Nr, 3)); dg.setAttribute('mix2', new T.BufferAttribute(M2, 2)); dg.setAttribute('fuv', new T.BufferAttribute(FU, 2));
var dune = new T.Mesh(dg, sandM); dune.frustumCulled = false; dune.castShadow = dune.receiveShadow = true; dune.renderOrder = -2; lid.renderOrder = -1; W.scene.add(dune); /* sand first, so the ground under it is never shaded */
var SH = 2.1, gs = [], gd = []; for (i = 0; i <= N; i++) { var q = i / N * 2 - 1; gs.push(Math.sinh(SH * q) / Math.sinh(SH)); gd.push(SH * Math.cosh(SH * q) / Math.sinh(SH) * 2 / N * (i && i < N ? 1 : .5)); }
var BINS = 400, tabU = new Float64Array(BINS + 1), tabD = new Float64Array(BINS + 1);
/* tab[b] = volume of the part of the hill higher than level b, scaled so level 0 is the engine's exact value */
function table(tab, sign, exact) {
  var a = new Float64Array(BINS + 2), w = new Float64Array(BINS + 2), b;
  for (var n = 0; n < V; n++) { var f = F0[n] * sign; if (f <= 0) continue; b = Math.min(BINS, Math.floor(f / .25 * BINS)); a[b] += wt[n]; w[b] += wt[n] * f; }
  var A = 0, S = 0; for (b = BINS; b >= 0; b--) { A += a[b]; S += w[b]; tab[b] = Math.max(0, S - A * b / BINS * .25); }
  var s = tab[0] ? exact / tab[0] : 0; for (b = 0; b <= BINS; b++) tab[b] *= s;
}
function level(tab, vol) { /* height above which exactly vol is left */
  if (vol <= 0) return .25; if (vol >= tab[0]) return 0; var lo = 0, hi = BINS; while (hi - lo > 1) { var m = (lo + hi) >> 1; if (tab[m] > vol) lo = m; else hi = m; }
  return (lo + (tab[lo] - vol) / (tab[lo] - tab[hi] || 1)) / BINS * .25;
}
function survey() {
  /* The sheet you see is the middle of a surface that never ends. In the middle both sides hold the same (mid); what is left over comes from beyond its edges */
  var X = SIDE, Y = SIDE, c = Math.cos(cur.phi * D), s = Math.sin(cur.phi * D), n = 0, mid = Twist.volume(cur.phi * D, Twist.rect(X, Y)).above, v = Twist.whole(cur.phi * D);
  res = { mid: mid, above: mid + Math.max(0, v), below: mid + Math.max(0, -v), total: v };
  for (var j = 0; j <= N; j++) for (var i = 0; i <= N; i++, n++) {
    var x = gs[i] * X, y = gs[j] * Y, u = x * c - y * s, w = x * s + y * c, A = 1 + u * u, B = 1 + w * w, fu = w * (1 - u * u) / (A * A * B), fv = u * (1 - w * w) / (A * B * B);
    P[3 * n] = x; P[3 * n + 2] = -y; F0[n] = u * w / (A * B); FU[2 * n] = u; FU[2 * n + 1] = w; GX[n] = HS * (fu * c + fv * s); GY[n] = HS * (-fu * s + fv * c); wt[n] = gd[i] * X * gd[j] * Y;
  }
  dg.attributes.fuv.needsUpdate = true; table(tabU, 1, mid); table(tabD, -1, mid);
}
var jarLevel = 0;
function settle() {
  var big = Math.max(res.above, res.below), out = Math.min(1, t * (1 + FLY)) * big, inn = Math.max(0, Math.min(1, t * (1 + FLY) - FLY)) * big, extra = res.above - res.below, n;
  var gone = Math.min(res.above, out), filled = Math.min(res.below, inn), c = level(tabU, res.mid - gone), L = level(tabD, filled);
  if (gone >= res.mid) c = 1;
  for (n = 0; n < V; n++) {
    var f = F0[n], y, gx = 0, gy = 0;
    /* just outside the edge of the sand the mesh dips under the floor, so the visible edge is the exact curve and not the grid */
    if (f > 0) { y = f > c * .5 ? (f - c) * HS : 0; if (y) { gx = GX[n]; gy = GY[n]; } }
    else y = -f > L * .5 ? -L * HS : f * HS;
    var l = 1 / Math.sqrt(1 + gx * gx + gy * gy); P[3 * n + 1] = y + .015; Nr[3 * n] = -gx * l; Nr[3 * n + 1] = l; Nr[3 * n + 2] = gy * l; M2[2 * n + 1] = 2;
  }
  sandU.cut.value.set(c, L, 0, 0);
  for (n = 0; n <= RIM; n++) { var r = rim[n], o = r[0], a = V + 2 * n, base = Math.min(0, F0[o] * HS); for (var e = 0; e < 2; e++, a++) { P[3 * a] = P[3 * o]; P[3 * a + 2] = P[3 * o + 2]; P[3 * a + 1] = e ? base : F0[o] > 0 ? Math.max(.015, P[3 * o + 1]) : P[3 * o + 1]; Nr[3 * a] = r[1]; Nr[3 * a + 1] = 0; Nr[3 * a + 2] = r[2]; M2[2 * a + 1] = Math.min(1, F0[o] > 0 ? P[3 * o + 1] - .015 : Math.max(0, -F0[o] - L) * HS); } }
  dg.attributes.position.needsUpdate = dg.attributes.normal.needsUpdate = dg.attributes.mix2.needsUpdate = true;
  /* the jar fills with what red cannot place, or starts full and pays what is missing */
  jarLevel = extra >= 0 ? Math.max(0, inn - res.below) : Twist.PI2 - Math.max(0, out - res.above); if (Math.abs(extra) < .004) jarLevel = 0; heap(jarLevel, extra < 0);
  W.ren.shadowMap.needsUpdate = true;
}

/* ---- jar: round glass, black rings, one tick for each unit of volume and a ring at pi squared ---- */
var jar = new T.Group(), ink = new T.MeshBasicMaterial({ color: W.C.ink }); jar.position.set(JX, BASE, 0); W.scene.add(jar);
(function () {
  function ring(y, w) { var m = new T.Mesh(new T.TorusGeometry(JR + .05, w, 10, 96), ink); m.rotation.x = Math.PI / 2; m.position.y = y; jar.add(m); }
  ring(0, .09); ring(RIMY, .085); ring(JH, .035);
  var foot = new T.Mesh(new T.CylinderGeometry(JR + .05, JR + .05, .05, 96), ink); foot.position.y = -.03; foot.castShadow = true; jar.add(foot);
  for (var i = 1; i < 10; i++) { var a = .98, w = i === 5 ? .5 : .3, m = new T.Mesh(new T.BoxGeometry(w, .035, .03), ink); m.position.set((JR + .06) * Math.cos(a), i * HS / AREA, (JR + .06) * Math.sin(a)); m.rotation.y = Math.PI / 2 - a; jar.add(m); }
  [[T.BackSide, .5, 2], [T.FrontSide, 1, 4]].forEach(function (g) {
    var glass = new T.Mesh(new T.CylinderGeometry(JR + .05, JR + .05, RIMY, 96, 1, true), new T.ShaderMaterial({ side: g[0], transparent: true, depthWrite: false, uniforms: { k: { value: g[1] } },
      vertexShader: 'varying vec3 n,v;void main(){vec4 m=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;v=-m.xyz;gl_Position=projectionMatrix*m;}',
      fragmentShader: 'uniform float k;varying vec3 n,v;void main(){vec3 N=normalize(n);float e=pow(1.-abs(dot(N,normalize(v))),2.4);vec3 c=mix(vec3(.82,.88,.90),vec3(.30,.37,.41),e);float a=(.06+.5*e)*k;' +
        'float hl=(smoothstep(.10,.03,abs(N.x+.60))*.5+smoothstep(.035,.01,abs(N.x+.40))*.32+smoothstep(.03,.01,abs(N.x-.70))*.3)*step(.75,k);gl_FragColor=vec4(mix(c,vec3(1.),hl/(hl+a+.001)),max(a,hl));}' }));
    glass.position.y = RIMY / 2; glass.renderOrder = g[2]; jar.add(glass);
  });
})();
/* the sand in the jar: a cone where it lands, a funnel where it leaves, levelled at the end so the ticks can be read. Each shape holds exactly the volume it is given */
var RN = 26, SG = 80, hn = (RN + 3) * (SG + 1), HP = new Float32Array(hn * 3), HN = new Float32Array(hn * 3), hx = [], hg = new T.BufferGeometry();
for (j = 0; j < RN + 3; j++) for (i = 0; i <= SG; i++) { k = j * (SG + 1) + i; var th0 = i / SG * 2 * Math.PI, rr = Math.min(1, j / RN) * JR; HP[3 * k] = rr * Math.cos(th0); HP[3 * k + 2] = rr * Math.sin(th0); if (j > RN) { HN[3 * k] = Math.cos(th0); HN[3 * k + 2] = Math.sin(th0); } if (i < SG && j < RN + 2 && j !== RN) hx.push(k, k + 1, k + SG + 2, k, k + SG + 2, k + SG + 1); }
hg.setIndex(hx); hg.setAttribute('position', new T.BufferAttribute(HP, 3)); hg.setAttribute('normal', new T.BufferAttribute(HN, 3)); hg.setAttribute('mix2', new T.BufferAttribute(new Float32Array(hn * 2).fill(1), 2)); hg.setAttribute('fuv', new T.BufferAttribute(new Float32Array(hn * 2), 2));
var pile = new T.Mesh(hg, sandM), pileTop = 0, pileVol = 0; pile.frustumCulled = false; pile.castShadow = true; jar.add(pile);
function heap(vol, drain) {
  var e = 1 - lvl, s = REPOSE * e * e * (3 - 2 * e) + .001, q = vol * HS, b, f, i, j, m;
  if (!drain) { /* cone */
    b = q < Math.PI * s * JR * JR * JR / 3 ? Math.cbrt(3 * q * s * s / Math.PI) : (q + 2 * Math.PI * s * JR * JR * JR / 3) / AREA;
    f = function (r) { return Math.max(0, b - s * r); };
  } else { /* funnel */
    f = function (r) { return Math.max(0, Math.min(JH, b + s * r)); };
    var lo = -s * JR, hi = JH; for (i = 0; i < 26; i++) { b = (lo + hi) / 2; m = 0; for (j = 0; j < 80; j++) { var r = (j + .5) / 80 * JR; m += f(r) * r; } if (m * 2 * Math.PI * JR / 80 > q) hi = b; else lo = b; }
  }
  pile.visible = vol > .003; pileTop = f(0); pileVol = 0;
  for (j = 0; j < RN + 3; j++) {
    var R = Math.min(1, j / RN) * JR, y = j === RN + 2 ? 0 : f(R), d = drain ? (y > 0 && y < JH ? s : 0) : (y > 0 ? -s : 0), l = 1 / Math.sqrt(1 + d * d);
    for (i = 0; i <= SG; i++) { var n = 3 * (j * (SG + 1) + i); HP[n + 1] = y + .004; if (j <= RN) { var ca = Math.cos(i / SG * 2 * Math.PI), sa = Math.sin(i / SG * 2 * Math.PI); HN[n] = -d * l * ca; HN[n + 1] = l; HN[n + 2] = -d * l * sa; } }
  }
  for (j = 0; j < 400; j++) { var z = (j + .5) / 400 * JR; pileVol += f(z) * z * 2 * Math.PI * JR / 400 / HS; } /* measured back from the shape, for the tests */
  hg.attributes.position.needsUpdate = hg.attributes.normal.needsUpdate = true;
}

/* ---- the pour: grains slide down the real surface, spill over the zero line, and what is left leaves in one stream ---- */
var g = new T.BufferGeometry(), A = new Float32Array(GRAINS * 3), S = new Float32Array(GRAINS * 4);
g.setAttribute('position', new T.BufferAttribute(A, 3)); g.setAttribute('s', new T.BufferAttribute(S, 4)); /* position: start x, start y, delay. s: end x, end y, kind, random */
var fly = new T.ShaderMaterial({
  uniforms: { t: { value: 0 }, px: { value: 1 }, cut: sandU.cut, cs: { value: new T.Vector2() }, jet: { value: new T.Vector4() } }, /* jet: where the stream meets the sheet, top of the sand in the jar, height of the arc */
  vertexShader: 'attribute vec4 s;uniform float t,px;uniform vec4 cut,jet;uniform vec2 cs;varying vec3 vC;\n' +
    'float surf(vec2 p){float u=p.x*cs.x-p.y*cs.y,v=p.x*cs.y+p.y*cs.x,f=u*v/((1.+u*u)*(1.+v*v));return ' + HS.toFixed(1) + '*(f>0.?max(0.,f-cut.x):max(f,-cut.y));}\n' +
    'void main(){float p=(t*' + (1 + FLY).toFixed(2) + '-position.z)/' + FLY.toFixed(2) + ';if(p<=0.||p>=1.){gl_Position=vec4(2.,2.,2.,1.);gl_PointSize=0.;return;}\n' +
    'float r=s.w,r2=fract(r*57.31),r3=fract(r*191.7),k=s.z;vec3 q;float grow=k<.5?1.:smoothstep(0.,.12,k<1.5?p:1.-p);\n' +
    /* the side path of each grain bends a little, so the flow braids like real sand */
    'vec2 a=position.xy,b=s.xy;\n' +
    'if(k<.5){float e=smoothstep(0.,1.,pow(p,1.35));vec2 d=b-a;vec2 g=mix(a,b,e)+vec2(-d.y,d.x)/(length(d)+.01)*sin(3.1416*p)*(sin(a.y*2.3)*.3+(r-.5)*.3);q=vec3(g.x,surf(g)+.025+.12*r2*abs(sin(p*13.+r*40.))*(1.-p),-g.y);}\n' +
    'else{float h=k<1.5?p:1.-p;vec2 o=k<1.5?a:b,m=vec2(jet.x,jet.y)+vec2(r-.5,r2-.5)*.36;\n' +
      'if(h<.5){float e=pow(h*2.,1.5);vec2 g=mix(o,m,e);q=vec3(g.x,surf(g)+.025+.1*r3*abs(sin(h*22.+r*40.))*(1.-e),-g.y);}\n' +
      'else{float w=h*2.-1.;vec3 c=vec3(m.x,surf(m)+.025,-m.y),z=vec3(' + JX.toFixed(2) + '+(r-.5)*.5,jet.z,(r2-.5)*.5);q=mix(c,z,w);q.y+=4.*w*(1.-w)*jet.w+(r3-.5)*.24*sin(3.1416*w);grow*=1.15;}}\n' +
    'vec3 red=vec3(.90,.27,.17),yel=vec3(.97,.79,.24);vec3 c=k<.5?red:k<1.5?mix(red,yel,smoothstep(0.,.3,p)):yel;vC=c*(.78+.36*r3);vec4 m4=modelViewMatrix*vec4(q,1.);gl_Position=projectionMatrix*m4;gl_PointSize=clamp((.028+.022*r2)*grow*px/-m4.z,1.,2.2+.8*r2);}',
  fragmentShader: 'varying vec3 vC;void main(){vec2 c=gl_PointCoord*2.-1.;if(dot(c,c)>1.)discard;gl_FragColor=vec4(vC,1.);}'
});
var pts = new T.Points(g, fly); pts.frustumCulled = false; W.scene.add(pts);
var seed = 1; function rnd() { seed = (seed * 48271) % 2147483647; return seed / 2147483647; }
function look(tab, f) { var q = Math.min(BINS - 1e-6, f / .25 * BINS), b = Math.floor(q); return tab[b] + (tab[b + 1] - tab[b]) * (q - b); }
/* one list of grains for the hills, one for the holes. Every grain leaves or lands at the moment the level passes its own height */
function sample(sign, tab, exact, big) {
  var L = [], v = [SIDE, SIDE], c = Math.cos(cur.phi * D), s = Math.sin(cur.phi * D), tot = 0, n, acc = rnd(), per;
  for (n = 0; n < V; n++) if (F0[n] * sign > 0) tot += wt[n] * F0[n] * sign; per = GRAINS * exact / big / (tot || 1);
  for (n = 0; n < V; n++) {
    var f0 = F0[n] * sign; if (f0 <= 0) continue; acc += wt[n] * f0 * per;
    for (; acc >= 1; acc--) {
      var i = n % (N + 1), j = (n - i) / (N + 1), x = Math.sinh(SH * Math.max(-1, Math.min(1, (i + rnd() - .5) / N * 2 - 1))) / Math.sinh(SH) * v[0], y = Math.sinh(SH * Math.max(-1, Math.min(1, (j + rnd() - .5) / N * 2 - 1))) / Math.sinh(SH) * v[1], f = sign * Twist.height(x * c - y * s, x * s + y * c);
      if (f <= 0) { x = gs[i] * v[0]; y = gs[j] * v[1]; f = f0; }
      var o = look(tab, f * rnd()); L.push([x, y, (sign > 0 ? tab[0] - o : o) / big]);
    }
  }
  return L;
}
function grains() {
  grainsOld = false; seed = 11; var big = Math.max(res.above, res.below), both = Math.min(res.above, res.below) / big, BK = 260, U = [], H = [], n = 0, i, b;
  for (i = 0; i <= BK; i++) { U.push([]); H.push([]); }
  sample(1, tabU, res.mid, big).forEach(function (p) { U[Math.floor(p[2] * BK)].push(p); }); sample(-1, tabD, res.mid, big).forEach(function (p) { H[Math.floor(p[2] * BK)].push(p); });
  function put(p, q, delay, kind) { if (n >= GRAINS) return; A[3 * n] = p[0]; A[3 * n + 1] = p[1]; A[3 * n + 2] = delay; S[4 * n] = q[0]; S[4 * n + 1] = q[1]; S[4 * n + 2] = kind; S[4 * n + 3] = rnd(); n++; }
  function byY(p, q) { return p[1] - q[1]; }
  for (b = 0; b <= BK; b++) {
    var u = U[b], h = H[b]; u.sort(byY); h.sort(byY); /* neighbours travel together */
    if (h.length) for (i = 0; i < u.length; i++) put(u[i], h[Math.floor(i * h.length / u.length)], u[i][2], 0);
  }
  /* then the rest: from beyond the red edges into the jar, or from the jar out past the blue edges */
  var sign = res.total > 0 ? 1 : -1, c = Math.cos(cur.phi * D), s = Math.sin(cur.phi * D);
  for (i = Math.round(GRAINS * (1 - both)); i > 0;) {
    var e = Math.floor(rnd() * 4), w = (rnd() * 2 - 1) * SIDE, d = SIDE + (e ? 6 : .7) * Math.pow(rnd(), 1.4), p = e === 0 ? [d, w] : e === 1 ? [-d, w] : e === 2 ? [w, d] : [w, -d];
    if (sign * Twist.height(p[0] * c - p[1] * s, p[0] * s + p[1] * c) > 0) { put(p, p, both + (1 - both) * rnd(), sign > 0 ? 1 : 2); i--; }
  }
  g.setDrawRange(0, n); g.attributes.position.needsUpdate = g.attributes.s.needsUpdate = true;
}
/* the arc is just high enough to clear the rim of the jar */
function aim() {
  var lx = 3.4, y1 = BASE + pileTop, w = (JX - JR - lx) / (JX - lx), y0 = 0;
  fly.uniforms.cs.value.set(Math.cos(cur.phi * D), Math.sin(cur.phi * D)); fly.uniforms.jet.value.set(lx, 0, y1, Math.max(1.5, (BASE + RIMY + .45 - (y0 + (y1 - y0) * w)) / (4 * w * (1 - w))));
}

function words() {
  var v = res.total, d = Math.abs(v), done = lvl >= 1;
  $('say').textContent = d < .02 ? (done ? 'At this angle the two sides match. Turn it, and something is left.' : 'At this angle the two sides are equal.') :
    v > 0 ? (done ? UI.num(d) + ' of sand had nowhere to go.' : 'More mountain than chasm.') : (done ? 'The chasms were short by ' + UI.num(d) + '. The jar paid it.' : 'More chasm than mountain. The jar starts full.');
  $('ansL').textContent = v < -.02 ? 'Short by this much' : 'Left over'; $('ans').textContent = UI.num(v);
}
var pour = $('pour');
function setGoal(x) { clearTimeout(first); goal = x; pour.textContent = x ? 'Put it back' : 'Pour the sand'; }
pour.onclick = function () { setGoal(goal ? 0 : 1); if (UI.calm) { t = lvl = goal; moved = true; } };
function back() { t = lvl = 0; setGoal(0); moved = grainsOld = true; }
var a = UI.slider($('turn'), { label: 'Turn', glyph: 'turn', min: 0, max: 360, step: 1, fmt: function (v) { return Math.round(v) + '°'; }, on: function (v) { st.phi = v; back(); } });
a.set(st.phi);
/* the first pour starts by itself, once */
var first = UI.calm ? 0 : setTimeout(function () { setGoal(1); }, 1800);

W.ren.compile(W.scene, W.cam); /* get the stream ready now, so the first pour starts without a hitch */
var V3 = new T.Vector3(), said = '';
/* labels sit on the right-hand edge of the jar, from wherever you look */
function at(y) { V3.setFromMatrixColumn(W.cam.matrixWorld, 0).multiplyScalar(JR + .3); V3.x += JX; V3.y += BASE + y; V3.project(W.cam); return [(V3.x + 1) / 2 * W.w + 2, (1 - V3.y) / 2 * W.h - 12]; }
function tag(id, y, py) { var p = at(y), el = $(id); if (py !== undefined) p[1] = py; el.style.transform = 'translate(' + Math.min(p[0], W.w - el.offsetWidth - 4).toFixed(1) + 'px,' + p[1].toFixed(1) + 'px)'; return p[1]; }
W.run(function (dt, force) {
  var mv = W.lookStep(dt) || force, f = UI.calm ? 1 : 1 - Math.exp(-dt * 12), q;
  for (q in st) { var d = st[q] - cur[q]; if (d) { cur[q] = Math.abs(d) < 5e-3 ? st[q] : cur[q] + d * f; moved = grainsOld = true; } }
  if (moved || !res) { survey(); eq({ phi: cur.phi * D, X: Infinity, Y: Infinity, total: res.total }); mv = true; }
  if (t !== goal && cur.phi === st.phi) { if (grainsOld) grains(); t = Math.max(0, Math.min(1, t + (goal ? dt / 9 : -dt / 2.8))); moved = true; sandU.run.value.y += goal ? dt : -dt * 3; }
  /* the last grain is down: the heap levels itself */
  if (t < 1) lvl = 0; else if (lvl < 1) { lvl = Math.min(1, lvl + dt / 1.1); moved = true; }
  if (moved) { sandU.run.value.x = Math.min(1, t * 14, (1 - t) * 14); settle(); aim(); moved = false; mv = true; }
  if (!mv) return false;
  var asp = W.w / W.h, small = asp < 1.1;
  W.place({ phi: cur.phi * D, X: SIDE, Y: SIDE, h: 1, below: 1, az: -.38 + W.look.az, pol: Math.max(.05, Math.min(1.5, 1.12 + W.look.pol)), dist: Math.max(35, 41 / asp) * W.look.zoom, ty: -.4, ox: small ? -.12 : -.065, oy: small ? .05 : .02 });
  sandU.upx.value = 2 * Math.tan(W.cam.fov * D / 2) / (W.h * W.ren.getPixelRatio()); fly.uniforms.t.value = t; pts.visible = t > 0 && t < 1; fly.uniforms.px.value = W.h * W.ren.getPixelRatio() / (2 * Math.tan(W.cam.fov * D / 2));
  var key = (lvl >= 1) + res.total.toFixed(2); if (key !== said) { said = key; words(); }
  W.cam.updateMatrixWorld(); var y1 = tag('mark', JH), low = jarLevel * HS / AREA, y2 = Math.max(y1 + 26, at(low)[1]);
  $('lvl').hidden = jarLevel < .02 || Math.abs(low - JH) < .01; $('lvl').textContent = UI.num(jarLevel); tag('lvl', low, y2);
  return true;
});
window.twistSand = { state: function () { return { t: t, lvl: lvl, jar: jarLevel, pile: pileVol, grains: g.drawRange.count, total: res.total, above: res.above, below: res.below }; } };
})();
