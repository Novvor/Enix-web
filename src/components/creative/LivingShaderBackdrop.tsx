import { useEffect, useRef } from "react";
import * as THREE from "three";
import { detectAdaptiveQualityTier, getMaxPixelRatio, isWebGLAvailable, prefersReducedMotion } from "@/lib/creative/motion-tokens";

export type ShaderPalette = "obsidian" | "amber" | "mineral" | "slate";

interface Props {
  palette?: ShaderPalette;
  intensity?: number;
  opacity?: number;
  interactive?: boolean;
  scrollSynced?: boolean;
  /** Pause WebGL rendering once scrollY exceeds viewportHeight * factor (e.g. when opaque sections cover backdrop). */
  pauseAfterViewportFactor?: number;
  className?: string;
}

const PALETTES: Record<ShaderPalette, { base: [number, number, number]; mid: [number, number, number]; high: [number, number, number]; cssFallback: string }> = {
  obsidian: {
    base: [0.035, 0.032, 0.034],
    mid: [0.84, 0.22, 0.09],
    high: [0.95, 0.82, 0.70],
    cssFallback: "radial-gradient(circle at 65% 30%, #4d190c 0%, #090808 72%)"
  },
  amber: {
    base: [0.045, 0.038, 0.032],
    mid: [0.76, 0.42, 0.14],
    high: [0.96, 0.85, 0.68],
    cssFallback: "radial-gradient(circle at 62% 28%, #472910 0%, #090808 74%)"
  },
  mineral: {
    base: [0.03, 0.055, 0.052],
    mid: [0.16, 0.46, 0.39],
    high: [0.88, 0.62, 0.42],
    cssFallback: "radial-gradient(circle at 60% 30%, #0f2f28 0%, #080c0b 74%)"
  },
  slate: {
    base: [0.038, 0.04, 0.052],
    mid: [0.42, 0.26, 0.22],
    high: [0.88, 0.78, 0.72],
    cssFallback: "radial-gradient(circle at 64% 32%, #2a1d1c 0%, #090a0d 74%)"
  }
};

const VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

const FRAGMENT_SHADER = /* glsl */ `
  precision highp float;
  varying vec2 vUv;

  uniform float uTime;
  uniform float uScroll;
  uniform float uIntensity;
  uniform vec2 uResolution;
  uniform vec2 uPointer;
  uniform float uPointerEnergy;
  uniform vec3 uBase;
  uniform vec3 uMid;
  uniform vec3 uHigh;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.54;
    mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
    for (int i = 0; i < 4; i++) {
      v += a * noise(p);
      p = rot * p * 2.02 + vec2(1.7, 9.2);
      a *= 0.5;
    }
    return v;
  }

  void main() {
    vec2 aspect = vec2(uResolution.x / max(uResolution.y, 1.0), 1.0);
    vec2 uv = (vUv - 0.5) * aspect;
    vec2 ptr = (uPointer - 0.5) * aspect;

    float t = uTime * 0.14;
    float scrollShift = uScroll * 2.6;

    float d = length(uv - ptr);
    float ripple = exp(-d * 3.2) * (0.14 + uPointerEnergy * 0.38);
    vec2 warp = normalize(uv - ptr + vec2(0.0001)) * ripple * sin(d * 11.0 - uTime * 3.0) * 0.22;

    vec2 p = uv * 1.4 + vec2(0.0, -scrollShift * 0.42) + warp;

    vec2 q = vec2(
      fbm(p + vec2(0.0, t * 0.4)),
      fbm(p + vec2(5.2, 1.3) - vec2(t * 0.3, 0.0))
    );
    vec2 r = vec2(
      fbm(p + 3.4 * q + vec2(1.7, 9.2) + t * 0.28),
      fbm(p + 3.4 * q + vec2(8.3, 2.8) - t * 0.24)
    );
    float f = fbm(p + 2.8 * r);

    vec3 dynamicMid = mix(uMid, uMid * vec3(0.92, 1.45, 1.35), smoothstep(0.2, 0.78, uScroll) * 0.45);
    float fold = smoothstep(0.28, 0.84, f + ripple * 0.5);
    float caustic = pow(clamp(sin((f * 7.2 + r.x * 3.8) - uTime * 0.45) * 0.5 + 0.5, 0.0, 1.0), 3.2);

    vec3 col = mix(uBase, dynamicMid, fold * 0.72 * uIntensity);
    col = mix(col, uHigh, clamp((caustic * 0.34 + ripple * 0.44) * uIntensity, 0.0, 0.65));

    float grain = (hash(vUv * uResolution + fract(uTime)) - 0.5) * 0.024;
    col += grain;

    float vig = smoothstep(1.32, 0.15, length(uv * vec2(0.7, 0.85)));
    col *= (0.55 + 0.45 * vig);

    gl_FragColor = vec4(col, 1.0);
  }
`;

