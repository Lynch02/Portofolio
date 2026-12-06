import { useEffect, useRef } from "react";

const VERTEX_SHADER = `#version 300 es
in vec2 a_position;
void main() {
  gl_Position = vec4(a_position, 0.0, 1.0);
}
`;

const FRAGMENT_SHADER = `#version 300 es
precision highp float;

uniform vec2 u_resolution;
uniform float u_dpr;
uniform float u_time;
uniform float u_scrollY;
uniform float u_lightMix;
uniform float u_angle;
uniform float u_detail;
uniform float u_fill;
uniform float u_lineWidth;
uniform float u_warp;
uniform float u_lines;
uniform float u_scale;
uniform vec3 u_darkBg;
uniform vec3 u_darkLine;
uniform vec3 u_darkFill;
uniform float u_darkLineAlpha;
uniform vec3 u_lightBg;
uniform vec3 u_lightLine;
uniform vec3 u_lightFill;
uniform float u_lightLineAlpha;
uniform vec2 u_mouse;
uniform vec2 u_mouseNorm;
uniform float u_mouseActive;

out vec4 outColor;

vec3 mod289(vec3 x) {
  return x - floor(x * (1.0 / 289.0)) * 289.0;
}

vec2 mod289(vec2 x) {
  return x - floor(x * (1.0 / 289.0)) * 289.0;
}

vec3 permute(vec3 x) {
  return mod289(((x * 34.0) + 1.0) * x);
}

float snoise(vec2 v) {
  const vec4 C = vec4(
    0.211324865405187,
    0.366025403784439,
    -0.577350269189626,
    0.024390243902439
  );
  vec2 i = floor(v + dot(v, C.yy));
  vec2 x0 = v - i + dot(i, C.xx);
  vec2 i1 = (x0.x > x0.y) ? vec2(1.0, 0.0) : vec2(0.0, 1.0);
  vec4 x12 = x0.xyxy + C.xxzz;
  x12.xy -= i1;

  i = mod289(i);
  vec3 p = permute(
    permute(i.y + vec3(0.0, i1.y, 1.0)) + i.x + vec3(0.0, i1.x, 1.0)
  );

  vec3 m = max(
    0.5 - vec3(dot(x0, x0), dot(x12.xy, x12.xy), dot(x12.zw, x12.zw)),
    0.0
  );
  m = m * m;
  m = m * m;

  vec3 x = 2.0 * fract(p * C.www) - 1.0;
  vec3 h = abs(x) - 0.5;
  vec3 ox = floor(x + 0.5);
  vec3 a0 = x - ox;

  m *= 1.79284291400159 - 0.85373472095314 * (a0 * a0 + h * h);

  vec3 g;
  g.x = a0.x * x0.x + h.x * x0.y;
  g.yz = a0.yz * x12.xz + h.yz * x12.yw;
  return 130.0 * dot(m, g);
}

float terrain(vec2 p) {
  if (u_warp > 0.001) {
    vec2 q = vec2(
      snoise(p * 1.15 + vec2(3.1, 1.7)),
      snoise(p * 1.15 + vec2(7.7, 5.2))
    );
    p += q * (u_warp * 0.65);
  }

  float n = snoise(p);
  float weight = 1.0;

  if (u_detail > 0.001) {
    float amp1 = 0.5 * u_detail;
    float amp2 = 0.25 * u_detail;
    n += amp1 * snoise(p * 2.07 + vec2(11.3, 4.1));
    n += amp2 * snoise(p * 4.19 + vec2(2.9, 17.6));
    weight += amp1 + amp2;
  }

  return clamp((n / weight) * 0.5 + 0.5, 0.0, 1.0);
}

void main() {
  float unit = max(1.0, 420.0 * u_dpr * u_scale);
  vec2 docFrag = vec2(gl_FragCoord.x, gl_FragCoord.y - u_scrollY * u_dpr);
  vec2 p = (docFrag - 0.5 * u_resolution) / unit;

  float c = cos(u_angle);
  float s = sin(u_angle);
  p = mat2(c, -s, s, c) * p;
  p += vec2(u_time * 0.018, u_time * 0.01);
  p += mat2(c, -s, s, c) * (u_mouseNorm * 0.16);

  float h = terrain(p);

  if (u_mouseActive > 0.001) {
    vec2 delta = (gl_FragCoord.xy - u_mouse) / (190.0 * u_dpr * u_scale);
    float dist2 = dot(delta, delta);
    float hill = exp(-dist2 * 1.35) * 0.34 * u_mouseActive;
    h = clamp(h + hill, 0.0, 1.0);
  }

  float v = h * u_lines;
  float df = max(fwidth(v), 1e-4);

  float f = fract(v);
  float distPx = min(f, 1.0 - f) / df;

  float nearestLevel = floor(v + 0.5);
  float isMajor = 1.0 - step(0.5, mod(nearestLevel, 5.0));

  float pxWidth = max(0.35, u_lineWidth * u_dpr * (1.0 + 0.35 * isMajor));
  float lineMask = 1.0 - smoothstep(pxWidth * 0.5 - 0.75, pxWidth * 0.5 + 0.75, distPx);

  float band = floor(v) / u_lines;
  float t = clamp(u_lightMix, 0.0, 1.0);
  vec3 bgCol = mix(u_darkBg, u_lightBg, t);
  vec3 fillCol = mix(u_darkFill, u_lightFill, t);
  vec3 lineCol = mix(u_darkLine, u_lightLine, t);
  float lineAlpha = mix(u_darkLineAlpha, u_lightLineAlpha, t);

  float fillMix = clamp(u_fill, 0.0, 1.0) * band * 0.12;
  float strokeMix = clamp(lineMask * lineAlpha * (1.0 + 0.55 * isMajor), 0.0, 1.0);

  vec3 color = mix(bgCol, fillCol, fillMix);
  color = mix(color, lineCol, strokeMix);

  outColor = vec4(color, 1.0);
}
`;

