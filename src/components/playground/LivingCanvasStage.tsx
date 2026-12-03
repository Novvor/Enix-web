import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { EnixMascotAnimatedSvg } from "@/components/mascot/EnixMascotAnimatedSvg";
import { ENIX_MOOD } from "@/components/mascot/ENIXMascot";
import SteveLiveDrawer from "./SteveLiveDrawer";
import {
  getOrInitDraft,
  makeRequestId,
  sendCommercialMessage
} from "@/lib/project/assistant-client";
import "./living-canvas.css";

const VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

/**
 * Scroll-Choreographed Liquid Obsidian, Molten Vermilion & Optical Silk GLSL Shader.
 */
const FRAGMENT_SHADER = /* glsl */ `
  precision highp float;
  varying vec2 vUv;

  uniform float uTime;
  uniform float uScroll;
  uniform vec2 uResolution;
  uniform vec2 uPointer;
  uniform float uPointerEnergy;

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

    float t = uTime * 0.14;
    float scrollShift = uScroll * 2.8;

    float d = length(uv - ptr);
    float ripple = exp(-d * 3.2) * (0.16 + uPointerEnergy * 0.42);
    vec2 warp = normalize(uv - ptr + vec2(0.0001)) * ripple * sin(d * 11.0 - uTime * 3.0) * 0.22;

    vec2 p = uv * 1.4 + vec2(0.0, -scrollShift * 0.45) + warp;

    vec2 q = vec2(
      fbm(p + vec2(0.0, t * 0.4)),
      fbm(p + vec2(5.2, 1.3) - vec2(t * 0.3, 0.0))
    );
    vec2 r = vec2(
      fbm(p + 3.4 * q + vec2(1.7, 9.2) + t * 0.28),
      fbm(p + 3.4 * q + vec2(8.3, 2.8) - t * 0.24)
    );
    float f = fbm(p + 2.8 * r);

    vec3 obsidian = vec3(0.035, 0.032, 0.034);
    vec3 vermilion = mix(vec3(0.84, 0.22, 0.09), vec3(0.76, 0.41, 0.18), smoothstep(0.2, 0.75, uScroll));
    vec3 pearl = vec3(0.95, 0.82, 0.70);

    float fold = smoothstep(0.28, 0.84, f + ripple * 0.5);
    float caustic = pow(clamp(sin((f * 7.2 + r.x * 3.8) - uTime * 0.45) * 0.5 + 0.5, 0.0, 1.0), 3.2);

    vec3 col = mix(obsidian, vermilion, fold * 0.72);
    col = mix(col, pearl, clamp(caustic * 0.34 + ripple * 0.45, 0.0, 0.65));

    float grain = (hash(vUv * uResolution + fract(uTime)) - 0.5) * 0.024;
    col += grain;

    float vig = smoothstep(1.3, 0.15, length(uv * vec2(0.7, 0.85)));
    col *= (0.55 + 0.45 * vig);

    gl_FragColor = vec4(col, 1.0);
  }
`;

interface FullScreenScene {
  id: string;
  animType: "iris" | "pan-right" | "depth-laser" | "surge-up" | "tilt-sculpt";
  code: string;
  title: string;
  copy: string;
  image: string;
  alt: string;
  specs?: string[];
  primaryLabel: string;
  primaryPrompt: string;
  secondaryLabel?: string;
  secondaryHref?: string;
  chapterHint: string;
}