export default function LivingShaderBackdrop({
  palette = "obsidian",
  intensity = 1,
  opacity = 1,
  interactive = true,
  scrollSynced = true,
  pauseAfterViewportFactor,
  className = ""
}: Props) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const spec = PALETTES[palette] || PALETTES.obsidian;

  useEffect(() => {
    const host = hostRef.current;
    if (!host || !isWebGLAvailable()) return;

    const tier = detectAdaptiveQualityTier();
    const reduced = prefersReducedMotion();

    let renderer: THREE.WebGLRenderer | null = null;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: false,
        alpha: false,
        powerPreference: "high-performance"
      });
    } catch {
      return;
    }

    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

    const uniforms = {
      uTime: { value: 1.8 },
      uScroll: { value: 0 },
      uIntensity: { value: intensity },
      uResolution: { value: new THREE.Vector2(host.clientWidth || window.innerWidth, host.clientHeight || window.innerHeight) },
      uPointer: { value: new THREE.Vector2(0.62, 0.56) },
      uPointerEnergy: { value: 0.12 },
      uBase: { value: new THREE.Color(...spec.base) },
      uMid: { value: new THREE.Color(...spec.mid) },
      uHigh: { value: new THREE.Color(...spec.high) }
    };

    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
    geo.setAttribute("uv", new THREE.BufferAttribute(new Float32Array([0, 0, 2, 0, 0, 2]), 2));

    const mat = new THREE.ShaderMaterial({
      vertexShader: VERTEX_SHADER,
      fragmentShader: FRAGMENT_SHADER,
      uniforms,
      depthWrite: false,
      depthTest: false
    });

    scene.add(new THREE.Mesh(geo, mat));
    const canvas = renderer.domElement;
    canvas.style.width = "100%";
    canvas.style.height = "100%";
    canvas.style.display = "block";
    canvas.setAttribute("aria-hidden", "true");
    host.appendChild(canvas);

    const resize = () => {
      if (!renderer || !host) return;
      const w = host.clientWidth || window.innerWidth;
      const h = host.clientHeight || window.innerHeight;
      const dpr = Math.min(getMaxPixelRatio(tier), w < 768 ? 1.15 : 1.6);
      renderer.setPixelRatio(dpr);
      renderer.setSize(w, h, false);
      uniforms.uResolution.value.set(w * dpr, h * dpr);
    };
    resize();

    const targetPtr = new THREE.Vector2(0.62, 0.56);
    let energy = 0.12;
    let scrollTarget = 0;

    const onPointer = (e: PointerEvent) => {
      if (!interactive) return;
      const nx = e.clientX / Math.max(window.innerWidth, 1);
      const ny = 1 - e.clientY / Math.max(window.innerHeight, 1);
      energy = Math.min(1.4, energy + Math.hypot(nx - targetPtr.x, ny - targetPtr.y) * 4.8);
      targetPtr.set(nx, ny);
    };

    let isOccluded = false;
    const onScroll = () => {
      if (typeof pauseAfterViewportFactor === "number") {
        isOccluded = window.scrollY > window.innerHeight * pauseAfterViewportFactor;
      }
      if (!scrollSynced) return;
      const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      scrollTarget = Math.max(0, Math.min(1, window.scrollY / max));
    };
    onScroll();

    const onContextLost = (e: Event) => {
      e.preventDefault();
    };

    canvas.addEventListener("webglcontextlost", onContextLost);
    window.addEventListener("pointermove", onPointer, { passive: true });
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", resize);

    let rafId: number | null = null;
    let last = performance.now();

    const tick = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;

      if (!reduced && !document.hidden && !isOccluded) {
        uniforms.uScroll.value += (scrollTarget - uniforms.uScroll.value) * Math.min(1, dt * 6);
        uniforms.uTime.value += dt;
        uniforms.uPointer.value.lerp(targetPtr, Math.min(1, dt * 5));
        energy *= Math.pow(0.28, dt);
        uniforms.uPointerEnergy.value = energy;
        renderer?.render(scene, camera);
      }

      if (!reduced) {
        rafId = requestAnimationFrame(tick);
      }
    };

    // Always render at least 1 crisp initial frame even under reduced motion
    renderer.render(scene, camera);
    if (!reduced) {
      rafId = requestAnimationFrame(tick);
    }

    return () => {
      if (rafId !== null) cancelAnimationFrame(rafId);
      canvas.removeEventListener("webglcontextlost", onContextLost);
      window.removeEventListener("pointermove", onPointer);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", resize);
      geo.dispose();
      mat.dispose();
      renderer?.dispose();
      if (canvas.parentElement === host) host.removeChild(canvas);
    };
  }, [intensity, interactive, palette, scrollSynced, spec.base, spec.high, spec.mid]);

  return (
    <div
      ref={hostRef}
      className={`living-shader-backdrop ${className}`}
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 0,
        opacity,
        pointerEvents: "none",
        background: spec.cssFallback
      }}
      aria-hidden="true"
    />
  );
}