function hexToRgb(hex) {
  const clean = hex.replace("#", "").trim();
  const full =
    clean.length === 3
      ? clean
          .split("")
          .map((ch) => ch + ch)
          .join("")
      : clean;
  const num = Number.parseInt(full, 16);
  if (Number.isNaN(num)) return [1, 1, 1];
  return [((num >> 16) & 255) / 255, ((num >> 8) & 255) / 255, (num & 255) / 255];
}

function compileShader(gl, type, source) {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

function drawCanvas2DFallback(canvas, opts) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const { width, height } = canvas;
  const {
    dpr,
    angle,
    lineWidth,
    fill,
    lines,
    bgColor,
    lineColor,
    lineAlpha,
    offsetX = 0,
    offsetY = 0,
  } = opts;

  ctx.globalAlpha = 1;
  ctx.fillStyle = bgColor;
  ctx.fillRect(0, 0, width, height);

  ctx.save();
  ctx.translate(width / 2 + offsetX, height / 2 + offsetY);
  ctx.rotate((angle * Math.PI) / 180);

  const span = Math.hypot(width, height) * 1.25;
  const step = Math.max(36 * dpr, span / Math.max(6, lines));

  if (fill > 0) {
    ctx.fillStyle = lineColor;
    ctx.globalAlpha = fill * 0.05;
    ctx.fillRect(-span / 2, -span / 2, span, span);
  }

  ctx.strokeStyle = lineColor;
  ctx.lineWidth = Math.max(0.5, lineWidth * dpr);

  for (let y = -span / 2; y <= span / 2; y += step) {
    const index = Math.round((y + span / 2) / step);
    ctx.globalAlpha = index % 5 === 0 ? lineAlpha * 1.5 : lineAlpha;
    ctx.beginPath();
    for (let x = -span / 2; x <= span / 2; x += 24 * dpr) {
      const wave =
        Math.sin(x * 0.004 + y * 0.003) * 26 * dpr +
        Math.cos(x * 0.002 - y * 0.004) * 18 * dpr;
      if (x === -span / 2) ctx.moveTo(x, y + wave);
      else ctx.lineTo(x, y + wave);
    }
    ctx.stroke();
  }

  ctx.restore();
}