const FULLSCREEN_SCENES: FullScreenScene[] = [
  {
    id: "scene-why",
    animType: "iris",
    code: "00 / POR QUÉ ENIX STUDIO",
    title: "Tu sitio y tu software deberían cerrar negocios por sí solos.",
    copy: "Unimos dirección artística de estándar internacional, ingeniería de software senior y marketing basado en datos. Sin terceros improvisados ni diseños que parecen hechos en serie.",
    image: "/playground-assets/plate-experiences.jpg",
    alt: "Escultura en cromo líquido y vidrio ahumado ENIX Studio",
    primaryLabel: "Empezar con Steve",
    primaryPrompt: "Quiero evaluar un nuevo proyecto digital con ENIX Studio",
    secondaryLabel: "Explorar disciplinas ↓",
    secondaryHref: "#scene-industries",
    chapterHint: "01 / 05 · EXPANSIÓN DE PORTAL AL SCROLL"
  },
  {
    id: "scene-industries",
    animType: "pan-right",
    code: "01 / ENIX INDUSTRIES",
    title: "Operaciones críticas sin fricción ni planillas.",
    copy: "Diseñamos e implementamos plataformas sectoriales para industria, minería, contratistas y educación: donde las plantillas fracasan por desconocer el trabajo en terreno.",
    image: "/playground-assets/plate-industries.jpg",
    alt: "Macro escultórico industrial en titanio anodizado y acero cepillado",
    specs: [
      "Portales de contratistas, órdenes y trazabilidad en planta",
      "Plataformas educativas / OTEC y admisión automatizada",
      "Integración con ERP, sistemas legados e IA supervisada"
    ],
    primaryLabel: "Cotizar proyecto industrial",
    primaryPrompt: "Quiero cotizar una plataforma o sistema para industria / educación",
    secondaryLabel: "Probar demo de pedidos →",
    secondaryHref: "/demos/order-management/",
    chapterHint: "02 / 05 · DESPLAZAMIENTO MECÁNICO LATERAL"
  },
  {
    id: "scene-factory",
    animType: "depth-laser",
    code: "02 / ENIX FACTORY",
    title: "Tu fábrica de software senior bajo demanda.",
    copy: "Construimos software a medida, aplicaciones web y móviles, integraciones API críticas y ejecutamos ENIX Rescue cuando un proveedor anterior dejó tu proyecto detenido.",
    image: "/playground-assets/plate-factory.jpg",
    alt: "Escultura arquitectónica de vidrio ahumado, cerámica y refracción óptica bermellón",
    specs: [
      "Software a medida y arquitectura lista para escalar",
      "Rescate técnico y modernización de plataformas lentas",
      "Sprints acotados con entregables verificables cada semana"
    ],
    primaryLabel: "Evaluar desarrollo o rescate",
    primaryPrompt: "Quiero cotizar software a medida o rescatar un proyecto detenido",
    secondaryLabel: "Ver simulaciones →",
    secondaryHref: "/demos/",
    chapterHint: "03 / 05 · ENFOQUE ÓPTICO Y BARRIDO LÁSER"
  },
  {
    id: "scene-growth",
    animType: "surge-up",
    code: "03 / ENIX GROWTH",
    title: "Captación medible y ventas. Cero humo.",
    copy: "Conectamos Google Ads, Meta Ads, SEO técnico de alto rendimiento, landing pages de conversión y CRM en un sistema orientado a reuniones y facturación trazable.",
    image: "/playground-assets/plate-growth.jpg",
    alt: "Ondas escultóricas laqueadas en bermellón y marfil sobre negro carbón",
    specs: [
      "Google Ads y Meta Ads enfocados en intención de compra",
      "SEO técnico, Core Web Vitals y arquitectura indexable",
      "Automatización comercial y ENIX Opportunity Scan"
    ],
    primaryLabel: "Pedir Opportunity Scan",
    primaryPrompt: "Quiero solicitar un Opportunity Scan y estrategia de captación Growth",
    secondaryLabel: "Ver soluciones Growth →",
    secondaryHref: "/marketing/",
    chapterHint: "04 / 05 · IMPULSO DIAGONAL ASCENDENTE"
  },
  {
    id: "scene-experiences",
    animType: "tilt-sculpt",
    code: "04 / ENIX EXPERIENCES",
    title: "Experiencias WebGL que imponen autoridad.",
    copy: "Creamos sitios inmersivos, configuradores 3D, showrooms digitales y visualización interactiva de maquinaria para marcas que no pueden permitirse parecer una más.",
    image: "/playground-assets/plate-experiences.jpg",
    alt: "Onda escultórica vertical en vidrio ahumado y cromo líquido con cáusticas cobre",
    specs: [
      "Creative coding en Astro, Three.js, GLSL y GSAP",
      "Configuradores interactivos de productos y catálogos 3D",
      "Rendimiento real en móvil, SEO intacto y accesibilidad"
    ],
    primaryLabel: "Cotizar experiencia inmersiva",
    primaryPrompt: "Quiero cotizar un sitio web inmersivo o experiencia WebGL 3D",
    secondaryLabel: "Probar simulaciones →",
    secondaryHref: "/demos/",
    chapterHint: "05 / 05 · PERSPECTIVA ESCULTÓRICA"
  }
];

