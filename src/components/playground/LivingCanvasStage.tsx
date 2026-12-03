import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import SteveLiveDrawer from "./SteveLiveDrawer";

type ChapterId = "arrival" | "industries" | "factory" | "growth" | "partners";

interface ChapterConfig {
  id: ChapterId;
  num: string;
  label: string;
  eyebrow: string;
  headlineTop: string;
  headlineItalic: string;
  copy: string;
  ctaLabel: string;
  ctaHref: string;
  // GLSL Shader 3-color fluid palette (normalized RGB 0..1) + light/dark ink polarity
  cBase: [number, number, number];
  cMid: [number, number, number];
  cHighlight: [number, number, number];
  ink: string;
  inkMuted: string;
  surfaceTint: string;
  viscosity: number;
}

const CHAPTERS: ChapterConfig[] = [
  {
    id: "arrival",
    num: "00",
    label: "Arrival",
    eyebrow: "ENIX STUDIO · INGENIERÍA CREATIVA & SOFTWARE DESDE CHILE",
    headlineTop: "Everything begins",
    headlineItalic: "with a living idea.",
    copy: "Diseñamos e ingeniamos software a medida, experiencias digitales de estándar internacional y sistemas de crecimiento medible.",
    ctaLabel: "Iniciar un proyecto",
    ctaHref: "/contact/",
    // Warm Porcelain + Liquid Vermilion Silk + Soft Sand Gold
    cBase: [0.95, 0.92, 0.87],
    cMid: [0.89, 0.31, 0.14],
    cHighlight: [0.98, 0.78, 0.56],
    ink: "#151210",
    inkMuted: "#4C443D",
    surfaceTint: "rgba(248, 244, 237, 0.76)",
    viscosity: 1.0
  },
  {
    id: "industries",
    num: "01",
    label: "Industries",
    eyebrow: "ENIX INDUSTRIES · INDUSTRIA, MINERÍA & EDUCACIÓN",
    headlineTop: "Tecnología que entiende",
    headlineItalic: "la operación real.",
    copy: "Digitalización de faenas, portales de contratistas, plataformas educativas y visualización de operaciones complejas con IA controlada.",
    ctaLabel: "Explorar Industries",
    ctaHref: "/solutions/",
    // Deep Mineral Pine + Jade Current + Warm Copper Glow
    cBase: [0.05, 0.13, 0.12],
    cMid: [0.12, 0.44, 0.38],
    cHighlight: [0.85, 0.47, 0.27],
    ink: "#F6F3EC",
    inkMuted: "rgba(246, 243, 236, 0.78)",
    surfaceTint: "rgba(12, 29, 26, 0.68)",
    viscosity: 0.72
  },
  {
    id: "factory",
    num: "02",
    label: "Factory",
    eyebrow: "ENIX FACTORY · SOFTWARE A MEDIDA, RESCATE & SPRINTS",
    headlineTop: "Ingeniería senior",
    headlineItalic: "sin deuda heredada.",
    copy: "Aplicaciones web y móviles, integraciones API, rescate de proyectos detenidos y sprints con entregables verificables.",
    ctaLabel: "Hablar con ingeniería",
    ctaHref: "/contact/",
    // Molten Obsidian Charcoal + Brushed Champagne Gold + Terracotta Spark
    cBase: [0.09, 0.09, 0.1],
    cMid: [0.34, 0.27, 0.22],
    cHighlight: [0.91, 0.67, 0.38],
    ink: "#F7F4EE",
    inkMuted: "rgba(247, 244, 238, 0.76)",
    surfaceTint: "rgba(20, 19, 21, 0.68)",
    viscosity: 1.35
  },
  {
    id: "growth",
    num: "03",
    label: "Growth",
    eyebrow: "ENIX GROWTH · ADQUISICIÓN, SEO TÉCNICO, CRO & CRM",
    headlineTop: "Crecimiento medible,",
    headlineItalic: "cero humo creativo.",
    copy: "Google Ads, Meta Ads, SEO técnico, optimización de conversiones, analítica y automatización comercial integrada a tu operación.",
    ctaLabel: "Pedir Opportunity Scan",
    ctaHref: "/contact/",
    // Warm Editorial Ivory + Acid Lime Current + Deep Moss
    cBase: [0.94, 0.94, 0.89],
    cMid: [0.76, 0.92, 0.22],
    cHighlight: [0.16, 0.41, 0.31],
    ink: "#121714",
    inkMuted: "#3E4A43",
    surfaceTint: "rgba(244, 245, 236, 0.78)",
    viscosity: 1.5
  },
  {
    id: "partners",
    num: "04",
    label: "Partners",
    eyebrow: "ENIX PARTNERS · MARCA BLANCA PARA AGENCIAS Y CONSULTORAS",
    headlineTop: "Your clients.",
    headlineItalic: "Our engineering.",
    copy: "Operamos bajo NDA como tu brazo de ingeniería creativa, backend, WebGL e IA — respetando 100% tu relación comercial.",
    ctaLabel: "Activar alianza Partner",
    ctaHref: "/contact/",
    // Deep Plum-Burgundy Silk + Warm Rose Clay + Luminous Bone
    cBase: [0.13, 0.07, 0.1],
    cMid: [0.68, 0.24, 0.28],
    cHighlight: [0.96, 0.83, 0.72],
    ink: "#FAF6F0",
    inkMuted: "rgba(250, 246, 240, 0.8)",
    surfaceTint: "rgba(28, 15, 21, 0.68)",
    viscosity: 1.15
  }
];

const VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

/**
 * Custom GLSL Domain-Warped Fluid Silk & Optical Interference Fragment Shader
 * ZERO BoxGeometry, ZERO floating cubes — pure procedural screen-space liquid materiality
 * responding dynamically to cursor position, velocity, and chapter chromatic transitions.
 */
const FRAGMENT_SHADER = /* glsl */ `
  precision highp float;
  varying vec2 vUv;

  uniform float uTime;
  uniform vec2 uResolution;
  uniform vec2 uPointer;
  uniform float uPointerEnergy;
  uniform float uViscosity;
  uniform vec3 uColorBase;
  uniform vec3 uColorMid;
  uniform vec3 uColorHighlight;

  // Hash & 2D smooth value noise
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
    float a = 0.52;
    mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
    for (int i = 0; i < 5; i++) {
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

    float t = uTime * 0.16 * uViscosity;

    // Cursor fluid ripple & attraction warp
    float distToPtr = length(uv - ptr);
    float ripple = exp(-distToPtr * 3.4) * (0.18 + uPointerEnergy * 0.35);
    vec2 warpOffset = normalize(uv - ptr + vec2(0.0001)) * ripple * sin(distToPtr * 10.0 - uTime * 3.2) * 0.25;

    vec2 p = uv * 1.45 + warpOffset;

    // Multi-pass IQ domain warping for organic silk folds
    vec2 q = vec2(
      fbm(p + vec2(0.0, 0.0) + t * 0.45),
      fbm(p + vec2(5.2, 1.3) - t * 0.35)
    );

    vec2 r = vec2(
      fbm(p + 3.2 * q + vec2(1.7, 9.2) + t * 0.32),
      fbm(p + 3.2 * q + vec2(8.3, 2.8) - t * 0.28)
    );

    float f = fbm(p + 2.6 * r);

    // Sculpted liquid crest ridge lines
    float crest = smoothstep(0.32, 0.86, f);
    float silkFold = pow(clamp(length(q) * 0.72, 0.0, 1.0), 1.5);
    float specWave = smoothstep(0.55, 0.92, sin((f * 6.5 + r.x * 3.2) - uTime * 0.5) * 0.5 + 0.5);

    // Compose rich artistic material from chapter colors
    vec3 col = mix(uColorBase, uColorMid, smoothstep(0.24, 0.78, f * 0.95 + ripple * 0.6));
    col = mix(col, uColorHighlight, clamp(specWave * 0.42 + silkFold * 0.26 + ripple * 0.55, 0.0, 0.82));

    // Subtle analog film grain for materiality (never sterile plastic)
    float grain = (hash(vUv * uResolution + fract(uTime)) - 0.5) * 0.028;
    col += grain;

    // Gentle framing vignette to keep typography crisp
    float edge = smoothstep(1.18, 0.22, length(uv * vec2(0.75, 0.92)));
    col = mix(uColorBase, col, 0.35 + 0.65 * edge);

    gl_FragColor = vec4(col, 1.0);
  }
`;

