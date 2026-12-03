import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { EnixMascotAnimatedSvg } from "@/components/mascot/EnixMascotAnimatedSvg";
import { ENIX_MOOD } from "@/components/mascot/ENIXMascot";
import SteveLiveDrawer from "./SteveLiveDrawer";
import { createEmptyBrief } from "@/lib/project/schema";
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
 * Reacts continuously to BOTH cursor velocity AND vertical scroll progress (0..1).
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

    // Scroll shifts flow vertically & morphs chromatic energy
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

    // Rich sculptural obsidian + molten vermilion-copper + pearl highlights evolving with scroll
    vec3 obsidian = vec3(0.035, 0.032, 0.034);
    vec3 vermilion = mix(vec3(0.84, 0.22, 0.09), vec3(0.76, 0.41, 0.18), smoothstep(0.2, 0.75, uScroll));
    vec3 pearl = vec3(0.95, 0.82, 0.70);

    float fold = smoothstep(0.28, 0.84, f + ripple * 0.5);
    float caustic = pow(clamp(sin((f * 7.2 + r.x * 3.8) - uTime * 0.45) * 0.5 + 0.5, 0.0, 1.0), 3.2);

    vec3 col = mix(obsidian, vermilion, fold * 0.72);
    col = mix(col, pearl, clamp(caustic * 0.34 + ripple * 0.45, 0.0, 0.65));

    // Film grain materiality
    float grain = (hash(vUv * uResolution + fract(uTime)) - 0.5) * 0.024;
    col += grain;

    // Gentle framing for high text legibility
    float vig = smoothstep(1.3, 0.15, length(uv * vec2(0.7, 0.85)));
    col *= (0.55 + 0.45 * vig);

    gl_FragColor = vec4(col, 1.0);
  }