const TOP_POSTERS = [
  { tag: "SPRINT 01", title: "Discovery Sprint", sub: "Arquitectura, alcance y plan V1 claro", img: "/playground-assets/plate-factory.jpg", prompt: "Me interesa un Discovery Sprint para definir mi proyecto" },
  { tag: "SPRINT 02", title: "AI Sprint", sub: "Asistentes y automatización con control real", img: "/playground-assets/plate-experiences.jpg", prompt: "Me interesa un AI Sprint para automatizar procesos o atención" },
  { tag: "SPRINT 03", title: "Engineering Sprint", sub: "Destrabamos módulos e integraciones críticas", img: "/playground-assets/plate-industries.jpg", prompt: "Necesito un Engineering Sprint para resolver un módulo o integración" },
  { tag: "SPRINT 04", title: "Growth & CRO", sub: "Landing de conversión + Ads + CRM", img: "/playground-assets/plate-growth.jpg", prompt: "Me interesa un Growth Sprint para captar más clientes" },
  { tag: "INTERVENCIÓN", title: "ENIX Rescue", sub: "Recuperamos proyectos detenidos o lentos", img: "/playground-assets/plate-partners.jpg", prompt: "Necesito ENIX Rescue para rescatar un proyecto detenido o lento" }
];

const BOTTOM_POSTERS = [
  { tag: "DEMO EN VIVO", title: "Agenda & Reservas", sub: "Flujo interactivo comercial sin fricción", img: "/playground-assets/plate-growth.jpg", href: "/demos/bookings/" },
  { tag: "DEMO EN VIVO", title: "Pedidos Multi-Área", sub: "Ventas, bodega, logística y entrega", img: "/playground-assets/plate-industries.jpg", href: "/demos/order-management/" },
  { tag: "DEMO EN VIVO", title: "Automatización B2B", sub: "Clasificación IA con aprobación humana", img: "/playground-assets/plate-factory.jpg", href: "/demos/automation/" },
  { tag: "DIAGNÓSTICO", title: "Opportunity Scan", sub: "Revisión real de SEO, velocidad y ventas", img: "/playground-assets/plate-partners.jpg", href: "#steve-live" },
  { tag: "B2B AGENCIAS", title: "ENIX Partners", sub: "Ingeniería marca blanca para tu agencia", img: "/playground-assets/plate-experiences.jpg", href: "#partners" }
];

