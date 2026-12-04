import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import LivingShaderBackdrop from "@/components/creative/LivingShaderBackdrop";
import { EnixGlyph, type EnixGlyphName } from "@/components/icons/EnixIcons";
import { ENIX_MOOD, EnixMascotAnimatedSvg } from "@/components/mascot/EnixMascotAnimatedSvg";
import SteveLiveDrawer from "@/components/assistant/SteveLiveDrawer";
import {
  getOrInitDraft,
  makeRequestId,
  sendCommercialMessage
} from "@/lib/project/assistant-client";
import {
  MAX_WEBCHAT_MESSAGE_LENGTH,
  getSharedMenssageController,
  resolveSteveProviderConfig
} from "@/lib/assistant/providers";
import "@/styles/living-canvas.css";
import { localizedHref } from "@/lib/i18n";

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
  primaryHref: string;
  secondaryLabel: string;
  secondaryHref: string;
  chapterHint: string;
}

type Lang = "es" | "en";

interface Poster {
  tag: string;
  title: string;
  sub: string;
  img: string;
  href: string;
}

interface HomeCopy {
  scenes: FullScreenScene[];
  topPosters: Poster[];
  bottomPosters: Poster[];
  heroEyebrow: string;
  heroStrong: string;
  heroEm: string;
  heroLead: string;
  stevePlaceholder: string;
  steveAria: string;
  steveSending: string;
  steveCta: string;
  chips: { label: string; prompt: string }[];
  partnerChip: string;
  scrollCue: string;
  ribbon1: string;
  ribbon2: string;
  manifestoAria: string;
  stackAria: string;
  specsTitle: string;
  wallEyebrow: string;
  wallTitle: string;
  wallCta: string;
  wallTopAria: string;
  wallBottomAria: string;
  partnersAlt: string;
  partnersCode: string;
  partnersCopy: string;
  partnersSpecsTitle: string;
  partnersSpecs: string[];
  partnersCta: string;
  partnersContact: string;
  steveCode: string;
  steveTitle: string;
  steveCopy: string;
}

const P = "/assets/plates/";