export function Topography({
  className = "",
  style,
  angle = 0,
  detail = 0.35,
  fill = 0.14,
  lineWidth = 0.75,
  warp = 0,
  lines = 12,
  scale = 1,
  variant = "dark",
  mixRef,
  scrollYRef,
  darkBgColor = "#02060f",
  darkLineColor = "#ffffff",
  darkFillColor = "#ffffff",
  darkLineAlpha = 0.13,
  lightBgColor = "#f6f8fb",
  lightLineColor = "#000000",
  lightFillColor = "#000000",
  lightLineAlpha = 0.14,
  animate = true,
  interactive = true,
  children,
}) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;

    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const isMobileViewport = window.matchMedia("(max-width: 760px)").matches;
    const hasFinePointer = window.matchMedia("(pointer: fine)").matches;
    const shouldAnimate = animate && !prefersReducedMotion;
    const allowMouse = interactive && hasFinePointer && !prefersReducedMotion;

    const gl = canvas.getContext("webgl2", {
      alpha: false,
      antialias: false,
      depth: false,
      stencil: false,
      preserveDrawingBuffer: true,
    });

    const getDpr = () => (isMobileViewport ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    let dpr = getDpr();
    const pointer = {
      targetX: 0,
      targetY: 0,
      targetNormX: 0,
      targetNormY: 0,
      targetActive: 0,
      curX: 0,
      curY: 0,
      curNormX: 0,
      curNormY: 0,
      curActive: 0,
      clientX: -1,
      clientY: -1,
      hasMoved: false,
    };

    const getMix = () => {
      if (mixRef) return Math.min(1, Math.max(0, mixRef.current || 0));
      return variant === "light" ? 1 : 0;
    };

    const getScrollY = () => {
      if (scrollYRef) return scrollYRef.current || 0;
      return window.scrollY || 0;
    };

    const resizeCanvas = () => {
      dpr = getDpr();
      const rect = canvas.getBoundingClientRect();
      const targetW = Math.max(1, Math.round(rect.width * dpr));
      const targetH = Math.max(1, Math.round(rect.height * dpr));
      const sizeChanged = canvas.width !== targetW || canvas.height !== targetH;
      if (sizeChanged) {
        canvas.width = targetW;
        canvas.height = targetH;
      }
      if (!gl) {
        const isLight = getMix() >= 0.5;
        drawCanvas2DFallback(canvas, {
          dpr,
          angle,
          lineWidth,
          fill,
          lines,
          bgColor: isLight ? lightBgColor : darkBgColor,
          lineColor: isLight ? lightLineColor : darkLineColor,
          lineAlpha: isLight ? lightLineAlpha : darkLineAlpha,
          offsetX: pointer.curNormX * 24 * dpr,
          offsetY: -pointer.curNormY * 24 * dpr - getScrollY() * dpr,
        });
      }
      return sizeChanged;
    };

    resizeCanvas();

    const syncPointerTarget = () => {
      if (!allowMouse || !pointer.hasMoved) return;
      const rect = canvas.getBoundingClientRect();
      pointer.targetX = (pointer.clientX - rect.left) * dpr;
      pointer.targetY = (rect.height - (pointer.clientY - rect.top)) * dpr;
      const vw = Math.max(1, window.innerWidth);
      const vh = Math.max(1, window.innerHeight);
      pointer.targetNormX = (pointer.clientX / vw - 0.5) * 2;
      pointer.targetNormY = -(pointer.clientY / vh - 0.5) * 2;
      pointer.targetActive = 1;
    };

    const onPointerMove = (event) => {
      if (!allowMouse) return;
      pointer.clientX = event.clientX;
      pointer.clientY = event.clientY;
      pointer.hasMoved = true;
      syncPointerTarget();
    };

    const onPointerLeave = () => {
      pointer.targetActive = 0;
      pointer.targetNormX = 0;
      pointer.targetNormY = 0;
    };

    if (allowMouse) {
      window.addEventListener("pointermove", onPointerMove, { passive: true });
      document.addEventListener("mouseleave", onPointerLeave);
    }

    if (!gl) {
      const ro = new ResizeObserver(resizeCanvas);
      ro.observe(canvas);
      window.addEventListener("scroll", resizeCanvas, { passive: true });
      return () => {
        ro.disconnect();
        window.removeEventListener("scroll", resizeCanvas);
        if (allowMouse) {
          window.removeEventListener("pointermove", onPointerMove);
          document.removeEventListener("mouseleave", onPointerLeave);
        }
      };
    }

    const vs = compileShader(gl, gl.VERTEX_SHADER, VERTEX_SHADER);
    const fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER);
    if (!vs || !fs) {
      if (vs) gl.deleteShader(vs);
      if (fs) gl.deleteShader(fs);
      return undefined;
    }

    const program = gl.createProgram();
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);

    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      gl.deleteProgram(program);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      return undefined;
    }

    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]),
      gl.STATIC_DRAW
    );

    const posLoc = gl.getAttribLocation(program, "a_position");
    const uResolution = gl.getUniformLocation(program, "u_resolution");
    const uDpr = gl.getUniformLocation(program, "u_dpr");
    const uTime = gl.getUniformLocation(program, "u_time");
    const uScrollY = gl.getUniformLocation(program, "u_scrollY");
    const uLightMix = gl.getUniformLocation(program, "u_lightMix");
    const uAngle = gl.getUniformLocation(program, "u_angle");
    const uDetail = gl.getUniformLocation(program, "u_detail");
    const uFill = gl.getUniformLocation(program, "u_fill");
    const uLineWidth = gl.getUniformLocation(program, "u_lineWidth");
    const uWarp = gl.getUniformLocation(program, "u_warp");
    const uLines = gl.getUniformLocation(program, "u_lines");
    const uScale = gl.getUniformLocation(program, "u_scale");
    const uDarkBg = gl.getUniformLocation(program, "u_darkBg");
    const uDarkLine = gl.getUniformLocation(program, "u_darkLine");
    const uDarkFill = gl.getUniformLocation(program, "u_darkFill");
    const uDarkLineAlpha = gl.getUniformLocation(program, "u_darkLineAlpha");
    const uLightBg = gl.getUniformLocation(program, "u_lightBg");
    const uLightLine = gl.getUniformLocation(program, "u_lightLine");
    const uLightFill = gl.getUniformLocation(program, "u_lightFill");
    const uLightLineAlpha = gl.getUniformLocation(program, "u_lightLineAlpha");
    const uMouse = gl.getUniformLocation(program, "u_mouse");
    const uMouseNorm = gl.getUniformLocation(program, "u_mouseNorm");
    const uMouseActive = gl.getUniformLocation(program, "u_mouseActive");

    const darkBgRgb = hexToRgb(darkBgColor);
    const darkLineRgb = hexToRgb(darkLineColor);
    const darkFillRgb = hexToRgb(darkFillColor);
    const lightBgRgb = hexToRgb(lightBgColor);
    const lightLineRgb = hexToRgb(lightLineColor);
    const lightFillRgb = hexToRgb(lightFillColor);

    let rafId = 0;
    const startTime = performance.now();
    let prevTime = startTime;
    let lastDraw = 0;
    const minFrameMs = isMobileViewport ? 32 : 0;

    const renderScene = (now) => {
      if (gl.isContextLost()) return;

      const dt = Math.min(0.05, Math.max(0.001, (now - prevTime) * 0.001));
      prevTime = now;

      syncPointerTarget();

      const ease = 1 - Math.exp(-8 * dt);
      pointer.curX += (pointer.targetX - pointer.curX) * ease;
      pointer.curY += (pointer.targetY - pointer.curY) * ease;
      pointer.curNormX += (pointer.targetNormX - pointer.curNormX) * ease;
      pointer.curNormY += (pointer.targetNormY - pointer.curNormY) * ease;
      pointer.curActive += (pointer.targetActive - pointer.curActive) * ease;

      gl.viewport(0, 0, canvas.width, canvas.height);

      gl.useProgram(program);
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.enableVertexAttribArray(posLoc);
      gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

      gl.uniform2f(uResolution, canvas.width, canvas.height);
      gl.uniform1f(uDpr, dpr);
      gl.uniform1f(uTime, shouldAnimate ? (now - startTime) * 0.001 : 0);
      gl.uniform1f(uScrollY, getScrollY());
      gl.uniform1f(uLightMix, getMix());
      gl.uniform1f(uAngle, (angle * Math.PI) / 180);
      gl.uniform1f(uDetail, detail);
      gl.uniform1f(uFill, fill);
      gl.uniform1f(uLineWidth, lineWidth);
      gl.uniform1f(uWarp, warp);
      gl.uniform1f(uLines, lines);
      gl.uniform1f(uScale, scale);
      gl.uniform3f(uDarkBg, darkBgRgb[0], darkBgRgb[1], darkBgRgb[2]);
      gl.uniform3f(uDarkLine, darkLineRgb[0], darkLineRgb[1], darkLineRgb[2]);
      gl.uniform3f(uDarkFill, darkFillRgb[0], darkFillRgb[1], darkFillRgb[2]);
      gl.uniform1f(uDarkLineAlpha, darkLineAlpha);
      gl.uniform3f(uLightBg, lightBgRgb[0], lightBgRgb[1], lightBgRgb[2]);
      gl.uniform3f(uLightLine, lightLineRgb[0], lightLineRgb[1], lightLineRgb[2]);
      gl.uniform3f(uLightFill, lightFillRgb[0], lightFillRgb[1], lightFillRgb[2]);
      gl.uniform1f(uLightLineAlpha, lightLineAlpha);
      gl.uniform2f(uMouse, pointer.curX, pointer.curY);
      gl.uniform2f(uMouseNorm, pointer.curNormX, pointer.curNormY);
      gl.uniform1f(uMouseActive, pointer.curActive);

      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    };

    const drawFrame = (now) => {
      if (gl.isContextLost()) return;
      if (document.hidden) {
        rafId = 0;
        return;
      }

      if (minFrameMs > 0 && lastDraw > 0 && now - lastDraw < minFrameMs) {
        if (shouldAnimate || allowMouse) {
          rafId = requestAnimationFrame(drawFrame);
        }
        return;
      }
      lastDraw = now;

      renderScene(now);

      if (shouldAnimate || allowMouse) {
        rafId = requestAnimationFrame(drawFrame);
      }
    };

    const onReducedMotionScroll = () => {
      if (!shouldAnimate && !allowMouse) {
        renderScene(performance.now());
      }
    };

    const resizeObserver = new ResizeObserver(() => {
      if (resizeCanvas()) {
        renderScene(performance.now());
      }
    });
    const onVisibilityChange = () => {
      if (!document.hidden && (shouldAnimate || allowMouse) && !rafId) {
        prevTime = performance.now();
        rafId = requestAnimationFrame(drawFrame);
      }
    };
    resizeObserver.observe(canvas);
    window.addEventListener("scroll", onReducedMotionScroll, { passive: true });
    document.addEventListener("visibilitychange", onVisibilityChange);

    rafId = requestAnimationFrame(drawFrame);

    return () => {
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      window.removeEventListener("scroll", onReducedMotionScroll);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      if (allowMouse) {
        window.removeEventListener("pointermove", onPointerMove);
        document.removeEventListener("mouseleave", onPointerLeave);
      }
      if (!gl.isContextLost()) {
        gl.deleteBuffer(buffer);
        gl.deleteProgram(program);
        gl.deleteShader(vs);
        gl.deleteShader(fs);
      }
    };
  }, [
    angle,
    animate,
    darkBgColor,
    darkFillColor,
    darkLineAlpha,
    darkLineColor,
    detail,
    fill,
    interactive,
    lightBgColor,
    lightFillColor,
    lightLineAlpha,
    lightLineColor,
    lineWidth,
    lines,
    mixRef,
    scale,
    scrollYRef,
    variant,
    warp,
  ]);

  return (
    <div
      className={`topo-bg ${className}`.trim()}
      aria-hidden={children ? undefined : "true"}
      style={style}
    >
      <canvas
        ref={canvasRef}
        style={{
          width: "100%",
          height: "100%",
          display: "block",
        }}
      />
      {children}
    </div>
  );
}
