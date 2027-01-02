/* 动态背景：WebGL 让山水背景里的瀑布水流向下流动、云雾缓缓飘移。
   加载失败或环境不支持时直接退出，页面上原有的 CSS 背景层照常显示。 */
(function () {
  "use strict";
  var scene = document.querySelector(".bg-scene");
  var host = document.querySelector(".bg-photo");
  if (!scene || !host) return;

  var canvas = document.createElement("canvas");
  var gl = null;
  try {
    var opts = { alpha: false, antialias: false, depth: false, stencil: false, premultipliedAlpha: false, powerPreference: "high-performance" };
    gl = canvas.getContext("webgl", opts) || canvas.getContext("experimental-webgl", opts);
  } catch (e) { gl = null; }
  if (!gl) { console.warn("bg-scene: no webgl"); return; }

  var VERT = [
    "attribute vec2 aPos;",
    "varying vec2 vUv;",
    "void main(){",
    "  vUv = vec2(aPos.x * 0.5 + 0.5, 0.5 - aPos.y * 0.5);",
    "  gl_Position = vec4(aPos, 0.0, 1.0);",
    "}"
  ].join("\n");

  var FRAG = [
    "precision highp float;",
    "varying vec2 vUv;",
    "uniform sampler2D uTex;",
    "uniform vec2 uRes;",
    "uniform float uTime;",
    "uniform vec4 uMap;",
    "",
    "float hash(vec2 p) {",
    "  p = fract(p * vec2(127.1, 311.7));",
    "  p += dot(p, p + 34.23);",
    "  return fract(p.x * p.y);",
    "}",
    "float noise(vec2 p) {",
    "  vec2 i = floor(p);",
    "  vec2 f = fract(p);",
    "  vec2 u = f * f * (3.0 - 2.0 * f);",
    "  float a = hash(i);",
    "  float b = hash(i + vec2(1.0, 0.0));",
    "  float c = hash(i + vec2(0.0, 1.0));",
    "  float d = hash(i + vec2(1.0, 1.0));",
    "  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);",
    "}",
    "float fbm(vec2 p) {",
    "  float v = 0.0;",
    "  float a = 0.5;",
    "  for (int i = 0; i < 4; i++) {",
    "    v += a * noise(p);",
    "    p = p * 2.03 + vec2(11.3, 5.7);",
    "    a *= 0.5;",
    "  }",
    "  return v;",
    "}",
    "",
    "void main() {",
    "  float t = uTime;",
    "  vec2 img = vec2(vUv.x * uMap.x + uMap.z, vUv.y * uMap.y + uMap.w);",
    "",
    "  // 原图亮度（用来判断雾气区域）",
    "  vec3 base0 = texture2D(uTex, clamp(img, 0.002, 0.998)).rgb;",
    "  float lum0 = dot(base0, vec3(0.299, 0.587, 0.114));",
    "  float valley = smoothstep(0.40, 0.66, img.y) * smoothstep(1.02, 0.86, img.y);",
    "  float sky = smoothstep(0.02, 0.14, img.y) * smoothstep(0.42, 0.26, img.y);",
    "  float region = clamp(valley + sky * 0.55, 0.0, 1.0);",
    "  float origFog = smoothstep(0.62, 0.92, lum0);",
    "  float fogMask = region * (0.12 + 0.88 * origFog);",
    "",
    "  // 等比坐标（图片宽高比约 1.75）",
    "  vec2 np = vec2(img.x * 1.75, img.y);",
    "",
    "  // 两层不同速度、方向的流云（只在对焦区域计算）",
    "  float cloudA = 0.0;",
    "  vec2 mistOff = vec2(0.0);",
    "  if (fogMask > 0.002) {",
    "    float n1 = fbm(np * vec2(2.6, 2.4) + vec2(0.0, t * 0.022));",
    "    float n2 = fbm(np * vec2(5.2, 4.8) + vec2(0.0, -t * 0.034) + 31.7);",
    "    float dens = n1 * 0.68 + n2 * 0.40;",
    "    float cloud = smoothstep(0.46, 0.86, dens);",
    "    cloudA = cloud * fogMask * 0.58;",
    "    // 原有雾气随云形变（只推动雾像素，幅度很小）",
    "    mistOff = vec2(0.0, ((n1 - 0.5) * 0.007 + (n2 - 0.5) * 0.006)) * fogMask;",
    "  }",
    "  img += mistOff;",
    "",
    "  // 瀑布：中心线 / 半宽（图片 UV 坐标）",
    "  float cv = clamp((img.y - 0.50) / 0.30, 0.0, 1.0);",
    "  float centerX = mix(0.745, 0.771, cv) + 0.004 * sin(cv * 5.0 + 0.4);",
    "  float halfW = mix(0.015, 0.040, smoothstep(0.0, 0.85, cv));",
    "  float dx = abs(img.x - centerX) / halfW;",
    "  float fall = smoothstep(1.0, 0.50, dx) * smoothstep(0.487, 0.512, img.y) * smoothstep(0.855, 0.80, img.y);",
    "",
    "  // 水流：细长竖流，多层向下滚动（只在瀑布范围内计算）",
    "  float streak = 0.0;",
    "  if (fall > 0.001) {",
    "    float relX = img.x - centerX;",
    "    float accel = 1.0 + 1.1 * smoothstep(0.52, 0.84, img.y);",
    "    float sA = fbm(vec2(relX * 90.0, img.y * 7.0 - t * 1.05 * accel));",
    "    float sB = fbm(vec2(relX * 170.0 + 11.0, img.y * 13.0 - t * 1.70 * accel));",
    "    float sC = fbm(vec2(relX * 34.0 + 3.0, img.y * 3.2 - t * 0.46 * accel));",
    "    streak = smoothstep(0.26, 0.80, sA * 0.40 + sB * 0.32 + sC * 0.38);",
    "  }",
    "",
    "  vec3 col = texture2D(uTex, clamp(img, 0.002, 0.998)).rgb;",
    "",
    "  // 飘动的云雾",
    "  vec3 cloudCol = vec3(0.955, 0.992, 0.985);",
    "  col = mix(col, cloudCol, cloudA);",
    "",
    "  // 瀑布高光与暗缝，形成向下流动的水线",
    "  vec3 waterCol = vec3(0.94, 0.978, 0.988);",
    "  float waterAmt = fall * (0.14 + 0.58 * streak);",
    "  col = mix(col, waterCol, clamp(waterAmt, 0.0, 0.84));",
    "  col *= 1.0 - fall * (1.0 - streak) * 0.20;",
    "",
    "  // 瀑布底部水雾：向上滚动散开",
    "  float mistFall = smoothstep(0.76, 0.83, img.y) * smoothstep(0.93, 0.85, img.y)",
    "       * smoothstep(0.14, 0.02, abs(img.x - 0.762));",
    "  if (mistFall > 0.001) {",
    "    float mistN = fbm(vec2(img.x * 30.0, img.y * 9.0 + t * 0.55));",
    "    col = mix(col, cloudCol, mistFall * (0.14 + 0.22 * mistN));",
    "  }",
    "",
    "  gl_FragColor = vec4(col, 1.0);",
    "}"
  ].join("\n");

  // 触摸设备（手机 / 平板）：降低渲染分辨率、帧率与噪声层数，避免全屏着色器拖慢滚动
  var coarse = !!(window.matchMedia && window.matchMedia("(hover: none) and (pointer: coarse)").matches);
  var fragSrc = FRAG;
  if (coarse) {
    fragSrc = fragSrc
      .replace("for (int i = 0; i < 4; i++)", "for (int i = 0; i < 3; i++)")
      .replace("    float sC = fbm(vec2(relX * 34.0 + 3.0, img.y * 3.2 - t * 0.46 * accel));\n", "")
      .replace("sA * 0.40 + sB * 0.32 + sC * 0.38", "sA * 0.55 + sB * 0.45");
  }

  function compile(type, src) {
    var sh = gl.createShader(type);
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
      console.warn("bg-scene shader:", gl.getShaderInfoLog(sh));
      gl.deleteShader(sh);
      return null;
    }
    return sh;
  }
  var vs = compile(gl.VERTEX_SHADER, VERT);
  var fs = compile(gl.FRAGMENT_SHADER, fragSrc);
  if (!vs || !fs) { console.warn("bg-scene: shader compile failed"); return; }
  var prog = gl.createProgram();
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { console.warn("bg-scene link:", gl.getProgramInfoLog(prog)); return; }
  gl.useProgram(prog);

  var buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  var aPos = gl.getAttribLocation(prog, "aPos");
  gl.enableVertexAttribArray(aPos);
  gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

  var uTex = gl.getUniformLocation(prog, "uTex");
  var uRes = gl.getUniformLocation(prog, "uRes");
  var uTime = gl.getUniformLocation(prog, "uTime");
  var uMap = gl.getUniformLocation(prog, "uMap");

  var tex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);

  var imgW = 2200, imgH = 1257;
  var kx = 1, ky = 1, ox = 0, oy = 0;
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function resize() {
    var w = host.clientWidth, h = host.clientHeight;
    if (!w || !h) return;
    var dpr = Math.min(window.devicePixelRatio || 1, coarse ? 1 : 1.5);
    if (coarse) {
      // 触摸设备按总像素预算限制画布分辨率：强制桌面视口下布局尺寸很大，避免整屏高分辨率重算
      dpr = Math.min(dpr, Math.sqrt(700000 / (w * h)));
    }
    var cw = Math.max(2, Math.round(w * dpr));
    var ch = Math.max(2, Math.round(h * dpr));
    if (canvas.width !== cw || canvas.height !== ch) {
      canvas.width = cw;
      canvas.height = ch;
    }
    gl.viewport(0, 0, cw, ch);
    // 与 CSS 背景一致：cover 铺满 + 水平居中 / 垂直 38% 定位
    var Ac = cw / ch, Ai = imgW / imgH;
    var dw, dh;
    if (Ac > Ai) { dw = cw; dh = cw / Ai; } else { dh = ch; dw = ch * Ai; }
    var dx = (cw - dw) * 0.5, dy = (ch - dh) * 0.38;
    kx = cw / dw; ox = -dx / dw;
    ky = ch / dh; oy = -dy / dh;
  }

  function draw(t) {
    gl.uniform1i(uTex, 0);
    gl.uniform2f(uRes, canvas.width, canvas.height);
    gl.uniform1f(uTime, t);
    gl.uniform4f(uMap, kx, ky, ox, oy);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  var img = new Image();
  img.onload = function () {
    imgW = img.naturalWidth || imgW;
    imgH = img.naturalHeight || imgH;
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
    host.classList.add("gl-ready");
    host.appendChild(canvas);
    scene.classList.add("gl-on");
    resize();

    // 手机地址栏收放会频繁触发 resize，防抖后再重建画布，避免反复清空重分配
    var rzTimer = 0;
    function onResize() {
      clearTimeout(rzTimer);
      rzTimer = setTimeout(function () {
        resize();
        if (reduce) draw(0);
      }, 160);
    }

    if (reduce) {
      draw(0);
      window.addEventListener("resize", onResize);
      return;
    }

    var startTs = performance.now();
    var raf = 0;
    var running = true;
    var last = 0;
    // 触摸设备限帧（约 25fps），水与云移动很慢，肉眼无差别但省电省 GPU
    var minInterval = coarse ? 40 : 0;
    function frame(now) {
      if (!running) return;
      if (now - last >= minInterval) {
        last = now;
        draw(((now - startTs) / 1000) % 3600);
      }
      raf = requestAnimationFrame(frame);
    }
    raf = requestAnimationFrame(frame);
    window.addEventListener("resize", onResize);
    document.addEventListener("visibilitychange", function () {
      if (document.hidden) {
        running = false;
        cancelAnimationFrame(raf);
      } else if (!running) {
        running = true;
        last = 0;
        raf = requestAnimationFrame(frame);
      }
    });
  };
  img.onerror = function () { console.warn("bg-scene: image load failed"); };
  img.src = "assets/images/xianjing-bg.jpg";
})();