const COPY: Record<Lang, HomeCopy> = {
  es: {
    scenes: [
      {
        id: "scene-why",
        animType: "iris",
        code: "POR QUÉ ENIX STUDIO",
        title: "Tu sitio y tu software deberían cerrar negocios por sí solos.",
        copy: "Unimos dirección artística internacional, ingeniería de software senior, sistemas agénticos de IA y crecimiento medible bajo un solo techo.",
        image: `${P}plate-experiences.webp`,
        alt: "Escultura en cromo líquido y vidrio ahumado ENIX Studio",
        primaryLabel: "Ver casos y trabajo",
        primaryHref: "/work/",
        secondaryLabel: "Conocer el estudio →",
        secondaryHref: "/studio/",
        chapterHint: "VISIÓN DEL ESTUDIO"
      },
      {
        id: "scene-industries",
        animType: "pan-right",
        code: "ENIX INDUSTRIES",
        title: "Operaciones críticas sin fricción ni planillas.",
        copy: "Plataformas sectoriales para industria, minería, contratistas y educación: diseñadas para el trabajo real en terreno y operación compleja.",
        image: `${P}plate-industries.webp`,
        alt: "Macro escultórico industrial en titanio anodizado y acero cepillado",
        specs: [
          "Portales de contratistas, mantenimiento y control documental",
          "Plataformas educativas, LMS e inscripciones",
          "Integración ERP, visualización operacional e IA supervisada"
        ],
        primaryLabel: "Explorar The Industrial Atlas",
        primaryHref: "/industries/",
        secondaryLabel: "Probar demo de pedidos →",
        secondaryHref: "/lab/#demos",
        chapterHint: "INDUSTRIES"
      },
      {
        id: "scene-factory",
        animType: "depth-laser",
        code: "ENIX FACTORY",
        title: "Tu fábrica de software senior y sistemas agénticos.",
        copy: "Software a medida, apps web y móviles, APIs críticas, sistemas multiagente en producción y ENIX Rescue para recuperar proyectos detenidos.",
        image: `${P}plate-factory.webp`,
        alt: "Escultura arquitectónica de vidrio ahumado, cerámica y refracción óptica bermellón",
        specs: [
          "Software a medida, arquitectura limpia y modernización",
          "Agentic Systems: agentes, RAG, MCP y supervisión humana",
          "ENIX Rescue y Sprints con entregables verificables"
        ],
        primaryLabel: "Entrar a The Engineering Room",
        primaryHref: "/factory/",
        secondaryLabel: "Explorar Agentic Systems →",
        secondaryHref: "/factory/agentic-systems/",
        chapterHint: "FACTORY & AGENTIC AI"
      },
      {
        id: "scene-growth",
        animType: "surge-up",
        code: "ENIX GROWTH",
        title: "Captación medible y ventas. Cero humo.",
        copy: "Google Ads, Meta Ads, SEO técnico de alto rendimiento, CRO, analítica y CRM conectados en un sistema comercial orientado a ingresos.",
        image: `${P}plate-growth.webp`,
        alt: "Ondas escultóricas laqueadas en bermellón y marfil sobre negro carbón",
        specs: [
          "Adquisición pagada con separación clara de pauta y gestión",
          "SEO técnico, velocidad Core Web Vitals y páginas de conversión",
          "Integración CRM, automatización y Opportunity Scan"
        ],
        primaryLabel: "Ver The Growth Engine",
        primaryHref: "/growth/",
        secondaryLabel: "Pedir Opportunity Scan →",
        secondaryHref: "/growth/#diagnostico",
        chapterHint: "GROWTH ENGINE"
      },
      {
        id: "scene-experiences",
        animType: "tilt-sculpt",
        code: "ENIX EXPERIENCES",
        title: "Experiencias WebGL que imponen autoridad.",
        copy: "Sitios inmersivos, configuradores 3D, showrooms digitales y visualización de maquinaria para empresas que compiten en serio.",
        image: `${P}plate-experiences.webp`,
        alt: "Onda escultórica vertical en vidrio ahumado y cromo líquido con cáusticas cobre",
        specs: [
          "Creative development en Astro, Three.js, GLSL y GSAP",
          "Configuradores interactivos de materiales y productos 3D",
          "Rendimiento real en móvil, SEO intacto y accesibilidad"
        ],
        primaryLabel: "Explorar ENIX Experiences",
        primaryHref: "/factory/#experiencias",
        secondaryLabel: "Entrar a ENIX Lab →",
        secondaryHref: "/lab/",
        chapterHint: "CREATIVE EXPERIENCES"
      }
    ],
    topPosters: [
      { tag: "SPRINT 01", title: "Discovery Sprint", sub: "Arquitectura, alcance y plan V1 claro", img: `${P}plate-factory.webp`, href: "/sprints/#discovery" },
      { tag: "SPRINT 02", title: "AI & Agentic Sprint", sub: "Agentes y automatización con gobernanza real", img: `${P}plate-experiences.webp`, href: "/sprints/#ai" },
      { tag: "SPRINT 03", title: "Engineering Sprint", sub: "Destrabamos módulos e integraciones críticas", img: `${P}plate-industries.webp`, href: "/sprints/#engineering" },
      { tag: "SPRINT 04", title: "Growth Sprint", sub: "Landing de conversión + Ads + CRM", img: `${P}plate-growth.webp`, href: "/sprints/#growth" },
      { tag: "INTERVENCIÓN", title: "ENIX Rescue", sub: "Recuperamos proyectos detenidos o lentos", img: `${P}plate-partners.webp`, href: "/rescue/" }
    ],
    bottomPosters: [
      { tag: "DEMO EN VIVO", title: "Agenda & Reservas", sub: "Flujo interactivo comercial sin fricción", img: `${P}plate-growth.webp`, href: "/lab/#demos" },
      { tag: "DEMO EN VIVO", title: "Pedidos Multi-Área", sub: "Ventas, bodega, logística y entrega", img: `${P}plate-industries.webp`, href: "/lab/#demos" },
      { tag: "DEMO EN VIVO", title: "Automatización B2B", sub: "Clasificación IA con aprobación humana", img: `${P}plate-factory.webp`, href: "/lab/#demos" },
      { tag: "DIAGNÓSTICO", title: "Opportunity Scan", sub: "Revisión real de SEO, velocidad y conversión", img: `${P}plate-partners.webp`, href: "/growth/#diagnostico" },
      { tag: "B2B AGENCIAS", title: "ENIX Partners", sub: "Ingeniería marca blanca para tu agencia", img: `${P}plate-experiences.webp`, href: "/partners/" }
    ],
    heroEyebrow: "ESTUDIO INTERNACIONAL · INGENIERÍA CREATIVA, SOFTWARE Y AGENTES IA",
    heroStrong: "Diseño, software e IA",
    heroEm: "para liderar tu industria.",
    heroLead:
      "Construimos plataformas a medida, sistemas agénticos, experiencias WebGL de nivel internacional y canales de adquisición medibles para empresas y agencias exigentes.",
    stevePlaceholder: "Cuéntale a Steve qué quieres construir, rescatar o hacer crecer...",
    steveAria: "Cuéntale a Steve tu proyecto",
    steveSending: "Pensando...",
    steveCta: "Hablar con Steve →",
    chips: [
      { label: "Software / App a medida", prompt: "Quiero desarrollar software o una app a medida para mi empresa" },
      { label: "Agentic Systems / IA", prompt: "Quiero integrar agentes de IA o automatización en mi operación" },
      { label: "Web + Growth", prompt: "Necesito una web + Google Ads y SEO para captar clientes" }
    ],
    partnerChip: "Soy agencia / Partner →",
    scrollCue: "↓ HAZ SCROLL PARA EXPLORAR LAS DISCIPLINAS",
    ribbon1: "NO VENDEMOS PLANTILLAS — INGENIAMOS VENTAJA REAL —",
    ribbon2: "— INDUSTRIES · FACTORY · AGENTIC SYSTEMS · GROWTH · EXPERIENCES —",
    manifestoAria: "Manifiesto de diferenciación",
    stackAria: "Disciplinas de ENIX Studio",
    specsTitle: "QUÉ CONSTRUIMOS Y ENTREGAMOS",
    wallEyebrow: "SPRINTS ACOTADOS · RESCATE · SIMULACIONES EN VIVO",
    wallTitle: "Empieza rápido. Prueba antes de escalar.",
    wallCta: "Ver los 6 Sprints →",
    wallTopAria: "Ofertas de Sprints y rescate",
    wallBottomAria: "Demostraciones interactivas y diagnósticos",
    partnersAlt: "Arquitectura minimalista en travertino y bronce",
    partnersCode: "ENIX PARTNERS · MARCA BLANCA PARA AGENCIAS Y CONSULTORAS",
    partnersCopy:
      "Ejecutamos software complejo, experiencias WebGL, sistemas agénticos e integraciones detrás de tu marca con total confidencialidad, cuidando la relación con tus clientes.",
    partnersSpecsTitle: "MODELO DE COLABORACIÓN PARTNER",
    partnersSpecs: [
      "Trabajo 100% marca blanca — respetamos tu relación comercial",
      "Frontend creativo, Backend, Agentic AI y Rescate técnico",
      "Por proyecto cerrado o Sprints acotados sin aumentar planilla fija"
    ],
    partnersCta: "Explorar ENIX Partners →",
    partnersContact: "Contacto directo",
    steveCode: "STEVE · ASESOR COMERCIAL INTERACTIVO",
    steveTitle: "Cuéntanos tu proyecto y armamos el siguiente paso.",
    steveCopy:
      "Steve ordena tu idea en segundos, te propone un punto de partida concreto y, cuando quieras avanzar con nuestro equipo, toma tus datos y nos envía todo directo al correo."
  },
  en: {
    scenes: [
      {
        id: "scene-why",
        animType: "iris",
        code: "WHY ENIX STUDIO",
        title: "Your website and software should close deals on their own.",
        copy: "We bring international art direction, senior software engineering, agentic AI systems and measurable growth under one roof.",
        image: `${P}plate-experiences.webp`,
        alt: "Liquid chrome and smoked glass sculpture by ENIX Studio",
        primaryLabel: "See our work",
        primaryHref: "/work/",
        secondaryLabel: "Meet the studio →",
        secondaryHref: "/studio/",
        chapterHint: "STUDIO VISION"
      },
      {
        id: "scene-industries",
        animType: "pan-right",
        code: "ENIX INDUSTRIES",
        title: "Critical operations without friction or spreadsheets.",
        copy: "Sector platforms for industry, mining, contractors and education — built for real field work and complex operations.",
        image: `${P}plate-industries.webp`,
        alt: "Industrial sculptural macro in anodized titanium and brushed steel",
        specs: [
          "Contractor portals, maintenance and document control",
          "Education platforms, LMS and enrollment",
          "ERP integration, operational dashboards and supervised AI"
        ],
        primaryLabel: "Explore The Industrial Atlas",
        primaryHref: "/industries/",
        secondaryLabel: "Try the orders demo →",
        secondaryHref: "/lab/#demos",
        chapterHint: "INDUSTRIES"
      },
      {
        id: "scene-factory",
        animType: "depth-laser",
        code: "ENIX FACTORY",
        title: "Your senior software and agentic systems factory.",
        copy: "Custom software, web and mobile apps, critical APIs, multi-agent systems in production and ENIX Rescue to revive stalled projects.",
        image: `${P}plate-factory.webp`,
        alt: "Architectural sculpture of smoked glass, ceramic and vermilion refraction",
        specs: [
          "Custom software, clean architecture and modernization",
          "Agentic Systems: agents, RAG, MCP and human oversight",
          "ENIX Rescue and Sprints with verifiable deliverables"
        ],
        primaryLabel: "Enter The Engineering Room",
        primaryHref: "/factory/",
        secondaryLabel: "Explore Agentic Systems →",
        secondaryHref: "/factory/agentic-systems/",
        chapterHint: "FACTORY & AGENTIC AI"
      },
      {
        id: "scene-growth",
        animType: "surge-up",
        code: "ENIX GROWTH",
        title: "Measurable acquisition and sales. Zero fluff.",
        copy: "Google Ads, Meta Ads, high-performance technical SEO, CRO, analytics and CRM connected into one revenue-focused system.",
        image: `${P}plate-growth.webp`,
        alt: "Lacquered sculptural waves in vermilion and ivory over charcoal",
        specs: [
          "Paid acquisition with media spend clearly separated from fees",
          "Technical SEO, Core Web Vitals and conversion pages",
          "CRM integration, automation and Opportunity Scan"
        ],
        primaryLabel: "See The Growth Engine",
        primaryHref: "/growth/",
        secondaryLabel: "Request an Opportunity Scan →",
        secondaryHref: "/growth/#diagnostico",
        chapterHint: "GROWTH ENGINE"
      },
      {
        id: "scene-experiences",
        animType: "tilt-sculpt",
        code: "ENIX EXPERIENCES",
        title: "WebGL experiences that command authority.",
        copy: "Immersive websites, 3D configurators, digital showrooms and machinery visualization for companies that compete seriously.",
        image: `${P}plate-experiences.webp`,
        alt: "Vertical sculptural wave in smoked glass and liquid chrome with copper caustics",
        specs: [
          "Creative development with Astro, Three.js, GLSL and GSAP",
          "Interactive 3D material and product configurators",
          "Real mobile performance, intact SEO and accessibility"
        ],
        primaryLabel: "Explore ENIX Experiences",
        primaryHref: "/factory/#experiencias",
        secondaryLabel: "Enter ENIX Lab →",
        secondaryHref: "/lab/",
        chapterHint: "CREATIVE EXPERIENCES"
      }
    ],
    topPosters: [
      { tag: "SPRINT 01", title: "Discovery Sprint", sub: "Architecture, scope and a clear V1 plan", img: `${P}plate-factory.webp`, href: "/sprints/#discovery" },
      { tag: "SPRINT 02", title: "AI & Agentic Sprint", sub: "Agents and automation with real governance", img: `${P}plate-experiences.webp`, href: "/sprints/#ai" },
      { tag: "SPRINT 03", title: "Engineering Sprint", sub: "We unblock critical modules and integrations", img: `${P}plate-industries.webp`, href: "/sprints/#engineering" },
      { tag: "SPRINT 04", title: "Growth Sprint", sub: "Conversion landing + Ads + CRM", img: `${P}plate-growth.webp`, href: "/sprints/#growth" },
      { tag: "INTERVENTION", title: "ENIX Rescue", sub: "We recover stalled or slow projects", img: `${P}plate-partners.webp`, href: "/rescue/" }
    ],
    bottomPosters: [
      { tag: "LIVE DEMO", title: "Scheduling & Bookings", sub: "Frictionless interactive booking flow", img: `${P}plate-growth.webp`, href: "/lab/#demos" },
      { tag: "LIVE DEMO", title: "Multi-Team Orders", sub: "Sales, warehouse, logistics and delivery", img: `${P}plate-industries.webp`, href: "/lab/#demos" },
      { tag: "LIVE DEMO", title: "B2B Automation", sub: "AI triage with human approval", img: `${P}plate-factory.webp`, href: "/lab/#demos" },
      { tag: "DIAGNOSTIC", title: "Opportunity Scan", sub: "Real review of SEO, speed and conversion", img: `${P}plate-partners.webp`, href: "/en/growth/#diagnostico" },
      { tag: "B2B AGENCIES", title: "ENIX Partners", sub: "White-label engineering for your agency", img: `${P}plate-experiences.webp`, href: "/partners/" }
    ],
    heroEyebrow: "INTERNATIONAL STUDIO · CREATIVE ENGINEERING, SOFTWARE & AI AGENTS",
    heroStrong: "Design, software and AI",
    heroEm: "to lead your industry.",
    heroLead:
      "We build custom platforms, agentic systems, world-class WebGL experiences and measurable acquisition channels for demanding companies and agencies.",
    stevePlaceholder: "Tell Steve what you want to build, rescue or grow...",
    steveAria: "Tell Steve about your project",
    steveSending: "Thinking...",
    steveCta: "Talk to Steve →",
    chips: [
      { label: "Custom software / App", prompt: "I want to build custom software or an app for my company" },
      { label: "Agentic Systems / AI", prompt: "I want to integrate AI agents or automation into my operations" },
      { label: "Web + Growth", prompt: "I need a website plus Google Ads and SEO to win clients" }
    ],
    partnerChip: "I'm an agency / Partner →",
    scrollCue: "↓ SCROLL TO EXPLORE THE DISCIPLINES",
    ribbon1: "WE DON'T SELL TEMPLATES — WE ENGINEER REAL ADVANTAGE —",
    ribbon2: "— INDUSTRIES · FACTORY · AGENTIC SYSTEMS · GROWTH · EXPERIENCES —",
    manifestoAria: "Differentiation manifesto",
    stackAria: "ENIX Studio disciplines",
    specsTitle: "WHAT WE BUILD AND DELIVER",
    wallEyebrow: "SCOPED SPRINTS · RESCUE · LIVE SIMULATIONS",
    wallTitle: "Start fast. Prove it before you scale.",
    wallCta: "See all 6 Sprints →",
    wallTopAria: "Sprint and rescue offers",
    wallBottomAria: "Interactive demos and diagnostics",
    partnersAlt: "Minimal travertine and bronze architecture",
    partnersCode: "ENIX PARTNERS · WHITE-LABEL FOR AGENCIES AND CONSULTANCIES",
    partnersCopy:
      "We deliver complex software, WebGL experiences, agentic systems and integrations behind your brand with full confidentiality, protecting your client relationships.",
    partnersSpecsTitle: "PARTNER COLLABORATION MODEL",
    partnersSpecs: [
      "100% white-label — we respect your commercial relationship",
      "Creative frontend, backend, Agentic AI and technical rescue",
      "Fixed-scope projects or Sprints without growing your payroll"
    ],
    partnersCta: "Explore ENIX Partners →",
    partnersContact: "Direct contact",
    steveCode: "STEVE · INTERACTIVE COMMERCIAL ADVISOR",
    steveTitle: "Tell us about your project and we'll shape the next step.",
    steveCopy:
      "Steve organizes your idea in seconds, proposes a concrete starting point and, when you're ready to move forward with our team, takes your details and sends everything straight to our inbox."
  }
};
export default function HomeLivingExperience({ lang = "es" }: { lang?: Lang }) {
  const t = COPY[lang];
  const href = (p: string) => localizedHref(p, lang);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const railFillRef = useRef<HTMLDivElement | null>(null);
  const railPctRef = useRef<HTMLSpanElement | null>(null);
  const [heroPrompt, setHeroPrompt] = useState("");
  const [heroSending, setHeroSending] = useState(false);

  // Zero-rerender scroll progress rail (pure rAF + GPU scaleY, never triggers React re-renders)
  useEffect(() => {
    let raf = 0;
    const updateRail = () => {
      raf = 0;
      const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const ratio = Math.max(0, Math.min(1, window.scrollY / max));
      if (railFillRef.current) {
        railFillRef.current.style.transform = `scaleY(${Math.max(0.08, ratio)})`;
      }
      if (railPctRef.current) {
        railPctRef.current.textContent = `${String(Math.round(ratio * 100)).padStart(2, "0")}%`;
      }
    };
    const onScroll = () => {
      if (!raf) raf = window.requestAnimationFrame(updateRail);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    updateRail();
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (raf) window.cancelAnimationFrame(raf);
    };
  }, []);

  // GSAP ScrollTrigger — strictly desktop-guarded for sticky recession via gsap.matchMedia()
  // Fixes Defect #1 (05b-mobile-390-industries.png black screen) permanently!
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    gsap.registerPlugin(ScrollTrigger);
    const mm = gsap.matchMedia();

    // Opposing kinetic manifesto ribbons work cleanly across viewports (never hide content!)
    const sharedCtx = gsap.context(() => {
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
    }, rootRef);

    // Sticky full-screen choreography ONLY on desktop (>= 961px) so mobile never dims or clips!
    mm.add("(min-width: 961px)", () => {
      const slots = gsap.utils.toArray<HTMLElement>(".lc-scene-slot", rootRef.current);
      slots.forEach((slot, idx) => {
        const sceneEl = slot.querySelector<HTMLElement>(".lc-scene");
        const img = slot.querySelector<HTMLElement>(".lc-scene-img");
        const codeEl = slot.querySelector<HTMLElement>(".lc-plate-code");
        const titleEl = slot.querySelector<HTMLElement>(".lc-plate-title");
        const copyEl = slot.querySelector<HTMLElement>(".lc-plate-copy");
        const actionsEl = slot.querySelector<HTMLElement>(".lc-scene-actions");
        const footEl = slot.querySelector<HTMLElement>(".lc-scene-footer-tag");
        const specsBlock = slot.querySelector<HTMLElement>(".lc-plate-specs");
        const specItems = slot.querySelectorAll<HTMLElement>(".lc-plate-specs li");
        const laser = slot.querySelector<HTMLElement>(".lc-scene-laser");
        const animType = slot.dataset.anim;

        if (!sceneEl || !img) return;

        // Top progress laser sweeps smoothly across the full pinned duration (GPU scaleX only)
        if (laser) {
          gsap.fromTo(
            laser,
            { scaleX: 0 },
            {
              scaleX: 1,
              force3D: true,
              ease: "none",
              scrollTrigger: { trigger: slot, start: "top top", end: "bottom top", scrub: true }
            }
          );
        }

        // Per-scene GPU-only transform choreography (zero clipPath/borderRadius repaints)
        if (animType === "iris") {
          gsap.fromTo(
            img,
            { scale: 1.28 },
            {
              scale: 1.02,
              force3D: true,
              ease: "none",
              scrollTrigger: { trigger: slot, start: "top bottom", end: "bottom top", scrub: true }
            }
          );
        } else if (animType === "pan-right") {
          gsap.fromTo(
            img,
            { scale: 1.24, xPercent: -7 },
            {
              scale: 1.04,
              xPercent: 6,
              force3D: true,
              ease: "none",
              scrollTrigger: { trigger: slot, start: "top bottom", end: "bottom top", scrub: true }
            }
          );
        } else if (animType === "depth-laser") {
          gsap.fromTo(
            img,
            { scale: 1.26, yPercent: 10 },
            {
              scale: 1.02,
              yPercent: -8,
              force3D: true,
              ease: "none",
              scrollTrigger: { trigger: slot, start: "top bottom", end: "bottom top", scrub: true }
            }
          );
        } else if (animType === "surge-up") {
          gsap.fromTo(
            img,
            { scale: 1.25, yPercent: 11, xPercent: -5 },
            {
              scale: 1.03,
              yPercent: -9,
              xPercent: 5,
              force3D: true,
              ease: "none",
              scrollTrigger: { trigger: slot, start: "top bottom", end: "bottom top", scrub: true }
            }
          );
        } else if (animType === "tilt-sculpt") {
          gsap.fromTo(
            img,
            { scale: 1.26, rotation: -3.5 },
            {
              scale: 1.04,
              rotation: 2,
              force3D: true,
              ease: "none",
              scrollTrigger: { trigger: slot, start: "top bottom", end: "bottom top", scrub: true }
            }
          );
        }

        // Progressive GPU-composited content reveal while the card stays pinned
        const revealTl = gsap.timeline({
          defaults: { force3D: true, ease: "power2.out" },
          scrollTrigger: {
            trigger: slot,
            start: "top 45%",
            end: "bottom 95%",
            scrub: 0.45,
            fastScrollEnd: true
          }
        });

        if (codeEl) {
          revealTl.fromTo(codeEl, { opacity: 0, y: 22 }, { opacity: 1, y: 0, duration: 0.16 }, 0);
        }
        if (titleEl) {
          revealTl.fromTo(titleEl, { opacity: 0, y: 42 }, { opacity: 1, y: 0, duration: 0.22 }, 0.06);
        }
        if (copyEl) {
          revealTl.fromTo(copyEl, { opacity: 0, y: 32 }, { opacity: 1, y: 0, duration: 0.22 }, 0.24);
        }
        if (specsBlock) {
          revealTl.fromTo(specsBlock, { opacity: 0, y: 46, scale: 0.96 }, { opacity: 1, y: 0, scale: 1, duration: 0.24 }, 0.4);
        }
        if (specItems.length > 0) {
          revealTl.fromTo(specItems, { opacity: 0, x: 20 }, { opacity: 1, x: 0, duration: 0.18, stagger: 0.08 }, 0.5);
        }
        if (actionsEl) {
          revealTl.fromTo(actionsEl, { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 0.2 }, 0.68);
        }
        if (footEl) {
          revealTl.fromTo(footEl, { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 0.14 }, 0.82);
        }

        // Pure GPU transform recession as the next card rises over it (zero repaints, never dims to black)
        if (idx < slots.length - 1) {
          gsap.to(sceneEl, {
            scale: 0.92,
            yPercent: -5,
            force3D: true,
            ease: "none",
            scrollTrigger: {
              trigger: slots[idx + 1],
              start: "top 95%",
              end: "top top",
              scrub: true
            }
          });
        }
      });

      gsap.fromTo(
        ".lc-partners-bg",
        { yPercent: -10, scale: 1.1 },
        {
          yPercent: 5,
          scale: 1.0,
          ease: "none",
          scrollTrigger: { trigger: ".lc-partners-monolith", start: "top bottom", end: "bottom top", scrub: true }
        }
      );
    });

    const handleResize = () => ScrollTrigger.refresh();
    window.addEventListener("orientationchange", handleResize);

    return () => {
      window.removeEventListener("orientationchange", handleResize);
      sharedCtx.revert();
      mm.revert();
    };
  }, []);

  const heroDraftRevRef = useRef(0);

  const routeToSteve = async (text: string, fromHeroInput = true) => {
    const clean = text.trim();
    if (!clean) return;
    const providerCfg = resolveSteveProviderConfig();
    if (providerCfg.activeKind === "novvor-messaging") {
      const submittedRev = fromHeroInput ? heroDraftRevRef.current : -1;
      const controller = getSharedMenssageController({
        apiBaseUrl: providerCfg.novvorApiBase,
        widgetKey: providerCfg.novvorWidgetKey
      });
      setHeroSending(true);
      document.getElementById("steve-live")?.scrollIntoView({ behavior: "smooth", block: "start" });
      try {
        const result = await controller.submit({
          text: clean,
          pageId: lang === "en" ? "/en/" : "/",
          surfaceId: fromHeroInput ? "hero-input" : undefined
        });
        if (result.accepted && fromHeroInput && heroDraftRevRef.current === submittedRev) {
          setHeroPrompt("");
        }
      } finally {
        setHeroSending(false);
      }
      return;
    }
    if (heroSending) return;
    setHeroSending(true);
    try {
      await sendCommercialMessage({
        text: clean,
        pageId: lang === "en" ? "/en/" : "/",
        currentDraft: getOrInitDraft(),
        requestId: makeRequestId()
      });
      if (fromHeroInput) {
        setHeroPrompt("");
      }
      document.getElementById("steve-live")?.scrollIntoView({ behavior: "smooth", block: "start" });
    } finally {
      setHeroSending(false);
    }
  };

  return (
    <div ref={rootRef} className="lc-root">
      <LivingShaderBackdrop
        palette="obsidian"
        intensity={1}
        opacity={1}
        interactive={true}
        scrollSynced={true}
        pauseAfterViewportFactor={1.75}
      />

      <aside className="lc-scroll-rail" aria-hidden="true">
        <div className="lc-rail-track">
          <div ref={railFillRef} className="lc-rail-fill" />
        </div>
        <span ref={railPctRef} className="lc-rail-pct">00%</span>
      </aside>

      <div className="lc-content">
        {/* ACT 1 — HERO (STEVE PREDOMINANT + REAL MULTI-PAGE LINKS) */}
        <section className="lc-hero">
          <span className="lc-eyebrow">
            <span className="lc-eyebrow-dot" aria-hidden="true" />
            {t.heroEyebrow}
          </span>

          <h1 className="lc-hero-title">
            <strong>{t.heroStrong} </strong>
            <em>{t.heroEm}</em>
          </h1>

          <p className="lc-hero-lead">
            {t.heroLead}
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
                maxLength={MAX_WEBCHAT_MESSAGE_LENGTH}
                value={heroPrompt}
                onChange={(e) => {
                  heroDraftRevRef.current += 1;
                  setHeroPrompt(e.target.value);
                }}
                placeholder={t.stevePlaceholder}
                aria-label={t.steveAria}
              />
              <button type="submit" className="lc-pill-cta" disabled={!heroPrompt.trim()}>
                {heroSending ? t.steveSending : t.steveCta}
              </button>
            </form>

            <div className="lc-steve-chips" aria-label={lang === "en" ? "Quick commercial shortcuts" : "Accesos rápidos comerciales"}>
              {t.chips.map((chip) => (
                <button key={chip.label} type="button" className="lc-chip" onClick={() => void routeToSteve(chip.prompt, false)}>
                  {chip.label}
                </button>
              ))}
              <a href={href("/partners/")} className="lc-chip" style={{ textDecoration: "none" }}>
                {t.partnerChip}
              </a>
            </div>
          </div>

          <div className="lc-hero-foot">
            <span className="lc-scroll-cue">{t.scrollCue}</span>
            <div style={{ display: "flex", flexWrap: "wrap", gap: "0.75rem" }}>
              <a href={href("/industries/")} className="lc-pill-ghost">{lang === "en" ? "Industries" : "Industrias"}</a>
              <a href={href("/factory/")} className="lc-pill-ghost">{lang === "en" ? "Software & AI" : "Software e IA"}</a>
              <a href={href("/growth/")} className="lc-pill-ghost">{lang === "en" ? "Growth" : "Crecimiento"}</a>
              <a href={href("/factory/agentic-systems/")} className="lc-pill-ghost">Agentic Systems</a>
            </div>
          </div>
        </section>

        {/* ACT 2 — SCROLL-SCRUBBED KINETIC MANIFESTO */}
        <section className="lc-manifesto-band" aria-label={t.manifestoAria}>
          <div className="lc-kinetic-ribbon lc-ribbon-1">
            {t.ribbon1}
          </div>
          <div className="lc-kinetic-ribbon lc-ribbon-2 is-outline">
            {t.ribbon2}
          </div>
        </section>

        {/* ACT 3 — FULL-SCREEN CHAPTERS LINKING TO REAL INTERIOR EXPERIENCES */}
        <section className="lc-fullscreen-stack" aria-label={t.stackAria}>
          {t.scenes.map((scene, index) => (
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
                    width={1600}
                    height={893}
                    className="lc-scene-img"
                    loading={index === 0 ? "eager" : "lazy"}
                    fetchPriority={index === 0 ? "high" : undefined}
                    decoding="async"
                  />
                  <div className="lc-scene-scrim" />
                </div>

                <div className={`lc-scene-inner ${scene.specs ? "" : "is-single"}`}>
                  <div className="lc-scene-copy">
                    <div style={{ display: "inline-flex", alignItems: "center", gap: "0.65rem" }}>
                      <EnixGlyph
                        name={
                          (scene.id === "industries"
                            ? "industries"
                            : scene.id === "factory"
                              ? "factory"
                              : scene.id === "growth"
                                ? "growth"
                                : scene.id === "experiences"
                                  ? "creative"
                                  : "partners") as EnixGlyphName
                        }
                        size={28}
                        accent="#e8451e"
                      />
                      <span className="lc-plate-code">{scene.code}</span>
                    </div>
                    <h2 className="lc-plate-title">{scene.title}</h2>
                    <p className="lc-plate-copy">{scene.copy}</p>
                    <div className="lc-scene-actions" style={{ display: "flex", flexWrap: "wrap", gap: "0.75rem" }}>
                      <a href={href(scene.primaryHref)} className="lc-pill-cta">
                        {scene.primaryLabel} →
                      </a>
                      <a href={href(scene.secondaryHref)} className="lc-pill-ghost">
                        {scene.secondaryLabel}
                      </a>
                    </div>
                    <div className="lc-scene-footer-tag" aria-hidden="true">
                      <span>{scene.chapterHint}</span>
                    </div>
                  </div>

                  {scene.specs && (
                    <div className="lc-plate-specs">
                      <span style={{ fontFamily: "'JetBrains Mono Variable', monospace", fontSize: "0.72rem", letterSpacing: "0.1em", color: "#f6bf9a", fontWeight: 600 }}>
                        {t.specsTitle}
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

        {/* ACT 4 — DUAL OPPOSING 9:16 POSTER WALL LINKING TO REAL SPRINTS & DEMOS */}
        <section id="sprints-wall" className="lc-marquee-section">
          <div className="lc-marquee-head" style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "flex-end", gap: "1rem" }}>
            <div>
              <span style={{ fontFamily: "'JetBrains Mono Variable', monospace", fontSize: "0.76rem", letterSpacing: "0.12em", color: "#E8451E", fontWeight: 700 }}>
                {t.wallEyebrow}
              </span>
              <h2 style={{ fontFamily: "'Space Grotesk Variable', sans-serif", fontSize: "clamp(2.2rem, 4.8vw, 4.1rem)", lineHeight: 1.0, letterSpacing: "-0.035em", margin: "0.55rem 0 0", fontWeight: 700 }}>
                {t.wallTitle}
              </h2>
            </div>
            <a href={href("/sprints/")} className="lc-btn-dark-on-bone">
              {t.wallCta}
            </a>
          </div>

          <div className="lc-marquee-track dir-left" role="region" aria-label={t.wallTopAria}>
            {[...t.topPosters, ...t.topPosters].map((item, i) => {
              const isClone = i >= t.topPosters.length;
              return (
              <a
                key={`top-${i}`}
                href={href(item.href)}
                className="lc-poster-card"
                aria-hidden={isClone || undefined}
                tabIndex={isClone ? -1 : undefined}
              >
                <img src={item.img} alt="" width={1600} height={893} className="lc-poster-bg" loading="lazy" decoding="async" />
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
              );
            })}
          </div>

          <div className="lc-marquee-track dir-right" role="region" aria-label={t.wallBottomAria}>
            {[...t.bottomPosters, ...t.bottomPosters].map((item, i) => {
              const isClone = i >= t.bottomPosters.length;
              return (
              <a
                key={`bot-${i}`}
                href={href(item.href)}
                className="lc-poster-card"
                aria-hidden={isClone || undefined}
                tabIndex={isClone ? -1 : undefined}
              >
                <img src={item.img} alt="" width={1600} height={893} className="lc-poster-bg" loading="lazy" decoding="async" />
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
              );
            })}
          </div>
        </section>

        {/* ACT 5 — PARTNERS ARCHITECTURAL MONOLITH */}
        <section id="partners" className="lc-partners-monolith">
          <img
            src="/assets/plates/plate-partners.webp"
            alt={t.partnersAlt}
            width={1600}
            height={893}
            className="lc-partners-bg"
            loading="lazy"
            decoding="async"
          />
          <div className="lc-partners-scrim" />

          <div style={{ position: "relative", zIndex: 2, maxWidth: 1380, marginInline: "auto", width: "100%", display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: "2.5rem", alignItems: "end" }}>
            <div>
              <span className="lc-plate-code">{t.partnersCode}</span>
              <h2 style={{ margin: "0 0 1.25rem", lineHeight: 0.98, letterSpacing: "-0.035em", fontFamily: "'Space Grotesk Variable', sans-serif" }}>
                <span style={{ display: "block", fontWeight: 700, fontSize: "clamp(2.8rem, 5.8vw, 5.2rem)", color: "#FFFFFF" }}>
                  Your clients.
                </span>
                <span style={{ display: "block", fontWeight: 500, fontSize: "clamp(2.8rem, 5.8vw, 5.2rem)", color: "#f6b88e" }}>
                  Our engineering.
                </span>
              </h2>
              <p style={{ margin: 0, maxWidth: "52ch", fontSize: "1.12rem", lineHeight: 1.6, color: "rgba(255, 255, 255, 0.92)" }}>
                {t.partnersCopy}
              </p>
            </div>

            <div className="lc-plate-specs">
              <span style={{ fontFamily: "'JetBrains Mono Variable', monospace", fontSize: "0.72rem", letterSpacing: "0.1em", color: "#f6bf9a", fontWeight: 600 }}>
                {t.partnersSpecsTitle}
              </span>
              <ul>
                {t.partnersSpecs.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
              <div style={{ marginTop: "1.35rem", display: "flex", flexWrap: "wrap", gap: "0.65rem" }}>
                <a href={href("/partners/")} className="lc-pill-cta">
                  {t.partnersCta}
                </a>
                <a href={href("/contact/")} className="lc-pill-ghost">
                  {t.partnersContact}
                </a>
              </div>
            </div>
          </div>
        </section>

        {/* ACT 6 — STEVE CONVERSION STAGE */}
        <section id="steve-live" className="lc-finale">
          <div className="lc-steve-stage-wrap">
            <div>
              <span className="lc-plate-code">{t.steveCode}</span>
              <h2 style={{ fontFamily: "'Space Grotesk Variable', sans-serif", fontSize: "clamp(2.2rem, 4.4vw, 3.6rem)", lineHeight: 1.04, letterSpacing: "-0.035em", margin: "0 0 0.75rem", fontWeight: 700, color: "#FFFFFF" }}>
                {t.steveTitle}
              </h2>
              <p style={{ margin: 0, color: "rgba(255,255,255,0.78)", fontSize: "1.04rem", lineHeight: 1.55, maxWidth: "60ch" }}>
                {t.steveCopy}
              </p>
            </div>

            <SteveLiveDrawer theme="living" embedded={true} pageId={lang === "en" ? "/en/" : "/"} lang={lang} />
          </div>
        </section>
      </div>
    </div>
  );
}
