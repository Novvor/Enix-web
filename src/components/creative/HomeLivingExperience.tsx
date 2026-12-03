import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import LivingShaderBackdrop from "@/components/creative/LivingShaderBackdrop";
import { EnixMascotAnimatedSvg } from "@/components/mascot/EnixMascotAnimatedSvg";
import { ENIX_MOOD } from "@/components/mascot/ENIXMascot";
import SteveLiveDrawer from "@/components/playground/SteveLiveDrawer";
import {
  getOrInitDraft,
  makeRequestId,
  sendCommercialMessage
} from "@/lib/project/assistant-client";
import "@/components/playground/living-canvas.css";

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

const FULLSCREEN_SCENES: FullScreenScene[] = [
  {
    id: "scene-why",
    animType: "iris",
    code: "00 / POR QUÉ ENIX STUDIO",
    title: "Tu sitio y tu software deberían cerrar negocios por sí solos.",
    copy: "Unimos dirección artística internacional, ingeniería de software senior, sistemas agénticos de IA y crecimiento medible bajo un solo techo.",
    image: "/assets/plates/plate-experiences.jpg",
    alt: "Escultura en cromo líquido y vidrio ahumado ENIX Studio",
    primaryLabel: "Ver casos y trabajo",
    primaryHref: "/work/",
    secondaryLabel: "Conocer el estudio →",
    secondaryHref: "/studio/",
    chapterHint: "01 / 05 · VISIÓN DEL ESTUDIO"
  },
  {
    id: "scene-industries",
    animType: "pan-right",
    code: "01 / ENIX INDUSTRIES",
    title: "Operaciones críticas sin fricción ni planillas.",
    copy: "Plataformas sectoriales para industria, minería, contratistas y educación (OTEC): diseñadas para el trabajo real en terreno y operación compleja.",
    image: "/assets/plates/plate-industries.jpg",
    alt: "Macro escultórico industrial en titanio anodizado y acero cepillado",
    specs: [
      "Portales de contratistas, mantenimiento y control documental",
      "Plataformas educativas / OTEC, Moodle e inscripciones",
      "Integración ERP, visualización operacional e IA supervisada"
    ],
    primaryLabel: "Explorar The Industrial Atlas",
    primaryHref: "/industries/",
    secondaryLabel: "Probar demo de pedidos →",
    secondaryHref: "/demos/order-management/",
    chapterHint: "02 / 05 · INDUSTRIES"
  },
  {
    id: "scene-factory",
    animType: "depth-laser",
    code: "02 / ENIX FACTORY",
    title: "Tu fábrica de software senior y sistemas agénticos.",
    copy: "Software a medida, apps web y móviles, APIs críticas, sistemas multiagente en producción y ENIX Rescue para recuperar proyectos detenidos.",
    image: "/assets/plates/plate-factory.jpg",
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
    chapterHint: "03 / 05 · FACTORY & AGENTIC AI"
  },
  {
    id: "scene-growth",
    animType: "surge-up",
    code: "03 / ENIX GROWTH",
    title: "Captación medible y ventas. Cero humo.",
    copy: "Google Ads, Meta Ads, SEO técnico de alto rendimiento, CRO, analítica y CRM conectados en un sistema comercial orientado a ingresos.",
    image: "/assets/plates/plate-growth.jpg",
    alt: "Ondas escultóricas laqueadas en bermellón y marfil sobre negro carbón",
    specs: [
      "Adquisición pagada con separación clara de pauta y gestión",
      "SEO técnico, velocidad Core Web Vitals y páginas de conversión",
      "Integración CRM, automatización y Opportunity Scan"
    ],
    primaryLabel: "Ver The Growth Engine",
    primaryHref: "/growth/",
    secondaryLabel: "Pedir Opportunity Scan →",
    secondaryHref: "/opportunity-scan/",
    chapterHint: "04 / 05 · GROWTH ENGINE"
  },
  {
    id: "scene-experiences",
    animType: "tilt-sculpt",
    code: "04 / ENIX EXPERIENCES",
    title: "Experiencias WebGL que imponen autoridad.",
    copy: "Sitios inmersivos, configuradores 3D, showrooms digitales y visualización de maquinaria para empresas que compiten en serio.",
    image: "/assets/plates/plate-experiences.jpg",
    alt: "Onda escultórica vertical en vidrio ahumado y cromo líquido con cáusticas cobre",
    specs: [
      "Creative development en Astro, Three.js, GLSL y GSAP",
      "Configuradores interactivos de materiales y productos 3D",
      "Rendimiento real en móvil, SEO intacto y accesibilidad"
    ],
    primaryLabel: "Explorar ENIX Experiences",
    primaryHref: "/experiences/",
    secondaryLabel: "Entrar a ENIX Lab →",
    secondaryHref: "/lab/",
    chapterHint: "05 / 05 · CREATIVE EXPERIENCES"
  }
];