`;

const PLATES = [
  {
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
    primaryHref: "#contacto-directo",
    secondaryLabel: "Probar demo de pedidos →",
    secondaryHref: "/demos/order-management/"
  },
  {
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
    primaryLabel: "Hablar con ingeniería",
    primaryHref: "#contacto-directo",
    secondaryLabel: "Estructurar con Steve →",
    secondaryHref: "#steve-live"
  },
  {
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
    primaryHref: "#contacto-directo",
    secondaryLabel: "Ver soluciones Growth →",
    secondaryHref: "/marketing/"
  },
  {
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
    primaryHref: "#contacto-directo",
    secondaryLabel: "Probar simulaciones →",
    secondaryHref: "/demos/"
  }
];

const TOP_POSTERS = [
  { tag: "SPRINT 01", title: "Discovery Sprint", sub: "Arquitectura, alcance y plan V1 claro", img: "/playground-assets/plate-factory.jpg", href: "#contacto-directo" },
  { tag: "SPRINT 02", title: "AI Sprint", sub: "Asistentes y automatización con control real", img: "/playground-assets/plate-experiences.jpg", href: "#steve-live" },
  { tag: "SPRINT 03", title: "Engineering Sprint", sub: "Destrabamos módulos e integraciones críticas", img: "/playground-assets/plate-industries.jpg", href: "#contacto-directo" },
  { tag: "SPRINT 04", title: "Growth & CRO", sub: "Landing de conversión + Ads + CRM", img: "/playground-assets/plate-growth.jpg", href: "#contacto-directo" },
  { tag: "INTERVENCIÓN", title: "ENIX Rescue", sub: "Recuperamos proyectos detenidos o lentos", img: "/playground-assets/plate-partners.jpg", href: "#contacto-directo" }
];

const BOTTOM_POSTERS = [
  { tag: "DEMO EN VIVO", title: "Agenda & Reservas", sub: "Flujo interactivo comercial sin fricción", img: "/playground-assets/plate-growth.jpg", href: "/demos/bookings/" },
  { tag: "DEMO EN VIVO", title: "Pedidos Multi-Área", sub: "Ventas, bodega, logística y entrega", img: "/playground-assets/plate-industries.jpg", href: "/demos/order-management/" },
  { tag: "DEMO EN VIVO", title: "Automatización B2B", sub: "Clasificación IA con aprobación humana", img: "/playground-assets/plate-factory.jpg", href: "/demos/automation/" },
  { tag: "DIAGNÓSTICO", title: "Opportunity Scan", sub: "Revisión real de SEO, velocidad y ventas", img: "/playground-assets/plate-partners.jpg", href: "#contacto-directo" },
  { tag: "B2B AGENCIAS", title: "ENIX Partners", sub: "Ingeniería marca blanca bajo NDA", img: "/playground-assets/plate-experiences.jpg", href: "#partners" }
];

export default function LivingCanvasStage() {
  const shaderHostRef = useRef<HTMLDivElement | null>(null);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const scrollProgressRef = useRef(0);
  const pausedRef = useRef(false);

  const [paused, setPaused] = useState(false);
  const [marqueePaused, setMarqueePaused] = useState(false);
  const [scrollPct, setScrollPct] = useState(0);

  // Hero Steve Command Bar state (sends straight to real Steve engine & scrolls to live thread!)
  const [heroPrompt, setHeroPrompt] = useState("");
  const [heroSending, setHeroSending] = useState(false);

  // Direct Instant Quote Form state (wired to real /api/project-submit/)
  const [leadName, setLeadName] = useState("");
  const [leadEmail, setLeadEmail] = useState("");
  const [leadArea, setLeadArea] = useState("Software a medida / Factory");
  const [leadNotes, setLeadNotes] = useState("");
  const [leadHp, setLeadHp] = useState("");
  const [leadStatus, setLeadStatus] = useState<"idle" | "sending" | "ok" | "error">("idle");
  const [leadMsg, setLeadMsg] = useState("");

  useEffect(() => {
    pausedRef.current = paused;
  }, [paused]);

  // 1. Mount Persistent Fullscreen GLSL Fluid Shader synced with scroll + pointer
  useEffect(() => {
    const host = shaderHostRef.current;
    if (!host) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      setPaused(true);
      pausedRef.current = true;
    }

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
      if (!pausedRef.current && !document.hidden) {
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

  // 2. GSAP ScrollTrigger Choreography (Scrubbed Ribbons, Expanding Cinema Portal, Plate Parallax)
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    gsap.registerPlugin(ScrollTrigger);
    const ctx = gsap.context(() => {
      // Opposing horizontal kinetic typography ribbons scrubbed by scroll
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

      // Expanding Cinema Portal reveal
      gsap.fromTo(
        ".lc-portal-frame",
        { clipPath: "inset(9% 7% round 26px)", scale: 0.94 },
        {
          clipPath: "inset(0% 0% round 16px)",
          scale: 1,
          ease: "none",
          scrollTrigger: { trigger: ".lc-portal-section", start: "top 85%", end: "top 18%", scrub: 1 }
        }
      );

      // Smooth inner parallax on each full-bleed art plate
      gsap.utils.toArray<HTMLElement>(".lc-plate").forEach((plate) => {
        const img = plate.querySelector("img");
        if (!img) return;
        gsap.fromTo(
          img,
          { yPercent: -8, scale: 1.12 },
          {
            yPercent: 6,
            scale: 1.0,
            ease: "none",
            scrollTrigger: { trigger: plate, start: "top bottom", end: "bottom top", scrub: true }
          }
        );
      });

      // Partners monolith parallax
      gsap.fromTo(
        ".lc-partners-bg",
        { yPercent: -10, scale: 1.1 },
        {
          yPercent: 6,
          scale: 1,
          ease: "none",
          scrollTrigger: { trigger: ".lc-partners-monolith", start: "top bottom", end: "bottom top", scrub: true }
        }
      );
    }, rootRef);

    return () => ctx.revert();
  }, []);

  const triggerHeroSteve = async (text: string) => {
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

  const handleDirectQuote = async (e: React.SyntheticEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (leadStatus === "sending") return;
    const cleanEmail = leadEmail.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(cleanEmail)) {
      setLeadStatus("error");
      setLeadMsg("Ingresa un correo electrónico válido para responderte.");
      return;
    }

    setLeadStatus("sending");
    setLeadMsg("");
    try {
      const brief = createEmptyBrief();
      brief.title = `[ENIX 3.0 · ${leadArea}] ${leadName.trim() || "Consulta directa"}`;
      brief.idea = leadNotes.trim() || `Consulta comercial sobre ${leadArea}`;
      brief.goal = leadArea;

      const res = await fetch("/api/project-submit/", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          quickContact: true,
          sourcePage: "/playground/living-canvas/",
          idempotencyKey: `lc-${cleanEmail.toLowerCase()}-${Date.now().toString(36)}`,
          website: leadHp,
          contact: { name: leadName.trim() || "Visitante web", email: cleanEmail },
          brief,
          notes: `Área: ${leadArea}\n${leadNotes.trim()}`
        })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setLeadStatus("error");
        setLeadMsg(data.message || "En local no hay envío real configurado. En producción recibimos tu solicitud por Resend o escribe a hello@enix.studio.");
        return;
      }
      setLeadStatus("ok");
      setLeadMsg(`Solicitud recibida (${data.referenceId || "confirmada"}). Te contactaremos pronto.`);
    } catch {
      setLeadStatus("error");
      setLeadMsg("Error de conexión. Puedes escribir directamente a hello@enix.studio.");
    }
  };

  return (
    <div ref={rootRef} className="lc-root">
      {/* Persistent Fullscreen GLSL Living Canvas */}
      <div ref={shaderHostRef} className="lc-shader-bg" />

      {/* Minimal Floating Top Navigation */}
      <header className="lc-nav">
        <a href="/playground/" className="lc-brand">
          <svg viewBox="0 0 120 120" width="30" height="30" fill="none" aria-hidden="true">
            <path
              d="M22 86C14 60 28 24 62 20C88 17 104 34 98 54C93 70 72 72 60 62C47 51 55 34 73 37C51 39 39 58 46 77C53 96 81 102 100 84C92 104 62 112 38 100C30 96 25 91 22 86Z"
              fill="#FAF6EE"
            />
            <circle cx="80" cy="48" r="10" fill="#E8451E" />
          </svg>
          <span className="lc-brand-name">ENIX</span>
        </a>

        <nav className="lc-nav-links" aria-label="Secciones principales">
          <a href="#disciplinas">Disciplinas</a>
          <a href="#sprints-wall">Sprints & Demos</a>
          <a href="#partners">Partners</a>
          <a href="#steve-live">Steve</a>
          <a href="/playground/identity/">Identidades</a>
        </nav>

        <div style={{ display: "flex", alignItems: "center", gap: "0.55rem" }}>
          <button
            type="button"
            className="lc-pill-ghost"
            onClick={() => setPaused((v) => !v)}
            aria-label={paused ? "Reanudar fondo fluido" : "Pausar fondo fluido"}
          >
            {paused ? "▶" : "❚❚"}
          </button>
          <a href="#contacto-directo" className="lc-pill-cta">
            Cotizar proyecto →
          </a>
        </div>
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
            ACT 1 — OPENING HERO (CINEMA WOW + LIVE STEVE COMMAND BAR)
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

          {/* Interactive Steve Command Bar right in the Hero */}
          <div className="lc-steve-bar">
            <form
              className="lc-steve-form"
              onSubmit={(e) => {
                e.preventDefault();
                void triggerHeroSteve(heroPrompt);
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
              <button type="button" className="lc-chip" onClick={() => void triggerHeroSteve("Quiero desarrollar software o una app a medida para mi empresa")}>
                Software / App a medida
              </button>
              <button type="button" className="lc-chip" onClick={() => void triggerHeroSteve("Necesito una web de alto nivel + Google Ads y SEO para captar clientes")}>
                Web + Captación (Growth)
              </button>
              <button type="button" className="lc-chip" onClick={() => void triggerHeroSteve("Tengo un proyecto detenido o lento y necesito rescate técnico")}>
                Rescatar proyecto (Rescue)
              </button>
              <button type="button" className="lc-chip" onClick={() => document.getElementById("partners")?.scrollIntoView({ behavior: "smooth" })}>
                Soy agencia / Partner NDA
              </button>
            </div>
          </div>

          <div className="lc-hero-foot">
            <span className="lc-scroll-cue">↓ HAZ SCROLL PARA VIVIR LA EXPERIENCIA</span>
            <div style={{ display: "flex", flexWrap: "wrap", gap: "0.75rem", alignItems: "center" }}>
              <a href="#contacto-directo" className="lc-pill-ghost">
                Prefiero hablar directo con un humano →
              </a>
            </div>
          </div>
        </section>

        {/* =================================================================
            ACT 2 — SCROLL-SCRUBBED KINETIC TYPOGRAPHY + EXPANDING PORTAL
           ================================================================= */}
        <section className="lc-manifesto-band" aria-label="Manifiesto de diferenciación">
          <div className="lc-kinetic-ribbon lc-ribbon-1">
            NO VENDEMOS PLANTILLAS — INGENIAMOS VENTAJA REAL —
          </div>
          <div className="lc-kinetic-ribbon lc-ribbon-2 is-outline">
            — SOFTWARE A MEDIDA · EXPERIENCIAS WEBGL · CRECIMIENTO MEDIBLE —
          </div>
        </section>

        <section className="lc-portal-section">
          <div className="lc-portal-frame">
            <img
              src="/playground-assets/plate-experiences.jpg"
              alt="Escultura en cromo líquido y vidrio ahumado ENIX Studio"
              className="lc-portal-img"
              loading="eager"
            />
            <div className="lc-portal-scrim">
              <span className="lc-plate-code">POR QUÉ ENIX STUDIO</span>
              <h2 style={{ fontFamily: "'Fraunces Variable', serif", fontSize: "clamp(1.85rem, 3.8vw, 3.35rem)", lineHeight: 1.06, margin: "0 0 1rem", maxWidth: "24ch", fontWeight: 500 }}>
                Tu sitio y tu software deberían cerrar negocios por sí solos.
              </h2>
              <p style={{ margin: 0, maxWidth: "56ch", color: "rgba(246, 242, 234, 0.84)", fontSize: "1.05rem", lineHeight: 1.55 }}>
                Unimos dirección artística de estándar internacional, ingeniería de software senior y marketing basado en datos. Sin terceros improvisados ni diseños que parecen hechos en serie.
              </p>
            </div>
          </div>
        </section>

        {/* =================================================================
            ACT 3 — FULL-BLEED CINEMATIC CAPABILITY PLATES (PARALLAX SCROLL)
           ================================================================= */}
        <section id="disciplinas" className="lc-plates-wrap">
          {PLATES.map((plate) => (
            <article key={plate.code} className="lc-plate">
              <div className="lc-plate-media">
                <img src={plate.image} alt={plate.alt} loading="lazy" />
                <div className="lc-plate-scrim" />
              </div>

              <div className="lc-plate-body">
                <div>
                  <span className="lc-plate-code">{plate.code}</span>
                  <h2 className="lc-plate-title">{plate.title}</h2>
                  <p className="lc-plate-copy">{plate.copy}</p>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: "0.75rem" }}>
                    <a href={plate.primaryHref} className="lc-pill-cta">
                      {plate.primaryLabel} →
                    </a>
                    <a href={plate.secondaryHref} className="lc-pill-ghost">
                      {plate.secondaryLabel}
                    </a>
                  </div>
                </div>

                <div className="lc-plate-specs">
                  <span style={{ fontFamily: "'JetBrains Mono Variable', monospace", fontSize: "0.7rem", letterSpacing: "0.1em", color: "#f3b58e" }}>
                    QUÉ CONSTRUIMOS Y ENTREGAMOS
                  </span>
                  <ul>
                    {plate.specs.map((spec) => (
                      <li key={spec}>{spec}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </article>
          ))}
        </section>

        {/* =================================================================
            ACT 4 — DEMO-FESTIVAL-STYLE DUAL OPPOSING 9:16 MOTION POSTER WALL
           ================================================================= */}
        <section id="sprints-wall" className="lc-marquee-section">
          <div className="lc-marquee-head">
            <div>
              <span style={{ fontFamily: "'JetBrains Mono Variable', monospace", fontSize: "0.74rem", letterSpacing: "0.12em", color: "#E8451E", fontWeight: 700 }}>
                SPRINTS ACOTADOS · RESCATE · SIMULACIONES EN VIVO
              </span>
              <h2 style={{ fontFamily: "'Bricolage Grotesque Variable', sans-serif", fontSize: "clamp(2.2rem, 4.8vw, 4.2rem)", lineHeight: 0.96, letterSpacing: "-0.04em", margin: "0.5rem 0 0" }}>
                Empieza rápido. Prueba antes de escalar.
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setMarqueePaused((v) => !v)}
              style={{
                padding: "0.55rem 1rem",
                borderRadius: "999px",
                border: "1.5px solid #131110",
                background: "transparent",
                color: "#131110",
                fontFamily: "'JetBrains Mono Variable', monospace",
                fontSize: "0.74rem",
                cursor: "pointer"
              }}
            >
              {marqueePaused ? "▶ Reanudar galería" : "❚❚ Pausar galería"}
            </button>
          </div>

          {/* Track 1: Gliding Left */}
          <div className={`lc-marquee-track dir-left ${marqueePaused ? "is-paused" : ""}`}>
            {[...TOP_POSTERS, ...TOP_POSTERS].map((item, i) => (
              <a key={`top-${i}`} href={item.href} className="lc-poster-card">
                <img src={item.img} alt="" className="lc-poster-bg" loading="lazy" />
                <div className="lc-poster-overlay" />
                <div className="lc-poster-top">
                  <span style={{ fontFamily: "'JetBrains Mono Variable', monospace", fontSize: "0.68rem", letterSpacing: "0.1em", color: "#f3b58e" }}>
                    {item.tag}
                  </span>
                </div>
                <div className="lc-poster-bottom">
                  <strong style={{ display: "block", fontFamily: "'Bricolage Grotesque Variable', sans-serif", fontSize: "1.45rem", lineHeight: 1.05, marginBottom: "0.45rem" }}>
                    {item.title}
                  </strong>
                  <span style={{ display: "block", fontSize: "0.86rem", color: "rgba(250,246,238,0.82)", lineHeight: 1.4 }}>
                    {item.sub}
                  </span>
                </div>
              </a>
            ))}
          </div>

          {/* Track 2: Gliding Right */}
          <div className={`lc-marquee-track dir-right ${marqueePaused ? "is-paused" : ""}`}>
            {[...BOTTOM_POSTERS, ...BOTTOM_POSTERS].map((item, i) => (
              <a key={`bot-${i}`} href={item.href} className="lc-poster-card">
                <img src={item.img} alt="" className="lc-poster-bg" loading="lazy" />
                <div className="lc-poster-overlay" />
                <div className="lc-poster-top">
                  <span style={{ fontFamily: "'JetBrains Mono Variable', monospace", fontSize: "0.68rem", letterSpacing: "0.1em", color: "#E8FF47" }}>
                    {item.tag}
                  </span>
                </div>
                <div className="lc-poster-bottom">
                  <strong style={{ display: "block", fontFamily: "'Bricolage Grotesque Variable', sans-serif", fontSize: "1.45rem", lineHeight: 1.05, marginBottom: "0.45rem" }}>
                    {item.title}
                  </strong>
                  <span style={{ display: "block", fontSize: "0.86rem", color: "rgba(250,246,238,0.82)", lineHeight: 1.4 }}>
                    {item.sub}
                  </span>
                </div>
              </a>
            ))}
          </div>
        </section>

        {/* =================================================================
            ACT 5 — PARTNERS ARCHITECTURAL MONOLITH (B2B PRIORITY)
           ================================================================= */}
        <section id="partners" className="lc-partners-monolith">
          <img src="/playground-assets/plate-partners.jpg" alt="Arquitectura minimalista en travertino y bronce" className="lc-partners-bg" loading="lazy" />
          <div className="lc-partners-scrim" />

          <div style={{ position: "relative", zIndex: 2, maxWidth: 1380, marginInline: "auto", width: "100%", display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: "2.5rem", alignItems: "end" }}>
            <div>
              <span className="lc-plate-code">ENIX PARTNERS · MARCA BLANCA PARA AGENCIAS Y CONSULTORAS</span>
              <h2 style={{ margin: "0 0 1.25rem", lineHeight: 0.94, letterSpacing: "-0.04em" }}>
                <span style={{ display: "block", fontFamily: "'Bricolage Grotesque Variable', sans-serif", fontWeight: 700, fontSize: "clamp(2.8rem, 6.2vw, 5.6rem)" }}>
                  Your clients.
                </span>
                <span style={{ display: "block", fontFamily: "'Fraunces Variable', serif", fontStyle: "italic", fontWeight: 400, fontSize: "clamp(3rem, 6.6vw, 6rem)", color: "#f3b58e" }}>
                  Our engineering.
                </span>
              </h2>
              <p style={{ margin: 0, maxWidth: "50ch", fontSize: "1.1rem", lineHeight: 1.6, color: "rgba(246, 242, 234, 0.88)" }}>
                ¿Tienes clientes que necesitan software complejo, sitios WebGL, integraciones o rescate técnico? Ejecutamos detrás de tu marca bajo NDA estricto, protegiendo al 100% tu relación comercial.
              </p>
            </div>

            <div className="lc-plate-specs">
              <span style={{ fontFamily: "'JetBrains Mono Variable', monospace", fontSize: "0.7rem", letterSpacing: "0.1em", color: "#f3b58e" }}>
                MODELO DE COLABORACIÓN PARTNER
              </span>
              <ul>
                <li>Confidencialidad NDA real — nunca competimos por tus cuentas</li>
                <li>Frontend creativo (Astro/WebGL), Backend, IA y Rescate técnico</li>
                <li>Por proyecto cerrado o Sprints semanales sin aumentar planilla fija</li>
              </ul>
              <div style={{ marginTop: "1.25rem" }}>
                <a href="#contacto-directo" className="lc-pill-cta" onClick={() => setLeadArea("Alianza Partner (Marca blanca NDA)")}>
                  Activar alianza Partner →
                </a>
              </div>
            </div>
          </div>
        </section>

        {/* =================================================================
            ACT 6 — STEVE LIVE STAGE + DIRECT HUMAN QUOTE (ZERO FRICTION)
           ================================================================= */}
        <section id="steve-live" className="lc-finale">
          <div style={{ maxWidth: 1380, marginInline: "auto", marginBottom: "2.5rem" }}>
            <span className="lc-plate-code">DOS FORMAS DIRECTAS DE AVANZAR HOY</span>
            <h2 style={{ fontFamily: "'Bricolage Grotesque Variable', sans-serif", fontSize: "clamp(2.2rem, 4.6vw, 4rem)", lineHeight: 0.98, letterSpacing: "-0.04em", margin: 0 }}>
              Conversa con Steve o cotiza directo con el equipo.
            </h2>
          </div>

          <div className="lc-finale-grid">
            {/* Left: Live Embedded Steve */}
            <div style={{ minHeight: 500, borderRadius: 14, overflow: "hidden" }}>
              <SteveLiveDrawer theme="living" embedded={true} pageId="/playground/living-canvas/" />
            </div>

            {/* Right: Instant Direct Quote Form (No AI Required!) */}
            <form id="contacto-directo" onSubmit={handleDirectQuote} className="lc-direct-form-card" noValidate>
              <div style={{ position: "absolute", left: "-9999px" }} aria-hidden="true">
                <input type="text" tabIndex={-1} value={leadHp} onChange={(e) => setLeadHp(e.target.value)} />
              </div>
              <div>
                <span className="lc-plate-code" style={{ marginBottom: "0.35rem" }}>CONTACTO DIRECTO HUMANO · RESPUESTA PRIORITARIA</span>
                <h3 style={{ fontFamily: "'Bricolage Grotesque Variable', sans-serif", fontSize: "1.65rem", margin: 0 }}>
                  Cuéntanos qué necesitas construir
                </h3>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: "0.85rem" }}>
                <label style={{ display: "flex", flexDirection: "column", gap: "0.35rem", fontSize: "0.8rem", color: "rgba(246,242,234,0.72)" }}>
                  Tu nombre
                  <input type="text" className="lc-input-dark" value={leadName} onChange={(e) => setLeadName(e.target.value)} placeholder="Ej. Daniel" />
                </label>
                <label style={{ display: "flex", flexDirection: "column", gap: "0.35rem", fontSize: "0.8rem", color: "rgba(246,242,234,0.72)" }}>
                  Correo electrónico *
                  <input type="email" required className="lc-input-dark" value={leadEmail} onChange={(e) => setLeadEmail(e.target.value)} placeholder="nombre@empresa.com" />
                </label>
              </div>

              <label style={{ display: "flex", flexDirection: "column", gap: "0.35rem", fontSize: "0.8rem", color: "rgba(246,242,234,0.72)" }}>
                ¿Qué tipo de proyecto buscas?
                <select className="lc-input-dark" value={leadArea} onChange={(e) => setLeadArea(e.target.value)}>
                  <option>Software a medida / Factory</option>
                  <option>Industria, Minería o Educación (Industries)</option>
                  <option>Web + Captación / Ads / SEO (Growth)</option>
                  <option>Experiencia Creativa / WebGL (Experiences)</option>
                  <option>Alianza Partner (Marca blanca NDA)</option>
                  <option>Rescate técnico o Sprint acotado</option>
                  <option>Opportunity Scan (Diagnóstico real)</option>
                </select>
              </label>

              <label style={{ display: "flex", flexDirection: "column", gap: "0.35rem", fontSize: "0.8rem", color: "rgba(246,242,234,0.72)" }}>
                Contexto breve (opcional)
                <textarea rows={3} className="lc-input-dark" value={leadNotes} onChange={(e) => setLeadNotes(e.target.value)} placeholder="Objetivo, problema actual o link de tu web..." />
              </label>

              {leadMsg && (
                <p role={leadStatus === "error" ? "alert" : "status"} style={{ margin: 0, fontSize: "0.88rem", color: leadStatus === "ok" ? "#b6f786" : "#ff9a8a" }}>
                  {leadMsg}
                </p>
              )}

              <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: "1rem", marginTop: "auto" }}>
                <button type="submit" className="lc-pill-cta" disabled={leadStatus === "sending"} style={{ padding: "0.8rem 1.6rem", fontSize: "0.94rem" }}>
                  {leadStatus === "sending" ? "Enviando..." : "Enviar solicitud al equipo →"}
                </button>
                <a href="mailto:hello@enix.studio" style={{ color: "rgba(246,242,234,0.78)", fontSize: "0.84rem", fontFamily: "'JetBrains Mono Variable', monospace" }}>
                  hello@enix.studio
                </a>
              </div>
            </form>
          </div>
        </section>
      </main>
    </div>
  );
}
