/* Decorative globe behind the top of the page. Plain WebGL, no library.
   Dots are land. Lines run from Dhaka to the study destinations and to Petaling Jaya.
   If WebGL is missing the page simply keeps its plain background. */
(function () {
  'use strict';
  var stage = document.getElementById('stage'), cv = document.getElementById('globe');
  if (!stage || !cv) return;
  var gl = cv.getContext('webgl', { alpha: true, antialias: true, premultipliedAlpha: true });
  if (!gl) return;
  var LAND = 'AAAAAAAAAAAAAABACAgBASEhJASMhJAEEBJCFkLICAkpASkgJIQEhJATEjBCBkDMARgqIQNgbAAMhIADMDIADsTYgRkYIkdm4ghcmLFDM/OkruXckZl1M9Ni5lnMWplNc0iYWkt7aW8t7aWltbS3ltby1lpaS0traWktraWltbSUttbW2lpaSltraS3td9b+3tv73ytv5/3t/P2Vt/L3V97u21t5+2tv5e2trN2/t/L2V97O31tZu29v5e+tnN2/t/J2Vt7K31uZOy8j5e+sjJS/kzJyTk7K3VmZOTen5eaMrJybkzJzRk7LzQn5OTenZeaMvJybk7JzRk7PzQn5OXMnZeeMnJybE/Jzbk7PzAn5OTMnZufM3JyZE/Nzbk7PzRm5PTcn5+fc3J6bk3J7bk7Pz6m5OTcn5+bUnJ6b03Jzbk7Pz6m5OTen5+bcnJ6b03Nybk7Ozak5PTen5uTcnJyTU3Nzbk7Pzam5OSen5+TcnJ6bU3N7bk7Nyam5PTen5ubcnJ6TU3Nzbk7Pyak5PTen5uTcnJqTU3Mybk7Pyak5NSen5uTcjJqbUzM6bk7Nybk5NTenZmTcnJ6TEzNqbk7NybgZNSenZsScjJ6TMzNqTk7M6DgZOaenZtScjJhTMzJ6Tk7MqBgZOaenZtScjJhRczJyTk/MqBgZMafm5FScnJhTcXJiRk3IqTg5MaPm5OSMnJhTcXJiRk3IiTk5NafmxOSMmpBTMWJiTs2IiTk5MadixMSMmhATMXJiTs2JyTk5IadixMSMmhKTc3JCTs3IiRk1ISdjxNSMmpLRc3JKTsyIqRkxIaNnxNSMmBFTM3JCRs+IqRk1IaNn5JSMnhFTM2JCTs+IKRk9IaJmxISMnhFTM3pCRs2IKRk9IaZmxISMmhBTMmpCRs2IKRk1IaZk9JSMmhNTMmpCTs2pKRk1IaZk1JSMmhNTMmpCTMmpKRk1Iabk1JScmlJTcmpKTMmpKTk1JabklJScklJTckpKTMmpKTk1J6bkFJSYklJSMkpKTMkpKTk1p6TklJSYklNSckpKSckpKDE1p6TklJSaklNSMmpKSckpKDElpaTklJSSklNSYipKSckpKDU1paRkFJSSklNSYipKSckpKDUlpaREFJSSklNQagpOScEpKCUFpaRkFJSSglNQaipKSYEpKSUFpaRUFJSSAlNSSgpKSckoKSUFp6TUlJSSAlNSSgpKSamoKSUFpqSUFJSSAlNSSgpISamgKSUFpqaUFJCSQkNCSgpISamhICUFpqSUFJCaQkFSSgpMSampIDUFhoSUFJCSQkFASgoMCSkpIDWFhqSUVJCSQkFAaqoMCSkpICWFgqCUVBCSUkFAaioMCSmpICWVgoDUFBASUlNASgoPAakpICSFgoDUFBACUlNASAoNAakpICSlgoDUFBYCUlNASAoFAakpIASlooCQFBICUlNAKAoBAaEpKASlhIDQFBICUlNAKAoBAaEpJASkhIBQFBICUlNACEoBAaEoLASkpIBQFBICQlFYCEoJAaEoJASkoIAQFBICQlBICEgJAaEoJASEgIAQlBICQlFICEhBBaEoJASEgJAQlAICQlFICEgBASEoJASEhLAQkAIKQlFICAgJBSGgJRSEgLIQkJKKQlFJCAgJBSEgJRSEgpIQEBIKQkBJKAgJRaEgJQWEgLJQEBIKQkFJKAgBBaEgJBWEgpJQEBIKQkBLKAgBZaEgJRSEgJJQEAIKQkBJKAgBZaEgJRSEgJJQFAKKQkBIKAgBJaEgBBSEgJJQEAIKQkFIKggAJaEoBBSEgJJQEAAKQkEJKggAJamoABSEgoJQEAAKQlEBKggBBaEgABQEggJUEAAKUlEBKAgABaEgABSEogJUEAAKUkEBKAhEBaAgABSEogJQEAAKUEEBKAhEBaAgABSEogJQEIgKUEEAKApFBaAgABWAogJQEIgKUEEAKAhFBaAoEBWgggJQEIoKUFEAKgBFBaAgEBWgggBQAIoKUEEgKgAFBaAgEBWgggBUAIoKQEEgKgJFBaAAFBWggkJUAAoKQEEgKkJFBaAAFBWggkJUAAqKQAEgKkAFhaAAFBShgkJUBIqKQAEpKkAFhaAAFBShIkJQBIqKQAEpKEIFxaAAFBSBAkJQBIqKQQEpKEIFhKAAFBSBAkJQAAqKQQE5KAIFhKCAFBSDAkJQgAqIQQEpKAIFhKAAHBSDAlJQAAqIQQEpKAIFhKAAFBSjAlJQhAqIQQEpKEIFhKAAFBCjAlJQhAoIQQEoKEYFpKAIFBCjAlJQBAoIQQEoIAQFpKAAFBCDAlBQBAoIQQEoIgQFpKAAFBCDAlBUAApIQQEoIAQFoKAAFBCDAlBQCApIQQEoIAQFoKAAFBCCAlBACApAQQEoIAQFoKAAFJCCAlBACApAQREoIAQFoKAAFIGCAlBACIpAQQEoIgUFoIAQFIWCIlBACApAQQEoAgUFoIAQFIGCIlBECgpAAQEoCgUFoIAQFICCIlAECgpAESEoCgVFoIgUFICiIlAUCgpAESEoAgVFoIgUFIAiAlAUCopktaWtv/39///////3tvSEDo5AUSkoAkVEoCgUFIAiAlAEiohAUSgoAkUEoCgUFIGiElAEiohAUSgoAkUEoAgUEYGiEFAEiohAUSggAkUEoAgUEYGiEFAEiohAESgiAkUBoAgUEYGiUEQEiohAESgiAkUhqAgUEYEiUEQEigJQESgiAkUhqAgUEaEiUEQEigJQESgiAkWgiAgUBaEiUEQEigJQESgiQkWgiAgUBaEiUEQEikJRESgCQkWgiAgUBaEiUASEikARESgKQkWgCAgUBaMiUASEikARECgKQkWgCAgUgSIiUASEikARECgCQkSgCAgUgSIgUASEikARECgCRkSgCAgVgSIgUASEiEARECgCRUSgCAgVgSIgUASMiEARECoCRUCgCAgRgSIgUASMiEARECoCRUCgCBgRgSIgUASIgEARECICRUCgCBgRgSIgUASKgEARECICRUCgCBABgSIgRASKgEARMAICRUCgCBABgQIgRASKgEARMAICBUCACBABgQIgBAQKgAABIAICBUCICBQAgQJABAQKgAABIAICBUAICBQAAQJAAAQIgBARIAACBIAACBAAAQBAAAQIgAAAIAACBIAACBAAAQBAAAQIAAEAIAACAIAACBAAAQBAAAQIAAEAIAACAIAACBAAAwBAAAQAAAEAIAAAAIBACBAAAgBAAAQAAAEAIAAAAIBAAAAAAgBAAAAAAIEAAAAEAIAAAAAAAgAAAAAAAIEAAAAEAIAAAAAAAgAAAAgAAAEAAAAEAgAACAAAAgAAAAgAAAAQAAAEAAAAEAAAAgAAAAgEAAAQAAAEAAAAEAgAAAAAAAgAAAAgEAAEAAAAEAgAAAAAAAgAAAAgEAAAAAAAEAAAAAAgAAAAAAAgAAAAAAAAEAAAAEAAAAAAAAAgAAAAAAAAEAAAAEAAAAAAAAAgAAAAgAAAAAAAAEAAAAAAAABgAAAAgAAAAAAAAEAAAAAAAQAAAAAAgAAAAAAAAEAAAAAAAQAAAAAEgAAAAAAAAAAAAAAAAQAAAAAAAAAAAAAAAAAAAAAAAQAAAAAAgAAAAAAAAAAAAAAAAQAAAAAAgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA', N = 24000, RAD = Math.PI / 180;
  var still = matchMedia('(prefers-reduced-motion: reduce)');

  function xyz(lon, lat) { var a = lon * RAD, b = lat * RAD; return [Math.cos(b) * Math.sin(a), Math.sin(b), Math.cos(b) * Math.cos(a)]; }

  /* land dots: a bit per point of an even spiral over the sphere */
  var bits = atob(LAND), dots = [], g = Math.PI * (3 - Math.sqrt(5));
  for (var i = 0; i < N; i++) if (bits.charCodeAt(i >> 3) >> (i & 7) & 1) {
    var p = xyz(i * g / RAD % 360, Math.asin(1 - 2 * (i + .5) / N) / RAD); dots.push(p[0], p[1], p[2]);
  }

  /* routes: x, y, z, position along the line, kind (1 = Dhaka to Petaling Jaya) */
  var DHAKA = [90.4, 23.8], PJ = [101.6, 3.1], arcs = [];
  var ends = [PJ, [-1.5, 52.5], [-79, 44], [134, -25], [-90, 39], [10, 49]];
  ends.forEach(function (e, k) {
    var a = xyz(DHAKA[0], DHAKA[1]), b = xyz(e[0], e[1]), w = Math.acos(a[0] * b[0] + a[1] * b[1] + a[2] * b[2]), n = k ? 420 : 320;
    for (var i = 0; i <= n; i++) {
      var t = i / n, s = Math.sin((1 - t) * w) / Math.sin(w), u = Math.sin(t * w) / Math.sin(w), h = 1 + Math.sin(Math.PI * t) * w * .16;
      arcs.push((a[0] * s + b[0] * u) * h, (a[1] * s + b[1] * u) * h, (a[2] * s + b[2] * u) * h, t, k ? 0 : 1);
    }
  });

  function program(vs, fs) {
    var p = gl.createProgram();
    [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]].forEach(function (x) { var s = gl.createShader(x[0]); gl.shaderSource(s, 'precision highp float;' + x[1]); gl.compileShader(s); gl.attachShader(p, s); });
    gl.linkProgram(p); return p;
  }
  var VIEW = 'uniform mat3 R;uniform vec2 C;uniform vec2 V;uniform float S;uniform float K;const float D=3.4;vec4 place(vec3 q,out float z){vec3 p=R*q;z=p.z;vec2 s=C+p.xy*S*D/(D-p.z);return vec4(s/V*2.,0.,1.);}';
  var ball = program('attribute vec2 a;uniform vec2 V;varying vec2 v;void main(){v=a*V*.5;gl_Position=vec4(a,0.,1.);}',
    'varying vec2 v;uniform vec2 C;uniform float S;uniform float A;void main(){float r=S*1.0463;vec2 d=(v-C)/r;float l=length(d);vec3 sun=normalize(vec3(-.55,.62,.55));' +
    'if(l<1.){vec3 n=vec3(d,sqrt(1.-l*l));float k=max(dot(n,sun),0.);float rim=pow(1.-n.z,3.);vec3 c=mix(vec3(.030,.135,.160),vec3(.085,.330,.365),k)+vec3(.30,.55,.56)*rim*(.12+.75*k);float e=smoothstep(1.,1.-1.6/r,l);gl_FragColor=vec4(c,1.)*e*A;}' +
    'else{float k=.35+.65*max(dot(normalize(vec3(d,.2)),sun),0.);float a=exp(-(l-1.)*13.)*.34*k*A;gl_FragColor=vec4(vec3(.42,.72,.74)*a,a*.6);}}');
  var land = program('attribute vec3 a;varying float f;' + VIEW + 'void main(){float z;gl_Position=place(a,z);f=smoothstep(.12,.75,z);vec3 p=R*a;f*=.42+.58*max(dot(p,normalize(vec3(-.55,.62,.55))),0.);gl_PointSize=K*S*.0125*(.55+.45*z);}',
    'varying float f;uniform float A;void main(){float d=length(gl_PointCoord-.5);float a=smoothstep(.5,.32,d)*f*A;gl_FragColor=vec4(vec3(.945,.953,.93)*a,a);}');
  var line = program('attribute vec3 a;attribute vec2 b;varying vec3 f;' + VIEW + 'void main(){float z;gl_Position=place(a,z);float o=smoothstep(-.12,.2,z);f=vec3(o,b);gl_PointSize=K*mix(2.1,3.6,b.y);}',
    'varying vec3 f;uniform float A;uniform float T;uniform vec2 G;void main(){float d=length(gl_PointCoord-.5);float s=smoothstep(.5,.25,d);float show=f.z>.5?G.y:G.x;float on=step(f.y,show);float q=fract(f.y-T);float pulse=smoothstep(.86,1.,q);float a=s*f.x*on*A*(f.z>.5?1.:(.34+.66*pulse));vec3 c=f.z>.5?mix(vec3(1.,.415,.24),vec3(1.,.9,.82),pulse):vec3(.74,.88,.88);gl_FragColor=vec4(c*a,a);}');

  function buf(d) { var b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(d), gl.STATIC_DRAW); return b; }
  var quad = buf([-1, -1, 1, -1, -1, 1, 1, 1]), bDots = buf(dots), bArcs = buf(arcs);
  function use(p, b, list, stride) {
    gl.useProgram(p); gl.bindBuffer(gl.ARRAY_BUFFER, b);
    for (var i = 0; i < 2; i++) gl.disableVertexAttribArray(i);
    list.forEach(function (x) { var l = gl.getAttribLocation(p, x[0]); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, x[1], gl.FLOAT, false, stride * 4, x[2] * 4); });
  }

  /* camera stops: longitude, latitude, radius, centre x, centre y, routes drawn, main route drawn, brightness.
     Sizes are parts of the screen height; the narrow set is for phones. */
  var WIDE = [[84, 14, .43, 0, .02, 0, 0, .8], [62, 34, .42, .25, -.03, 1, 0, 1], [94, 13, .98, .27, -.02, 1, 1, 1]];
  var SLIM = [[84, 14, .30, 0, -.10, 0, 0, .85], [62, 34, .25, 0, .2, 1, .0, 1], [96, 13, .52, 0, .2, 1, 1, 1]];
  var W = 0, H = 0, dpr = 1, mx = 0, my = 0, cur = null, time = 0, seen = true, raf = 0, last = 0;
  var labels = [].slice.call(document.querySelectorAll('#stage .pin'));

  function size() {
    dpr = Math.min(devicePixelRatio || 1, 2); W = cv.clientWidth; H = cv.clientHeight;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); gl.viewport(0, 0, cv.width, cv.height); wake();
  }
  function goal() {
    var stops = [].slice.call(stage.querySelectorAll('[data-stop]')), set = W < 820 ? SLIM : WIDE, mid = innerHeight / 2, at = 0;
    var c = stops.map(function (e) { var r = e.getBoundingClientRect(); return r.top + r.height / 2; });
    for (var i = 0; i < c.length - 1; i++) if (c[i] <= mid) at = i + Math.min(1, Math.max(0, (mid - c[i]) / (c[i + 1] - c[i])));
    at = Math.min(at, set.length - 1); var k = Math.min(Math.floor(at), set.length - 2), t = at - k; t = t * t * (3 - 2 * t);
    return set[k].map(function (v, j) { return v + (set[k + 1][j] - v) * t; });
  }
  function draw(now) {
    raf = 0; var dt = Math.min(50, now - last || 16); last = now;
    var to = goal(), calm = still.matches;
    if (!cur || calm) cur = to.slice(); else for (var i = 0; i < to.length; i++) cur[i] += (to[i] - cur[i]) * (1 - Math.exp(-dt / 170));
    if (!calm) time += dt;
    var lon = (cur[0] + (calm ? 0 : Math.sin(time / 9000) * 7 * (1 - cur[6]) + mx * 4)) * RAD, lat = (cur[1] - (calm ? 0 : my * 3)) * RAD;
    var a = Math.cos(lon), b = Math.sin(lon), c = Math.cos(lat), d = Math.sin(lat);
    var R = [a, -b * d, b * c, 0, c, d, -b, -a * d, a * c], S = cur[2] * H * dpr, C = [cur[3] * W * dpr, cur[4] * H * dpr], V = [cv.width, cv.height];
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    [[ball, quad, [['a', 2, 0]], 2, gl.TRIANGLE_STRIP, 4], [land, bDots, [['a', 3, 0]], 3, gl.POINTS, dots.length / 3], [line, bArcs, [['a', 3, 0], ['b', 2, 3]], 5, gl.POINTS, arcs.length / 5]].forEach(function (x) {
      use(x[0], x[1], x[2], x[3]); var u = function (n) { return gl.getUniformLocation(x[0], n); };
      gl.uniformMatrix3fv(u('R'), false, R); gl.uniform2fv(u('C'), C); gl.uniform2fv(u('V'), V); gl.uniform1f(u('S'), S); gl.uniform1f(u('K'), x[0] === land ? 1 : dpr); gl.uniform1f(u('A'), cur[7]); gl.uniform1f(u('T'), calm ? .5 : time / 4200 % 1); gl.uniform2f(u('G'), cur[5], cur[6]);
      gl.drawArrays(x[4], 0, x[5]);
    });
    labels.forEach(function (el) {
      var q = xyz(+el.dataset.lon, +el.dataset.lat), x = R[0] * q[0] + R[3] * q[1] + R[6] * q[2], y = R[1] * q[0] + R[4] * q[1] + R[7] * q[2], z = R[2] * q[0] + R[5] * q[1] + R[8] * q[2], s = cur[2] * H * 3.4 / (3.4 - z);
      var near = el.dataset.near ? cur[6] : Math.min(cur[5], 1 - cur[6]);
      el.style.opacity = z > .1 ? Math.max(0, near * 2 - 1) : 0;
      el.classList.toggle('flip', W / 2 + cur[3] * W + x * s > W - el.firstElementChild.offsetWidth - 26);
      el.style.transform = 'translate(' + (W / 2 + cur[3] * W + x * s).toFixed(1) + 'px,' + (H / 2 - cur[4] * H - y * s).toFixed(1) + 'px)';
    });
    if (!calm && seen && !document.hidden) wake();
  }
  function wake() { if (!raf && seen) raf = requestAnimationFrame(draw); }

  new IntersectionObserver(function (e) { seen = e[0].isIntersecting; wake(); }).observe(stage);
  addEventListener('scroll', wake, { passive: true }); addEventListener('resize', size); document.addEventListener('visibilitychange', wake);
  if (matchMedia('(hover:hover) and (pointer:fine)').matches) addEventListener('pointermove', function (e) { mx = e.clientX / innerWidth - .5; my = e.clientY / innerHeight - .5; }, { passive: true });
  cv.addEventListener('webglcontextlost', function () { cv.style.display = 'none'; seen = false; });
  size();
})();