const TOP_POSTERS = [
  { tag: "SPRINT 01", title: "Discovery Sprint", sub: "Arquitectura, alcance y plan V1 claro", img: "/assets/plates/plate-factory.jpg", href: "/sprints/#discovery" },
  { tag: "SPRINT 02", title: "AI & Agentic Sprint", sub: "Agentes y automatización con gobernanza real", img: "/assets/plates/plate-experiences.jpg", href: "/sprints/#ai" },
  { tag: "SPRINT 03", title: "Engineering Sprint", sub: "Destrabamos módulos e integraciones críticas", img: "/assets/plates/plate-industries.jpg", href: "/sprints/#engineering" },
  { tag: "SPRINT 04", title: "Growth Sprint", sub: "Landing de conversión + Ads + CRM", img: "/assets/plates/plate-growth.jpg", href: "/sprints/#growth" },
  { tag: "INTERVENCIÓN", title: "ENIX Rescue", sub: "Recuperamos proyectos detenidos o lentos", img: "/assets/plates/plate-partners.jpg", href: "/rescue/" }
];

const BOTTOM_POSTERS = [
  { tag: "DEMO EN VIVO", title: "Agenda & Reservas", sub: "Flujo interactivo comercial sin fricción", img: "/assets/plates/plate-growth.jpg", href: "/demos/bookings/" },
  { tag: "DEMO EN VIVO", title: "Pedidos Multi-Área", sub: "Ventas, bodega, logística y entrega", img: "/assets/plates/plate-industries.jpg", href: "/demos/order-management/" },
  { tag: "DEMO EN VIVO", title: "Automatización B2B", sub: "Clasificación IA con aprobación humana", img: "/assets/plates/plate-factory.jpg", href: "/demos/automation/" },
  { tag: "DIAGNÓSTICO", title: "Opportunity Scan", sub: "Revisión real de SEO, velocidad y conversión", img: "/assets/plates/plate-partners.jpg", href: "/opportunity-scan/" },
  { tag: "B2B AGENCIAS", title: "ENIX Partners", sub: "Ingeniería marca blanca para tu agencia", img: "/assets/plates/plate-experiences.jpg", href: "/partners/" }
];