export default function LivingCanvasStage() {
  const shaderHostRef = useRef<HTMLDivElement | null>(null);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const scrollProgressRef = useRef(0);

  const [scrollPct, setScrollPct] = useState(0);
  const [heroPrompt, setHeroPrompt] = useState("");
  const [heroSending, setHeroSending] = useState(false);

  // 1. Persistent Fullscreen GLSL Fluid Shader
  useEffect(() => {
    const host = shaderHostRef.current;
    if (!host) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let renderer: THREE.WebGLRenderer | null = null;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: false, alpha: false, powerPreference: "high-performance" });
    } catch {
      return;
    }

    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

    const uniforms = {
      uTime: { value: 1.8 },
      uScroll: { value: 0 },
      uResolution: { value: new THREE.Vector2(window.innerWidth, window.innerHeight) },
      uPointer: { value: new THREE.Vector2(0.62, 0.56) },
      uPointerEnergy: { value: 0.14 }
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
      if (!renderer) return;
      const w = window.innerWidth;
      const h = window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, w < 768 ? 1.2 : 1.65);
      renderer.setPixelRatio(dpr);
      renderer.setSize(w, h, false);
      uniforms.uResolution.value.set(w * dpr, h * dpr);
    };
    resize();

    const targetPtr = new THREE.Vector2(0.62, 0.56);
    let energy = 0.14;

    const onPointer = (e: PointerEvent) => {
      const nx = e.clientX / Math.max(window.innerWidth, 1);
      const ny = 1 - e.clientY / Math.max(window.innerHeight, 1);
      energy = Math.min(1.5, energy + Math.hypot(nx - targetPtr.x, ny - targetPtr.y) * 5.0);
      targetPtr.set(nx, ny);
    };

    const onScroll = () => {
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const progress = Math.max(0, Math.min(1, window.scrollY / maxScroll));
      scrollProgressRef.current = progress;
      setScrollPct(Math.round(progress * 100));
    };

    window.addEventListener("pointermove", onPointer, { passive: true });
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", resize);

    let rafId: number | null = null;
    let last = performance.now();

    const tick = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;

      uniforms.uScroll.value += (scrollProgressRef.current - uniforms.uScroll.value) * Math.min(1, dt * 6);
      if (!reduced && !document.hidden) {
        uniforms.uTime.value += dt;
        uniforms.uPointer.value.lerp(targetPtr, Math.min(1, dt * 5));
        energy *= Math.pow(0.28, dt);
        uniforms.uPointerEnergy.value = energy;
      }

      renderer?.render(scene, camera);
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);

    return () => {
      if (rafId !== null) cancelAnimationFrame(rafId);
      window.removeEventListener("pointermove", onPointer);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", resize);
      geo.dispose();
      mat.dispose();
      renderer?.dispose();
      if (canvas.parentElement === host) host.removeChild(canvas);
    };
  }, []);

  // 2. Unique Per-Card Full-Screen Scroll Animations with GSAP ScrollTrigger
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    gsap.registerPlugin(ScrollTrigger);
    const ctx = gsap.context(() => {
      gsap.fromTo(
        ".lc-ribbon-1",
        { xPercent: -8 },
        {
          xPercent: 8,
          ease: "none",
          scrollTrigger: { trigger: ".lc-manifesto-band", start: "top bottom", end: "bottom top", scrub: 1 }
        }
      );
      gsap.fromTo(
        ".lc-ribbon-2",
        { xPercent: 8 },
        {
          xPercent: -10,
          ease: "none",
          scrollTrigger: { trigger: ".lc-manifesto-band", start: "top bottom", end: "bottom top", scrub: 1 }
        }
      );

      const slots = gsap.utils.toArray<HTMLElement>(".lc-scene-slot");
      slots.forEach((slot, idx) => {
        const sceneEl = slot.querySelector<HTMLElement>(".lc-scene");
        const img = slot.querySelector<HTMLElement>(".lc-scene-img");
        const copyBlock = slot.querySelector<HTMLElement>(".lc-scene-copy");
        const specsBlock = slot.querySelector<HTMLElement>(".lc-plate-specs");
        const laser = slot.querySelector<HTMLElement>(".lc-scene-laser");
        const animType = slot.dataset.anim;

        if (!sceneEl || !img) return;

        if (laser) {
          gsap.fromTo(
            laser,
            { scaleX: 0 },
            {
              scaleX: 1,
              ease: "none",
              scrollTrigger: { trigger: slot, start: "top top", end: "bottom top", scrub: true }
            }
          );
        }

        if (animType === "iris") {
          gsap.fromTo(
            sceneEl,
            { clipPath: "inset(10% 8% round 24px)" },
            {
              clipPath: "inset(0% 0% round 0px)",
              ease: "none",
              scrollTrigger: { trigger: slot, start: "top 90%", end: "top 15%", scrub: 1 }
            }
          );
          gsap.fromTo(
            img,
            { scale: 1.26 },
            {
              scale: 1.02,
              ease: "none",
              scrollTrigger: { trigger: slot, start: "top bottom", end: "bottom top", scrub: true }
            }
          );
        } else if (animType === "pan-right") {
          gsap.fromTo(
            img,
            { scale: 1.2, xPercent: -5 },
            {
              scale: 1.06,
              xPercent: 5,
              ease: "none",
              scrollTrigger: { trigger: slot, start: "top bottom", end: "bottom top", scrub: true }
            }
          );
          if (specsBlock) {
            gsap.fromTo(
              specsBlock,
              { x: 64, opacity: 0.2 },
              {
                x: 0,
                opacity: 1,
                ease: "none",
                scrollTrigger: { trigger: slot, start: "top 75%", end: "top 15%", scrub: 1 }
              }
            );
          }
        } else if (animType === "depth-laser") {
          gsap.fromTo(
            img,
            { scale: 1.28, yPercent: 8 },
            {
              scale: 1.0,
              yPercent: -6,
              ease: "none",
              scrollTrigger: { trigger: slot, start: "top bottom", end: "bottom top", scrub: true }
            }
          );
          if (copyBlock) {
            gsap.fromTo(
              copyBlock,
              { y: 70, opacity: 0.25 },
              {
                y: 0,
                opacity: 1,
                ease: "none",
                scrollTrigger: { trigger: slot, start: "top 78%", end: "top 18%", scrub: 1 }
              }
            );
          }
        } else if (animType === "surge-up") {
          gsap.fromTo(
            img,
            { scale: 1.22, yPercent: 10, xPercent: -4 },
            {
              scale: 1.04,
              yPercent: -8,
              xPercent: 4,
              ease: "none",
              scrollTrigger: { trigger: slot, start: "top bottom", end: "bottom top", scrub: true }
            }
          );
          if (specsBlock) {
            gsap.fromTo(
              specsBlock,
              { y: 80, scale: 0.94, opacity: 0.2 },
              {
                y: 0,
                scale: 1,
                opacity: 1,
                ease: "none",
                scrollTrigger: { trigger: slot, start: "top 75%", end: "top 18%", scrub: 1 }
              }
            );
          }
        } else if (animType === "tilt-sculpt") {
          gsap.fromTo(
            img,
            { scale: 1.26, rotation: -3 },
            {
              scale: 1.02,
              rotation: 1.5,
              ease: "none",
              scrollTrigger: { trigger: slot, start: "top bottom", end: "bottom top", scrub: true }
            }
          );
        }

        if (idx < slots.length - 1) {
          gsap.to(sceneEl, {
            scale: 0.93,
            filter: "brightness(0.45)",
            ease: "none",
            scrollTrigger: {
              trigger: slots[idx + 1],
              start: "top bottom",
              end: "top top",
              scrub: true
            }
          });
        }
      });

      gsap.fromTo(
        ".lc-partners-bg",
        { yPercent: -10, scale: 1.12 },
        {
          yPercent: 6,
          scale: 1.0,
          ease: "none",
          scrollTrigger: { trigger: ".lc-partners-monolith", start: "top bottom", end: "bottom top", scrub: true }
        }
      );
    }, rootRef);

    return () => ctx.revert();
  }, []);

  const routeToSteve = async (text: string) => {
    const clean = text.trim();
    if (!clean || heroSending) return;
    setHeroSending(true);
    try {
      await sendCommercialMessage({
        text: clean,
        pageId: "/playground/living-canvas/",
        currentDraft: getOrInitDraft(),
        requestId: makeRequestId()
      });
      setHeroPrompt("");
      document.getElementById("steve-live")?.scrollIntoView({ behavior: "smooth", block: "start" });
    } finally {
      setHeroSending(false);
    }
  };

  return (
    <div ref={rootRef} className="lc-root">
      {/* Persistent Fullscreen GLSL Living Canvas */}
      <div ref={shaderHostRef} className="lc-shader-bg" />

      {/* Minimal Floating Top Navigation with Adapted Existing ENIX Logo */}
      <header className="lc-nav">
        <a href="/playground/" className="lc-brand" aria-label="ENIX Studio">
          <img
            src="/brand/enix-logo-dark.svg"
            alt="ENIX Studio"
            width="118"
            height="32"
            style={{ height: 30, width: "auto" }}
          />
        </a>

        <nav className="lc-nav-links" aria-label="Secciones principales">
          <a href="#scene-industries">Disciplinas</a>
          <a href="#sprints-wall">Sprints & Demos</a>
          <a href="#partners">Partners</a>
          <a href="#steve-live">Steve</a>
        </nav>

        <a href="#steve-live" className="lc-pill-cta">
          Cotizar proyecto →
        </a>
      </header>

      {/* Scroll Progress Needle */}
      <aside className="lc-scroll-rail" aria-hidden="true">
        <div className="lc-rail-track">
          <div className="lc-rail-fill" style={{ height: `${Math.max(8, scrollPct)}%` }} />
        </div>
        <span className="lc-rail-pct">{String(scrollPct).padStart(2, "0")}%</span>
      </aside>

      <main className="lc-content">
        {/* =================================================================
            ACT 1 — OPENING HERO (SINGLE PREDOMINANT STEVE EXPERIENCE)
           ================================================================= */}
        <section className="lc-hero">
          <span className="lc-eyebrow">
            <span className="lc-eyebrow-dot" aria-hidden="true" />
            ESTUDIO INTERNACIONAL · INGENIERÍA CREATIVA, SOFTWARE Y CRECIMIENTO
          </span>

          <h1 className="lc-hero-title">
            <strong>Diseño, software e IA</strong>
            <em>para liderar tu industria.</em>
          </h1>

          <p className="lc-hero-lead">
            Construimos plataformas a medida, experiencias digitales memorables y sistemas de adquisición que generan oportunidades reales — desde Chile para empresas y agencias exigentes.
          </p>

          <div className="lc-steve-bar">
            <form
              className="lc-steve-form"
              onSubmit={(e) => {
                e.preventDefault();
                void routeToSteve(heroPrompt);
              }}
            >
              <div className="lc-steve-mascot" aria-hidden="true">
                <EnixMascotAnimatedSvg mood={heroSending ? ENIX_MOOD.thinking : ENIX_MOOD.idle} />
              </div>
              <input
                type="text"
                className="lc-steve-input"
                value={heroPrompt}
                onChange={(e) => setHeroPrompt(e.target.value)}
                placeholder="Cuéntale a Steve qué quieres construir, rescatar o vender más..."
                aria-label="Cuéntale a Steve tu proyecto"
              />
              <button type="submit" className="lc-pill-cta" disabled={heroSending || !heroPrompt.trim()}>
                {heroSending ? "Pensando..." : "Hablar con Steve →"}
              </button>
            </form>

            <div className="lc-steve-chips" aria-label="Accesos rápidos comerciales">
              <button type="button" className="lc-chip" onClick={() => void routeToSteve("Quiero desarrollar software o una app a medida para mi empresa")}>
                Software / App a medida
              </button>
              <button type="button" className="lc-chip" onClick={() => void routeToSteve("Necesito una web de alto nivel + Google Ads y SEO para captar clientes")}>
                Web + Captación (Growth)
              </button>
              <button type="button" className="lc-chip" onClick={() => void routeToSteve("Tengo un proyecto detenido o lento y necesito rescate técnico")}>
                Rescatar proyecto (Rescue)
              </button>
              <button type="button" className="lc-chip" onClick={() => document.getElementById("partners")?.scrollIntoView({ behavior: "smooth" })}>
                Soy agencia / Partner
              </button>
            </div>
          </div>

          <div className="lc-hero-foot">
            <span className="lc-scroll-cue">↓ HAZ SCROLL PARA EXPLORAR</span>
          </div>
        </section>

        {/* =================================================================
            ACT 2 — SCROLL-SCRUBBED KINETIC MANIFESTO
           ================================================================= */}
        <section className="lc-manifesto-band" aria-label="Manifiesto de diferenciación">
          <div className="lc-kinetic-ribbon lc-ribbon-1">
            NO VENDEMOS PLANTILLAS — INGENIAMOS VENTAJA REAL —
          </div>
          <div className="lc-kinetic-ribbon lc-ribbon-2 is-outline">
            — SOFTWARE A MEDIDA · EXPERIENCIAS WEBGL · CRECIMIENTO MEDIBLE —
          </div>
        </section>

        {/* =================================================================
            ACT 3 — TRUE 100vw x 100dvh FULL-SCREEN SCROLL SCENES
           ================================================================= */}
        <section className="lc-fullscreen-stack" aria-label="Capítulos interactivos de ENIX Studio">
          {FULLSCREEN_SCENES.map((scene, index) => (
            <div
              key={scene.id}
              id={scene.id}
              className="lc-scene-slot"
              data-anim={scene.animType}
              style={{ zIndex: index + 1 }}
            >
              <article className="lc-scene">
                <div className="lc-scene-laser" aria-hidden="true" />
                <div className="lc-scene-media">
                  <img
                    src={scene.image}
                    alt={scene.alt}
                    className="lc-scene-img"
                    loading={index === 0 ? "eager" : "lazy"}
                  />
                  <div className="lc-scene-scrim" />
                </div>

                <div className={`lc-scene-inner ${scene.specs ? "" : "is-single"}`}>
                  <div className="lc-scene-copy">
                    <span className="lc-plate-code">{scene.code}</span>
                    <h2 className="lc-plate-title">{scene.title}</h2>
                    <p className="lc-plate-copy">{scene.copy}</p>
                    <div style={{ display: "flex", flexWrap: "wrap", gap: "0.75rem" }}>
                      <button
                        type="button"
                        className="lc-pill-cta"
                        onClick={() => void routeToSteve(scene.primaryPrompt)}
                      >
                        {scene.primaryLabel} →
                      </button>
                      {scene.secondaryLabel && scene.secondaryHref && (
                        <a href={scene.secondaryHref} className="lc-pill-ghost">
                          {scene.secondaryLabel}
                        </a>
                      )}
                    </div>
                    <div className="lc-scene-footer-tag" aria-hidden="true">
                      <span>{scene.chapterHint}</span>
                    </div>
                  </div>

                  {scene.specs && (
                    <div className="lc-plate-specs">
                      <span style={{ fontFamily: "'JetBrains Mono Variable', monospace", fontSize: "0.72rem", letterSpacing: "0.1em", color: "#f6bf9a", fontWeight: 600 }}>
                        QUÉ CONSTRUIMOS Y ENTREGAMOS
                      </span>
                      <ul>
                        {scene.specs.map((spec) => (
                          <li key={spec}>{spec}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              </article>
            </div>
          ))}
        </section>

        {/* =================================================================
            ACT 4 — DUAL OPPOSING 9:16 MOTION POSTER WALL
           ================================================================= */}
        <section id="sprints-wall" className="lc-marquee-section">
          <div className="lc-marquee-head">
            <span style={{ fontFamily: "'JetBrains Mono Variable', monospace", fontSize: "0.76rem", letterSpacing: "0.12em", color: "#E8451E", fontWeight: 700 }}>
              SPRINTS ACOTADOS · RESCATE · SIMULACIONES EN VIVO
            </span>
            <h2 style={{ fontFamily: "'Space Grotesk Variable', 'Plus Jakarta Sans Variable', sans-serif", fontSize: "clamp(2.2rem, 4.8vw, 4.1rem)", lineHeight: 1.0, letterSpacing: "-0.035em", margin: "0.55rem 0 0", fontWeight: 700 }}>
              Empieza rápido. Prueba antes de escalar.
            </h2>
          </div>

          <div className="lc-marquee-track dir-left">
            {[...TOP_POSTERS, ...TOP_POSTERS].map((item, i) => (
              <a
                key={`top-${i}`}
                href="#steve-live"
                className="lc-poster-card"
                onClick={(e) => {
                  e.preventDefault();
                  void routeToSteve(item.prompt);
                }}
              >
                <img src={item.img} alt="" className="lc-poster-bg" loading="lazy" />
                <div className="lc-poster-overlay" />
                <div className="lc-poster-top">
                  <span style={{ fontFamily: "'JetBrains Mono Variable', monospace", fontSize: "0.7rem", letterSpacing: "0.1em", color: "#f6bf9a", fontWeight: 600 }}>
                    {item.tag}
                  </span>
                </div>
                <div className="lc-poster-bottom">
                  <strong style={{ display: "block", fontFamily: "'Space Grotesk Variable', sans-serif", fontSize: "1.45rem", lineHeight: 1.1, marginBottom: "0.45rem" }}>
                    {item.title}
                  </strong>
                  <span style={{ display: "block", fontSize: "0.9rem", color: "rgba(255,255,255,0.88)", lineHeight: 1.45 }}>
                    {item.sub}
                  </span>
                </div>
              </a>
            ))}
          </div>

          <div className="lc-marquee-track dir-right">
            {[...BOTTOM_POSTERS, ...BOTTOM_POSTERS].map((item, i) => (
              <a key={`bot-${i}`} href={item.href} className="lc-poster-card">
                <img src={item.img} alt="" className="lc-poster-bg" loading="lazy" />
                <div className="lc-poster-overlay" />
                <div className="lc-poster-top">
                  <span style={{ fontFamily: "'JetBrains Mono Variable', monospace", fontSize: "0.7rem", letterSpacing: "0.1em", color: "#E8FF47", fontWeight: 600 }}>
                    {item.tag}
                  </span>
                </div>
                <div className="lc-poster-bottom">
                  <strong style={{ display: "block", fontFamily: "'Space Grotesk Variable', sans-serif", fontSize: "1.45rem", lineHeight: 1.1, marginBottom: "0.45rem" }}>
                    {item.title}
                  </strong>
                  <span style={{ display: "block", fontSize: "0.9rem", color: "rgba(255,255,255,0.88)", lineHeight: 1.45 }}>
                    {item.sub}
                  </span>
                </div>
              </a>
            ))}
          </div>
        </section>

        {/* =================================================================
            ACT 5 — PARTNERS FULL-SCREEN ARCHITECTURAL MONOLITH
           ================================================================= */}
        <section id="partners" className="lc-partners-monolith">
          <img src="/playground-assets/plate-partners.jpg" alt="Arquitectura minimalista en travertino y bronce" className="lc-partners-bg" loading="lazy" />
          <div className="lc-partners-scrim" />

          <div style={{ position: "relative", zIndex: 2, maxWidth: 1380, marginInline: "auto", width: "100%", display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: "2.5rem", alignItems: "end" }}>
            <div>
              <span className="lc-plate-code">ENIX PARTNERS · MARCA BLANCA PARA AGENCIAS Y CONSULTORAS</span>
              <h2 style={{ margin: "0 0 1.25rem", lineHeight: 0.98, letterSpacing: "-0.035em", fontFamily: "'Space Grotesk Variable', sans-serif" }}>
                <span style={{ display: "block", fontWeight: 700, fontSize: "clamp(2.8rem, 5.8vw, 5.2rem)", color: "#FFFFFF" }}>
                  Your clients.
                </span>
                <span style={{ display: "block", fontWeight: 500, fontSize: "clamp(2.8rem, 5.8vw, 5.2rem)", color: "#f6b88e" }}>
                  Our engineering.
                </span>
              </h2>
              <p style={{ margin: 0, maxWidth: "52ch", fontSize: "1.12rem", lineHeight: 1.6, color: "rgba(255, 255, 255, 0.92)" }}>
                ¿Tienes clientes que necesitan software complejo, sitios interactivos, integraciones o rescate técnico? Ejecutamos detrás de tu marca con total confidencialidad, cuidando tu relación comercial.
              </p>
            </div>

            <div className="lc-plate-specs">
              <span style={{ fontFamily: "'JetBrains Mono Variable', monospace", fontSize: "0.72rem", letterSpacing: "0.1em", color: "#f6bf9a", fontWeight: 600 }}>
                MODELO DE COLABORACIÓN PARTNER
              </span>
              <ul>
                <li>Trabajo 100% marca blanca — cuidamos la relación con tus clientes</li>
                <li>Frontend creativo (Astro/WebGL), Backend, IA y Rescate técnico</li>
                <li>Por proyecto cerrado o Sprints semanales sin aumentar planilla fija</li>
              </ul>
              <div style={{ marginTop: "1.35rem" }}>
                <button
                  type="button"
                  className="lc-pill-cta"
                  onClick={() => void routeToSteve("Soy agencia y quiero activar una alianza marca blanca ENIX Partners")}
                >
                  Activar alianza Partner →
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* =================================================================
            ACT 6 — SINGLE PREDOMINANT STEVE STAGE
           ================================================================= */}
        <section id="steve-live" className="lc-finale">
          <div className="lc-steve-stage-wrap">
            <div>
              <span className="lc-plate-code">STEVE · TU PUNTO DE ENTRADA A ENIX STUDIO</span>
              <h2 style={{ fontFamily: "'Space Grotesk Variable', sans-serif", fontSize: "clamp(2.2rem, 4.4vw, 3.6rem)", lineHeight: 1.04, letterSpacing: "-0.035em", margin: "0 0 0.75rem", fontWeight: 700, color: "#FFFFFF" }}>
                Cuéntanos tu proyecto y armamos el siguiente paso.
              </h2>
              <p style={{ margin: 0, color: "rgba(255,255,255,0.78)", fontSize: "1.04rem", lineHeight: 1.55, maxWidth: "60ch" }}>
                Steve ordena tu idea en segundos, te propone un punto de partida concreto y, cuando quieras avanzar con nuestro equipo, toma tus datos y nos envía todo directo al correo.
              </p>
            </div>

            <SteveLiveDrawer theme="living" embedded={true} pageId="/playground/living-canvas/" />
          </div>
        </section>
      </main>

      {/* =================================================================
          SIMPLE, REFINED FOOTER WITH ADAPTED EXISTING ENIX LOGO
         ================================================================= */}
      <footer className="lc-footer">
        <div className="lc-footer-inner">
          <a href="/playground/" className="lc-brand" aria-label="ENIX Studio">
            <img
              src="/brand/enix-logo-dark.svg"
              alt="ENIX Studio"
              width="104"
              height="28"
              style={{ height: 26, width: "auto" }}
            />
          </a>

          <nav className="lc-footer-links" aria-label="Enlaces del pie de página">
            <a href="#scene-industries">Disciplinas</a>
            <a href="#sprints-wall">Sprints & Demos</a>
            <a href="#partners">Partners</a>
            <a href="#steve-live">Steve</a>
            <a href="/privacy/">Privacidad</a>
          </nav>

          <div className="lc-footer-meta">
            <a href="mailto:hello@enix.studio">hello@enix.studio</a>
            <span>·</span>
            <span>Santiago de Chile · © {new Date().getFullYear()} ENIX Studio</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