export default function LivingCanvasStage() {
  const canvasHostRef = useRef<HTMLDivElement | null>(null);
  const [chapterId, setChapterId] = useState<ChapterId>("arrival");
  const [paused, setPaused] = useState(false);
  const [webglFallback, setWebglFallback] = useState(false);
  const [pointerSkew, setPointerSkew] = useState(0);
  const chapterRef = useRef<ChapterConfig>(CHAPTERS[0]);
  const pausedRef = useRef(false);

  const chapter = CHAPTERS.find((c) => c.id === chapterId) || CHAPTERS[0];

  useEffect(() => {
    chapterRef.current = chapter;
  }, [chapter]);

  useEffect(() => {
    pausedRef.current = paused;
  }, [paused]);

  useEffect(() => {
    const host = canvasHostRef.current;
    if (!host) return;

    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      setPaused(true);
      pausedRef.current = true;
    }

    let renderer: THREE.WebGLRenderer | null = null;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: false, alpha: false, powerPreference: "high-performance" });
    } catch {
      setWebglFallback(true);
      return;
    }

    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

    const initChap = chapterRef.current;
    const uniforms = {
      uTime: { value: 1.5 },
      uResolution: { value: new THREE.Vector2(host.clientWidth || 1280, host.clientHeight || 800) },
      uPointer: { value: new THREE.Vector2(0.55, 0.52) },
      uPointerEnergy: { value: 0.15 },
      uViscosity: { value: initChap.viscosity },
      uColorBase: { value: new THREE.Color(...initChap.cBase) },
      uColorMid: { value: new THREE.Color(...initChap.cMid) },
      uColorHighlight: { value: new THREE.Color(...initChap.cHighlight) }
    };

    const geo = new THREE.BufferGeometry();
    // Single fullscreen triangle (fastest GPU pass, 0 BoxGeometry!)
    geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
    geo.setAttribute("uv", new THREE.BufferAttribute(new Float32Array([0, 0, 2, 0, 0, 2]), 2));

    const mat = new THREE.ShaderMaterial({
      vertexShader: VERTEX_SHADER,
      fragmentShader: FRAGMENT_SHADER,
      uniforms,
      depthWrite: false,
      depthTest: false
    });

    const mesh = new THREE.Mesh(geo, mat);
    scene.add(mesh);

    const canvas = renderer.domElement;
    canvas.style.width = "100%";
    canvas.style.height = "100%";
    canvas.style.display = "block";
    canvas.setAttribute("aria-hidden", "true");
    host.appendChild(canvas);

    const setSize = () => {
      if (!renderer || !host) return;
      const w = host.clientWidth || window.innerWidth;
      const h = host.clientHeight || window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, w < 768 ? 1.25 : 1.75);
      renderer.setPixelRatio(dpr);
      renderer.setSize(w, h, false);
      uniforms.uResolution.value.set(w * dpr, h * dpr);
    };
    setSize();

    const targetPtr = new THREE.Vector2(0.55, 0.52);
    let energy = 0.15;

    const onPointerMove = (e: PointerEvent) => {
      const w = window.innerWidth || 1;
      const h = window.innerHeight || 1;
      const nx = e.clientX / w;
      const ny = 1 - e.clientY / h;
      const dx = nx - targetPtr.x;
      const dy = ny - targetPtr.y;
      energy = Math.min(1.4, energy + Math.hypot(dx, dy) * 5.2);
      targetPtr.set(nx, ny);
      if (!pausedRef.current) {
        setPointerSkew(Number(((nx - 0.5) * -4).toFixed(2)));
      }
    };

    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("resize", setSize);

    const targetBase = new THREE.Color();
    const targetMid = new THREE.Color();
    const targetHigh = new THREE.Color();

    let rafId: number | null = null;
    let last = performance.now();

    const renderFrame = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;

      const c = chapterRef.current;
      targetBase.setRGB(...c.cBase);
      targetMid.setRGB(...c.cMid);
      targetHigh.setRGB(...c.cHighlight);

      const colorLerp = Math.min(1, dt * 3.4);
      uniforms.uColorBase.value.lerp(targetBase, colorLerp);
      uniforms.uColorMid.value.lerp(targetMid, colorLerp);
      uniforms.uColorHighlight.value.lerp(targetHigh, colorLerp);
      uniforms.uViscosity.value += (c.viscosity - uniforms.uViscosity.value) * colorLerp;

      if (!pausedRef.current && !document.hidden) {
        uniforms.uTime.value += dt;
        uniforms.uPointer.value.lerp(targetPtr, Math.min(1, dt * 5.5));
        energy *= Math.pow(0.25, dt);
        uniforms.uPointerEnergy.value = energy;
      }

      renderer?.render(scene, camera);
      rafId = requestAnimationFrame(renderFrame);
    };

    rafId = requestAnimationFrame(renderFrame);

    return () => {
      if (rafId !== null) cancelAnimationFrame(rafId);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("resize", setSize);
      geo.dispose();
      mat.dispose();
      renderer?.dispose();
      if (canvas.parentElement === host) host.removeChild(canvas);
    };
  }, []);

  return (
    <div
      style={{
        position: "relative",
        minHeight: "100dvh",
        width: "100%",
        overflow: "hidden",
        color: chapter.ink,
        background: `rgb(${chapter.cBase.map((v) => Math.round(v * 255)).join(",")})`,
        transition: "color 420ms ease"
      }}
    >
      {/* Full-bleed GLSL Liquid Silk Shader Canvas */}
      <div
        ref={canvasHostRef}
        style={{
          position: "fixed",
          inset: 0,
          zIndex: 0,
          background: webglFallback
            ? `radial-gradient(circle at 65% 35%, rgb(${chapter.cMid.map((v) => Math.round(v * 255)).join(",")}), rgb(${chapter.cBase.map((v) => Math.round(v * 255)).join(",")}))`
            : undefined
        }}
      />

      {/* Living Composition Shell (Content lives INSIDE the full-bleed canvas — zero boxed layout!) */}
      <div
        style={{
          position: "relative",
          zIndex: 2,
          minHeight: "100dvh",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "clamp(1.1rem, 2.8vw, 2.25rem) clamp(1.2rem, 3.8vw, 3.25rem)"
        }}
      >
        {/* Top Hairline Floating Rail */}
        <header
          style={{
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "1rem",
            paddingBottom: "0.9rem",
            borderBottom: `1px solid ${chapter.ink}26`
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
            {/* Applied Identity ID-02: The Liquid Nexus */}
            <svg viewBox="0 0 120 120" width="32" height="32" fill="none" aria-hidden="true">
              <path
                d="M22 86C14 60 28 24 62 20C88 17 104 34 98 54C93 70 72 72 60 62C47 51 55 34 73 37C51 39 39 58 46 77C53 96 81 102 100 84C92 104 62 112 38 100C30 96 25 91 22 86Z"
                fill="currentColor"
              />
              <circle cx="80" cy="48" r="10" fill={chapter.id === "arrival" ? "#E33D19" : "currentColor"} />
            </svg>
            <span style={{ fontFamily: "'Bricolage Grotesque Variable', sans-serif", fontWeight: 800, letterSpacing: "0.14em", fontSize: "1rem" }}>
              ENIX
            </span>
            <a
              href="/playground/"
              style={{
                fontFamily: "'JetBrains Mono Variable', monospace",
                fontSize: "0.7rem",
                letterSpacing: "0.08em",
                textTransform: "uppercase",
                color: chapter.inkMuted,
                textDecoration: "none",
                borderLeft: `1px solid ${chapter.ink}30`,
                paddingLeft: "0.75rem"
              }}
            >
              ← Playground · Concepto A
            </a>
          </div>

          <nav aria-label="Navegación principal" style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "1.1rem" }}>
            <a href="/playground/identity/" style={{ color: "inherit", textDecoration: "none", fontSize: "0.86rem", fontWeight: 500 }}>
              Identidades
            </a>
            <a href="/demos/" style={{ color: "inherit", textDecoration: "none", fontSize: "0.86rem", fontWeight: 500 }}>
              Demos
            </a>
            <a href="/create-project/" style={{ color: "inherit", textDecoration: "none", fontSize: "0.86rem", fontWeight: 500 }}>
              Steve Workspace
            </a>
            <a
              href="/contact/"
              style={{
                color: chapter.ink === "#151210" || chapter.ink === "#121714" ? "#FAF7F2" : "#151210",
                background: chapter.ink,
                textDecoration: "none",
                padding: "0.45rem 0.95rem",
                borderRadius: "999px",
                fontSize: "0.84rem",
                fontWeight: 600
              }}
            >
              Contactar
            </a>
            <button
              type="button"
              onClick={() => setPaused((v) => !v)}
              aria-label={paused ? "Reanudar lienzo fluido" : "Pausar lienzo fluido"}
              style={{
                background: chapter.surfaceTint,
                color: chapter.ink,
                border: `1px solid ${chapter.ink}35`,
                padding: "0.4rem 0.75rem",
                borderRadius: "999px",
                fontFamily: "'JetBrains Mono Variable', monospace",
                fontSize: "0.7rem",
                cursor: "pointer"
              }}
            >
              {paused ? "▶ Reanudar" : "❚❚ Pausar"}
            </button>
          </nav>
        </header>

        {/* Center-Stage Floating Artistic Typography Inside the Living Field */}
        <main
          style={{
            marginBlock: "auto",
            paddingBlock: "clamp(2.5rem, 6vh, 4.5rem)",
            maxWidth: 1120
          }}
        >
          <p
            style={{
              fontFamily: "'JetBrains Mono Variable', monospace",
              fontSize: "0.76rem",
              letterSpacing: "0.14em",
              textTransform: "uppercase",
              margin: "0 0 1.25rem",
              color: chapter.inkMuted
            }}
          >
            {chapter.num} // {chapter.eyebrow}
          </p>

          <h1
            style={{
              margin: 0,
              lineHeight: 0.92,
              letterSpacing: "-0.04em",
              transform: paused ? "none" : `skewX(${pointerSkew}deg)`,
              transition: "transform 220ms ease-out"
            }}
          >
            <span
              style={{
                display: "block",
                fontFamily: "'Bricolage Grotesque Variable', sans-serif",
                fontWeight: 700,
                fontSize: "clamp(2.9rem, 7.8vw, 7.2rem)"
              }}
            >
              {chapter.headlineTop}
            </span>
            <span
              style={{
                display: "block",
                fontFamily: "'Fraunces Variable', serif",
                fontStyle: "italic",
                fontWeight: 400,
                fontSize: "clamp(3.1rem, 8.2vw, 7.6rem)",
                paddingLeft: "clamp(0rem, 8vw, 7rem)"
              }}
            >
              {chapter.headlineItalic}
            </span>
          </h1>

          <div
            style={{
              marginTop: "clamp(1.75rem, 4vh, 2.75rem)",
              marginLeft: "clamp(0rem, 8vw, 7rem)",
              maxWidth: "56ch",
              padding: "1.15rem 1.35rem",
              background: chapter.surfaceTint,
              backdropFilter: "blur(10px)",
              WebkitBackdropFilter: "blur(10px)",
              borderLeft: `2px solid ${chapter.ink}`
            }}
          >
            <p style={{ margin: "0 0 1.1rem", fontSize: "clamp(1rem, 1.35vw, 1.18rem)", lineHeight: 1.55 }}>
              {chapter.copy}
            </p>
            <div style={{ display: "flex", flexWrap: "wrap", gap: "0.75rem", alignItems: "center" }}>
              <a
                href={chapter.ctaHref}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "0.5rem",
                  padding: "0.65rem 1.25rem",
                  background: chapter.ink,
                  color: chapter.ink === "#151210" || chapter.ink === "#121714" ? "#FAF7F2" : "#151210",
                  textDecoration: "none",
                  borderRadius: "999px",
                  fontWeight: 600,
                  fontSize: "0.9rem"
                }}
              >
                {chapter.ctaLabel} →
              </a>
              <span style={{ fontFamily: "'JetBrains Mono Variable', monospace", fontSize: "0.72rem", color: chapter.inkMuted }}>
                Mueve el cursor para alterar el fluido GLSL · Cambia de capítulo abajo
              </span>
            </div>
          </div>
        </main>

        {/* Bottom Command & Chapter Choreography Rail (Active Theory spirit + clear conversion) */}
        <footer
          style={{
            display: "flex",
            flexWrap: "wrap",
            alignItems: "flex-end",
            justifyContent: "space-between",
            gap: "1.25rem",
            paddingTop: "1rem",
            paddingBottom: "3.75rem",
            borderTop: `1px solid ${chapter.ink}26`
          }}
        >
          <div>
            <span
              style={{
                display: "block",
                fontFamily: "'JetBrains Mono Variable', monospace",
                fontSize: "0.7rem",
                letterSpacing: "0.1em",
                textTransform: "uppercase",
                color: chapter.inkMuted,
                marginBottom: "0.55rem"
              }}
            >
              CAMBIAR ATMÓSFERA Y DISCIPLINA EN VIVO
            </span>
            <div role="tablist" aria-label="Capítulos del lienzo vivo ENIX" style={{ display: "flex", flexWrap: "wrap", gap: "0.45rem" }}>
              {CHAPTERS.map((ch) => {
                const active = ch.id === chapterId;
                return (
                  <button
                    key={ch.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setChapterId(ch.id)}
                    style={{
                      padding: "0.5rem 0.9rem",
                      borderRadius: "999px",
                      cursor: "pointer",
                      fontFamily: "'JetBrains Mono Variable', monospace",
                      fontSize: "0.74rem",
                      letterSpacing: "0.06em",
                      textTransform: "uppercase",
                      border: `1px solid ${active ? chapter.ink : `${chapter.ink}38`}`,
                      background: active ? chapter.ink : chapter.surfaceTint,
                      color: active
                        ? chapter.ink === "#151210" || chapter.ink === "#121714"
                          ? "#FAF7F2"
                          : "#151210"
                        : chapter.ink
                    }}
                  >
                    {ch.num} {ch.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div style={{ paddingRight: "clamp(0rem, 18vw, 13.5rem)", fontFamily: "'JetBrains Mono Variable', monospace", fontSize: "0.74rem", color: chapter.inkMuted }}>
            GLSL FLUID SHADER · SANTIAGO, CL · <a href="mailto:hello@enix.studio" style={{ color: "inherit" }}>hello@enix.studio</a>
          </div>
        </footer>
      </div>

      {/* Live Steve Persistent Companion (Recognizable, Interactive, Optional) */}
      <SteveLiveDrawer theme="living" pageId="/playground/living-canvas/" triggerLabel="Pregúntale a Steve" />
    </div>
  );
}