export default function HomeLivingExperience() {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const [scrollPct, setScrollPct] = useState(0);
  const [heroPrompt, setHeroPrompt] = useState("");
  const [heroSending, setHeroSending] = useState(false);

  // Track vertical progress for right-edge progress rail
  useEffect(() => {
    const onScroll = () => {
      const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      setScrollPct(Math.round(Math.max(0, Math.min(1, window.scrollY / max)) * 100));
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener("scroll", onScroll);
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
            { clipPath: "inset(8% 6% round 22px)" },
            {
              clipPath: "inset(0% 0% round 0px)",
              ease: "none",
              scrollTrigger: { trigger: slot, start: "top 90%", end: "top 18%", scrub: 1 }
            }
          );
          gsap.fromTo(
            img,
            { scale: 1.22 },
            {
              scale: 1.02,
              ease: "none",
              scrollTrigger: { trigger: slot, start: "top bottom", end: "bottom top", scrub: true }
            }
          );
        } else if (animType === "pan-right") {
          gsap.fromTo(
            img,
            { scale: 1.18, xPercent: -4 },
            {
              scale: 1.04,
              xPercent: 4,
              ease: "none",
              scrollTrigger: { trigger: slot, start: "top bottom", end: "bottom top", scrub: true }
            }
          );
          if (specsBlock) {
            gsap.fromTo(
              specsBlock,
              { x: 48 },
              {
                x: 0,
                ease: "none",
                scrollTrigger: { trigger: slot, start: "top 75%", end: "top 20%", scrub: 1 }
              }
            );
          }
        } else if (animType === "depth-laser") {
          gsap.fromTo(
            img,
            { scale: 1.24, yPercent: 7 },
            {
              scale: 1.0,
              yPercent: -5,
              ease: "none",
              scrollTrigger: { trigger: slot, start: "top bottom", end: "bottom top", scrub: true }
            }
          );
          if (copyBlock) {
            gsap.fromTo(
              copyBlock,
              { y: 48 },
              {
                y: 0,
                ease: "none",
                scrollTrigger: { trigger: slot, start: "top 78%", end: "top 22%", scrub: 1 }
              }
            );
          }
        } else if (animType === "surge-up") {
          gsap.fromTo(
            img,
            { scale: 1.2, yPercent: 9, xPercent: -3 },
            {
              scale: 1.03,
              yPercent: -7,
              xPercent: 3,
              ease: "none",
              scrollTrigger: { trigger: slot, start: "top bottom", end: "bottom top", scrub: true }
            }
          );
          if (specsBlock) {
            gsap.fromTo(
              specsBlock,
              { y: 56, scale: 0.96 },
              {
                y: 0,
                scale: 1,
                ease: "none",
                scrollTrigger: { trigger: slot, start: "top 75%", end: "top 20%", scrub: 1 }
              }
            );
          }
        } else if (animType === "tilt-sculpt") {
          gsap.fromTo(
            img,
            { scale: 1.22, rotation: -2.5 },
            {
              scale: 1.02,
              rotation: 1.2,
              ease: "none",
              scrollTrigger: { trigger: slot, start: "top bottom", end: "bottom top", scrub: true }
            }
          );
        }

        if (idx < slots.length - 1) {
          gsap.to(sceneEl, {
            scale: 0.94,
            filter: "brightness(0.48)",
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

  const routeToSteve = async (text: string) => {
    const clean = text.trim();
    if (!clean || heroSending) return;
    setHeroSending(true);
    try {
      await sendCommercialMessage({
        text: clean,
        pageId: "/",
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
      <LivingShaderBackdrop palette="obsidian" intensity={1} opacity={1} interactive={true} scrollSynced={true} />

      <aside className="lc-scroll-rail" aria-hidden="true">
        <div className="lc-rail-track">
          <div className="lc-rail-fill" style={{ height: `${Math.max(8, scrollPct)}%` }} />
        </div>
        <span className="lc-rail-pct">{String(scrollPct).padStart(2, "0")}%</span>
      </aside>

      <div className="lc-content">
        {/* ACT 1 — HERO (STEVE PREDOMINANT + REAL MULTI-PAGE LINKS) */}
        <section className="lc-hero">
          <span className="lc-eyebrow">
            <span className="lc-eyebrow-dot" aria-hidden="true" />
            ESTUDIO INTERNACIONAL · INGENIERÍA CREATIVA, SOFTWARE Y AGENTES IA
          </span>

          <h1 className="lc-hero-title">
            <strong>Diseño, software e IA</strong>
            <em>para liderar tu industria.</em>
          </h1>

          <p className="lc-hero-lead">
            Construimos plataformas a medida, sistemas agénticos, experiencias WebGL de nivel internacional y canales de adquisición medibles — desde Chile para empresas y agencias exigentes.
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
                placeholder="Cuéntale a Steve qué quieres construir, rescatar o hacer crecer..."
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
              <button type="button" className="lc-chip" onClick={() => void routeToSteve("Quiero integrar agentes de IA o automatización en mi operación")}>
                Agentic Systems / IA
              </button>
              <button type="button" className="lc-chip" onClick={() => void routeToSteve("Necesito una web + Google Ads y SEO para captar clientes")}>
                Web + Growth
              </button>
              <a href="/partners/" className="lc-chip" style={{ textDecoration: "none" }}>
                Soy agencia / Partner →
              </a>
            </div>
          </div>

          <div className="lc-hero-foot">
            <span className="lc-scroll-cue">↓ HAZ SCROLL PARA EXPLORAR LAS DISCIPLINAS</span>
            <div style={{ display: "flex", flexWrap: "wrap", gap: "0.75rem" }}>
              <a href="/industries/" className="lc-pill-ghost">Industries</a>
              <a href="/factory/" className="lc-pill-ghost">Factory</a>
              <a href="/growth/" className="lc-pill-ghost">Growth</a>
              <a href="/factory/agentic-systems/" className="lc-pill-ghost">Agentic Systems</a>
            </div>
          </div>
        </section>

        {/* ACT 2 — SCROLL-SCRUBBED KINETIC MANIFESTO */}
        <section className="lc-manifesto-band" aria-label="Manifiesto de diferenciación">
          <div className="lc-kinetic-ribbon lc-ribbon-1">
            NO VENDEMOS PLANTILLAS — INGENIAMOS VENTAJA REAL —
          </div>
          <div className="lc-kinetic-ribbon lc-ribbon-2 is-outline">
            — INDUSTRIES · FACTORY · AGENTIC SYSTEMS · GROWTH · EXPERIENCES —
          </div>
        </section>

        {/* ACT 3 — FULL-SCREEN CHAPTERS LINKING TO REAL INTERIOR EXPERIENCES */}
        <section className="lc-fullscreen-stack" aria-label="Disciplinas de ENIX Studio">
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
                    loading={index <= 1 ? "eager" : "lazy"}
                  />
                  <div className="lc-scene-scrim" />
                </div>

                <div className={`lc-scene-inner ${scene.specs ? "" : "is-single"}`}>
                  <div className="lc-scene-copy">
                    <span className="lc-plate-code">{scene.code}</span>
                    <h2 className="lc-plate-title">{scene.title}</h2>
                    <p className="lc-plate-copy">{scene.copy}</p>
                    <div style={{ display: "flex", flexWrap: "wrap", gap: "0.75rem" }}>
                      <a href={scene.primaryHref} className="lc-pill-cta">
                        {scene.primaryLabel} →
                      </a>
                      <a href={scene.secondaryHref} className="lc-pill-ghost">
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

        {/* ACT 4 — DUAL OPPOSING 9:16 POSTER WALL LINKING TO REAL SPRINTS & DEMOS */}
        <section id="sprints-wall" className="lc-marquee-section">
          <div className="lc-marquee-head" style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "flex-end", gap: "1rem" }}>
            <div>
              <span style={{ fontFamily: "'JetBrains Mono Variable', monospace", fontSize: "0.76rem", letterSpacing: "0.12em", color: "#E8451E", fontWeight: 700 }}>
                SPRINTS ACOTADOS · RESCATE · SIMULACIONES EN VIVO
              </span>
              <h2 style={{ fontFamily: "'Space Grotesk Variable', sans-serif", fontSize: "clamp(2.2rem, 4.8vw, 4.1rem)", lineHeight: 1.0, letterSpacing: "-0.035em", margin: "0.55rem 0 0", fontWeight: 700 }}>
                Empieza rápido. Prueba antes de escalar.
              </h2>
            </div>
            <a href="/sprints/" className="lc-btn-dark-on-bone">
              Ver los 6 Sprints →
            </a>
          </div>

          <div className="lc-marquee-track dir-left" role="region" aria-label="Ofertas de Sprints y rescate">
            {[...TOP_POSTERS, ...TOP_POSTERS].map((item, i) => (
              <a key={`top-${i}`} href={item.href} className="lc-poster-card">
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

          <div className="lc-marquee-track dir-right" role="region" aria-label="Demostraciones interactivas y diagnósticos">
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

        {/* ACT 5 — PARTNERS ARCHITECTURAL MONOLITH */}
        <section id="partners" className="lc-partners-monolith">
          <img src="/assets/plates/plate-partners.jpg" alt="Arquitectura minimalista en travertino y bronce" className="lc-partners-bg" loading="lazy" />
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
                Ejecutamos software complejo, experiencias WebGL, sistemas agénticos e integraciones detrás de tu marca con total confidencialidad, cuidando la relación con tus clientes.
              </p>
            </div>

            <div className="lc-plate-specs">
              <span style={{ fontFamily: "'JetBrains Mono Variable', monospace", fontSize: "0.72rem", letterSpacing: "0.1em", color: "#f6bf9a", fontWeight: 600 }}>
                MODELO DE COLABORACIÓN PARTNER
              </span>
              <ul>
                <li>Trabajo 100% marca blanca — respetamos tu relación comercial</li>
                <li>Frontend creativo, Backend, Agentic AI y Rescate técnico</li>
                <li>Por proyecto cerrado o Sprints acotados sin aumentar planilla fija</li>
              </ul>
              <div style={{ marginTop: "1.35rem", display: "flex", flexWrap: "wrap", gap: "0.65rem" }}>
                <a href="/partners/" className="lc-pill-cta">
                  Explorar ENIX Partners →
                </a>
                <a href="/contact/" className="lc-pill-ghost">
                  Contacto directo
                </a>
              </div>
            </div>
          </div>
        </section>

        {/* ACT 6 — STEVE CONVERSION STAGE */}
        <section id="steve-live" className="lc-finale">
          <div className="lc-steve-stage-wrap">
            <div>
              <span className="lc-plate-code">STEVE · ASESOR COMERCIAL INTERACTIVO</span>
              <h2 style={{ fontFamily: "'Space Grotesk Variable', sans-serif", fontSize: "clamp(2.2rem, 4.4vw, 3.6rem)", lineHeight: 1.04, letterSpacing: "-0.035em", margin: "0 0 0.75rem", fontWeight: 700, color: "#FFFFFF" }}>
                Cuéntanos tu proyecto y armamos el siguiente paso.
              </h2>
              <p style={{ margin: 0, color: "rgba(255,255,255,0.78)", fontSize: "1.04rem", lineHeight: 1.55, maxWidth: "60ch" }}>
                Steve ordena tu idea en segundos, te propone un punto de partida concreto y, cuando quieras avanzar con nuestro equipo, toma tus datos y nos envía todo directo al correo.
              </p>
            </div>

            <SteveLiveDrawer theme="living" embedded={true} pageId="/" />
          </div>
        </section>
      </div>
    </div>
  );
}
