import React, { useEffect, useRef, useState } from "react";
import SteveLiveDrawer from "./SteveLiveDrawer";

interface DossierSpec {
  id: string;
  code: string;
  title: string;
  audience: string;
  summary: string;
  capabilities: string[];
  ctaLabel: string;
  ctaHref: string;
  accent: string;
}

const DOSSIERS: DossierSpec[] = [
  {
    id: "industries",
    code: "DOS-01",
    title: "ENIX Industries",
    audience: "Industria, Minería, Ingeniería y Educación",
    summary: "Digitalizamos operaciones críticas en terreno, portales de contratistas y plataformas de capacitación donde las plantillas fracasan.",
    capabilities: ["Portales B2B y contratistas", "Visualización operativa", "Plataformas educativas / OTEC", "Automatización con IA controlada"],
    ctaLabel: "Ver soluciones sectoriales",
    ctaHref: "/solutions/",
    accent: "#163CE2"
  },
  {
    id: "factory",
    code: "DOS-02",
    title: "ENIX Factory",
    audience: "Empresas, Startups y Equipos TI",
    summary: "Fábrica de software e ingeniería bajo demanda: construimos apps web y móviles, APIs, modernización y MVPs con código mantenible.",
    capabilities: ["Software a medida", "Integraciones ERP/CRM", "Arquitectura escalable", "Apps web y móviles"],
    ctaLabel: "Solicitar evaluación de ingeniería",
    ctaHref: "/contact/",
    accent: "#D4522A"
  },
  {
    id: "growth",
    code: "DOS-03",
    title: "ENIX Growth",
    audience: "Gerencias Comerciales y Negocios B2B/B2C",
    summary: "Adquisición medible, Google Ads, Meta Ads, SEO técnico, CRO y automatización CRM. Disciplina orientada a ingresos, no community management genérico.",
    capabilities: ["Google Ads & Meta Ads", "SEO técnico y Core Web Vitals", "Landing pages & CRO", "Analítica y CRM conectado"],
    ctaLabel: "Explorar Growth",
    ctaHref: "/marketing/",
    accent: "#156C56"
  },
  {
    id: "partners",
    code: "DOS-04",
    title: "ENIX Partners",
    audience: "Agencias Digitales, Estudios y Consultoras",
    summary: "Your clients. Our engineering. Desarrollo marca blanca bajo NDA estricto para potenciar tu agencia con ingeniería creativa, backend e IA.",
    capabilities: ["Confidencialidad NDA real", "Frontend creativo & WebGL", "Backend e integraciones", "Sprints y rescate de cuentas"],
    ctaLabel: "Activar alianza Partner",
    ctaHref: "/contact/",
    accent: "#163CE2"
  },
  {
    id: "rescue-sprints",
    code: "DOS-05",
    title: "Rescue & Sprints",
    audience: "Proyectos Detenidos u Objetivos Acotados",
    summary: "Intervenciones concretas con entregables verificables: rescate de plataformas lentas o rotas y Sprints de Discovery, Engineering, AI, Growth o Performance.",
    capabilities: ["Auditoría y rescate de código", "Discovery & Design Sprint", "Engineering & AI Sprint", "Performance Sprint"],
    ctaLabel: "Evaluar rescate o Sprint",
    ctaHref: "/contact/",
    accent: "#D4522A"
  },
  {
    id: "demos-scan",
    code: "DOS-06",
    title: "Demos & Opportunity Scan",
    audience: "Equipos que quieren ver evidencia antes de decidir",
    summary: "Prueba nuestras 3 simulaciones operativas en vivo (Reservas, Pedidos, Automatización IA) o pide un diagnóstico asistido real de tu presencia digital.",
    capabilities: ["Demo Reservas online", "Demo Gestión de pedidos", "Demo Automatización B2B", "Opportunity Scan asistido"],
    ctaLabel: "Probar demostraciones",
    ctaHref: "/demos/",
    accent: "#156C56"
  }
];

/**
 * Tactile Interactive Spring-Physics Blueprint Instrument (HTML5 Canvas 2D)
 * Lets visitors physically pull, bend, and excite an ultramarine engineering vector mesh
 * directly on the studio table — ZERO BoxGeometry, zero boilerplate 3D cubes.
 */
function SpringBlueprintInstrument() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [tension, setTension] = useState<"elastic" | "rigid">("elastic");
  const [paused, setPaused] = useState(false);
  const tensionRef = useRef(tension);
  const pausedRef = useRef(paused);

  useEffect(() => {
    tensionRef.current = tension;
  }, [tension]);

  useEffect(() => {
    pausedRef.current = paused;
  }, [paused]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      setPaused(true);
      pausedRef.current = true;
    }

    const COLS = 16;
    const ROWS = 10;
    const nodes = Array.from({ length: COLS * ROWS }, (_, idx) => ({
      col: idx % COLS,
      row: Math.floor(idx / COLS),
      ox: 0,
      oy: 0,
      vx: 0,
      vy: 0
    }));

    const ptr = { x: -999, y: -999, active: false };
    let width = 600;
    let height = 310;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = rect.width || 600;
      height = rect.height || 310;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const onMove = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      ptr.x = e.clientX - rect.left;
      ptr.y = e.clientY - rect.top;
      ptr.active = true;
    };
    const onLeave = () => {
      ptr.active = false;
    };

    canvas.addEventListener("pointermove", onMove, { passive: true });
    canvas.addEventListener("pointerleave", onLeave);
    window.addEventListener("resize", resize);

    let rafId: number | null = null;
    let t = 0;

    const draw = () => {
      if (!pausedRef.current && !document.hidden) {
        t += 0.025;
      }

      ctx.clearRect(0, 0, width, height);
      ctx.fillStyle = "#F7F6F1";
      ctx.fillRect(0, 0, width, height);

      const padX = 28;
      const padY = 26;
      const stepX = (width - padX * 2) / (COLS - 1);
      const stepY = (height - padY * 2) / (ROWS - 1);

      const springK = tensionRef.current === "elastic" ? 0.08 : 0.22;
      const damping = tensionRef.current === "elastic" ? 0.84 : 0.72;

      for (const n of nodes) {
        const bx = padX + n.col * stepX;
        const by = padY + n.row * stepY;

        if (!pausedRef.current) {
          const ambient = Math.sin(t + n.col * 0.45 + n.row * 0.35) * 4.5;
          let targetX = ambient * 0.45;
          let targetY = ambient;

          if (ptr.active) {
            const dx = bx + n.ox - ptr.x;
            const dy = by + n.oy - ptr.y;
            const dist = Math.hypot(dx, dy);
            const radius = 125;
            if (dist < radius && dist > 1) {
              const force = (1 - dist / radius) * 42;
              targetX += (dx / dist) * force;
              targetY += (dy / dist) * force;
            }
          }

          n.vx = (n.vx + (targetX - n.ox) * springK) * damping;
          n.vy = (n.vy + (targetY - n.oy) * springK) * damping;
          n.ox += n.vx;
          n.oy += n.vy;
        }
      }

      // Draw ultramarine deformed horizontal & vertical blueprint curves
      ctx.lineWidth = 1.15;
      ctx.strokeStyle = "rgba(22, 60, 226, 0.45)";
      for (let r = 0; r < ROWS; r++) {
        ctx.beginPath();
        for (let c = 0; c < COLS; c++) {
          const n = nodes[r * COLS + c];
          const x = padX + c * stepX + n.ox;
          const y = padY + r * stepY + n.oy;
          if (c === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
      for (let c = 0; c < COLS; c++) {
        ctx.beginPath();
        for (let r = 0; r < ROWS; r++) {
          const n = nodes[r * COLS + c];
          const x = padX + c * stepX + n.ox;
          const y = padY + r * stepY + n.oy;
          if (r === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }

      // Draw terracotta stress nodes where displacement is high
      for (const n of nodes) {
        const disp = Math.hypot(n.ox, n.oy);
        const x = padX + n.col * stepX + n.ox;
        const y = padY + n.row * stepY + n.oy;
        ctx.fillStyle = disp > 12 ? "#D4522A" : "#163CE2";
        ctx.beginPath();
        ctx.arc(x, y, disp > 12 ? 3.5 : 2, 0, Math.PI * 2);
        ctx.fill();
      }

      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);

    return () => {
      if (rafId !== null) cancelAnimationFrame(rafId);
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerleave", onLeave);
      window.removeEventListener("resize", resize);
    };
  }, []);

  return (
    <div style={{ border: "1.5px solid #163CE2", background: "#F7F6F1", display: "flex", flexDirection: "column" }}>
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          justifyContent: "space-between",
          alignItems: "center",
          gap: "0.5rem",
          padding: "0.65rem 0.9rem",
          borderBottom: "1px dashed #163CE2",
          fontFamily: "'JetBrains Mono Variable', monospace",
          fontSize: "0.7rem",
          color: "#163CE2"
        }}
      >
        <span>SPECIMEN B2 · CAMPO ELÁSTICO INTERACTIVO (ARRASTRA O MUEVE EL CURSOR)</span>
        <div style={{ display: "flex", gap: "0.4rem" }}>
          <button
            type="button"
            aria-pressed={tension === "elastic"}
            onClick={() => setTension(tension === "elastic" ? "rigid" : "elastic")}
            style={{
              border: "1px solid #163CE2",
              background: tension === "elastic" ? "#163CE2" : "transparent",
              color: tension === "elastic" ? "#FFFFFF" : "#163CE2",
              padding: "0.2rem 0.55rem",
              cursor: "pointer",
              fontSize: "0.68rem"
            }}
          >
            Física: {tension === "elastic" ? "Elástica" : "Rígida"}
          </button>
          <button
            type="button"
            onClick={() => setPaused((v) => !v)}
            style={{
              border: "1px solid #163CE2",
              background: "transparent",
              color: "#163CE2",
              padding: "0.2rem 0.55rem",
              cursor: "pointer",
              fontSize: "0.68rem"
            }}
          >
            {paused ? "▶" : "❚❚"}
          </button>
        </div>
      </div>
      <canvas
        ref={canvasRef}
        style={{ width: "100%", height: "280px", cursor: "crosshair", touchAction: "none" }}
        aria-label="Campo físico elástico interactivo en canvas 2D"
      />
    </div>
  );
}

/**
 * Concept C — THE OPEN STUDIO
 * Inspired by Universal Everything's exposed ultramarine architectural blueprint grid.
 * Tactile open workbench combining staggered typography, interactive spring instrument,
 * LIVE embedded Steve console right on the table, expandable commercial dossiers,
 * AND a 1-click Accessible Classic Index switch so hiring ENIX is effortless.
 */
export default function OpenStudioWorkbench() {
  const [viewMode, setViewMode] = useState<"studio" | "classic">("studio");
  const [openDossierId, setOpenDossierId] = useState<string>("industries");

  const activeDossier = DOSSIERS.find((d) => d.id === openDossierId) || DOSSIERS[0];

  return (
    <div className="os-page">
      {/* Exposed Blueprint Top Bar */}
      <header className="os-header">
        <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", flexWrap: "wrap" }}>
          {/* Applied Identity ID-04: 4-Unit Graphic Stamp */}
          <svg viewBox="0 0 120 120" width="32" height="32" fill="none" aria-hidden="true">
            <path d="M16 16H60V60H16V16Z" fill="#17181C" />
            <path d="M64 16H104A40 40 0 0 1 64 56V16Z" fill="#163CE2" />
            <path d="M16 64H56A40 40 0 0 1 16 104V64Z" fill="#17181C" />
            <circle cx="84" cy="84" r="20" stroke="#D4522A" strokeWidth="10" />
          </svg>
          <strong style={{ fontFamily: "'Bricolage Grotesque Variable', sans-serif", fontSize: "1.05rem", letterSpacing: "0.1em" }}>
            ENIX / OPEN STUDIO
          </strong>
          <a href="/playground/" className="os-mono-link">
            ← Playground · Concepto C
          </a>
        </div>

        <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "0.5rem" }}>
          <div role="group" aria-label="Modo de navegación del estudio" style={{ display: "inline-flex", border: "1.5px solid #163CE2" }}>
            <button
              type="button"
              aria-pressed={viewMode === "studio"}
              onClick={() => setViewMode("studio")}
              style={{
                padding: "0.42rem 0.85rem",
                border: "none",
                cursor: "pointer",
                fontFamily: "'JetBrains Mono Variable', monospace",
                fontSize: "0.72rem",
                background: viewMode === "studio" ? "#163CE2" : "transparent",
                color: viewMode === "studio" ? "#FFFFFF" : "#163CE2"
              }}
            >
              Mesa Interactiva
            </button>
            <button
              type="button"
              aria-pressed={viewMode === "classic"}
              onClick={() => setViewMode("classic")}
              style={{
                padding: "0.42rem 0.85rem",
                border: "none",
                borderLeft: "1px solid #163CE2",
                cursor: "pointer",
                fontFamily: "'JetBrains Mono Variable', monospace",
                fontSize: "0.72rem",
                background: viewMode === "classic" ? "#163CE2" : "transparent",
                color: viewMode === "classic" ? "#FFFFFF" : "#163CE2"
              }}
            >
              Índice Clásico Accesible
            </button>
          </div>
          <a
            href="/contact/"
            style={{
              background: "#D4522A",
              color: "#FFFFFF",
              padding: "0.48rem 1rem",
              textDecoration: "none",
              fontWeight: 700,
              fontSize: "0.84rem"
            }}
          >
            Contratar equipo →
          </a>
        </div>
      </header>

      {/* Main Blueprint Canvas */}
      <main className="os-canvas">
        {/* Coordinate Header Strip (Universal Everything spirit) */}
        <div className="os-coords" aria-hidden="true">
          <span>COL A · TESIS</span>
          <span>COL B · EXPERIMENTACIÓN</span>
          <span>COL C · STEVE EN VIVO</span>
          <span>COL D · DOSSIERS COMERCIALES</span>
        </div>

        {viewMode === "studio" ? (
          <>
            {/* Row 1: Staggered Asymmetric Opening + Live Interactive Spring Specimen */}
            <section className="os-stagger-grid">
              <div className="os-cell os-thesis-col">
                <span className="os-badge">TALLER ABIERTO · CHILE → GLOBAL</span>
                <h1 className="os-title">
                  No te prometemos lo que hacemos.<br />
                  <span>Te dejamos probar el taller.</span>
                </h1>
                <p className="os-lead">
                  Explora nuestras capacidades de <strong>Industries, Factory, Growth y Partners</strong>, manipula nuestros instrumentos de ingeniería creativa o conversa directamente con <strong>Steve</strong> aquí mismo sobre la mesa.
                </p>
                <div style={{ display: "flex", flexWrap: "wrap", gap: "0.65rem", marginTop: "0.5rem" }}>
                  <a href="/contact/" className="os-btn-primary">Hablar con un humano →</a>
                  <a href="/demos/" className="os-btn-ghost">Abrir 3 demos operativas</a>
                </div>
              </div>

              <div className="os-cell os-instrument-col">
                <SpringBlueprintInstrument />
                <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "0.5rem", marginTop: "0.75rem" }}>
                  <a href="/demos/bookings/" className="os-mini-tile">
                    <span>SIM-01</span>
                    <strong>Reservas</strong>
                  </a>
                  <a href="/demos/order-management/" className="os-mini-tile">
                    <span>SIM-02</span>
                    <strong>Pedidos B2B</strong>
                  </a>
                  <a href="/demos/automation/" className="os-mini-tile">
                    <span>SIM-03</span>
                    <strong>IA & CRM</strong>
                  </a>
                </div>
              </div>
            </section>

            {/* Row 2: Tactile Expandable Commercial Dossiers + LIVE EMBEDDED STEVE CONSOLE */}
            <section className="os-workbench-row">
              {/* Left: Expandable Physical-Style Dossier Folders */}
              <div className="os-dossiers-pane">
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.85rem" }}>
                  <span className="os-badge">CARPETAS DE SERVICIO · SELECCIONA UNA</span>
                  <span style={{ fontFamily: "'JetBrains Mono Variable', monospace", fontSize: "0.7rem", color: "#163CE2" }}>
                    {activeDossier.code} ABIERTA
                  </span>
                </div>

                <div className="os-folder-tabs" role="tablist" aria-label="Carpetas de capacidades ENIX">
                  {DOSSIERS.map((dos) => {
                    const isOpen = dos.id === openDossierId;
                    return (
                      <button
                        key={dos.id}
                        type="button"
                        role="tab"
                        aria-selected={isOpen}
                        onClick={() => setOpenDossierId(dos.id)}
                        className={`os-folder-tab ${isOpen ? "is-open" : ""}`}
                        style={{ borderTopColor: isOpen ? dos.accent : undefined }}
                      >
                        <span>{dos.code}</span>
                        <strong>{dos.title}</strong>
                      </button>
                    );
                  })}
                </div>

                <article
                  role="tabpanel"
                  style={{
                    border: "1.5px solid #163CE2",
                    background: "#FFFFFF",
                    padding: "clamp(1.25rem, 2.5vw, 2rem)",
                    display: "flex",
                    flexDirection: "column",
                    gap: "1rem"
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: "0.5rem" }}>
                    <span style={{ fontFamily: "'JetBrains Mono Variable', monospace", fontSize: "0.72rem", color: activeDossier.accent, fontWeight: 700 }}>
                      {activeDossier.code} · {activeDossier.audience}
                    </span>
                  </div>
                  <h2 style={{ fontFamily: "'Bricolage Grotesque Variable', sans-serif", fontSize: "clamp(1.6rem, 2.8vw, 2.25rem)", margin: 0, letterSpacing: "-0.03em" }}>
                    {activeDossier.title}
                  </h2>
                  <p style={{ margin: 0, color: "#434650", lineHeight: 1.6, fontSize: "0.98rem" }}>
                    {activeDossier.summary}
                  </p>
                  <ul style={{ listStyle: "none", padding: "0.9rem 0", margin: 0, borderBlock: "1px dashed rgba(22, 60, 226, 0.35)", display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))", gap: "0.5rem" }}>
                    {activeDossier.capabilities.map((cap) => (
                      <li key={cap} style={{ fontSize: "0.88rem", color: "#17181C" }}>
                        <span style={{ color: activeDossier.accent, fontFamily: "'JetBrains Mono Variable', monospace", marginRight: "0.4rem" }}>+</span>
                        {cap}
                      </li>
                    ))}
                  </ul>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: "0.75rem", alignItems: "center" }}>
                    <a href={activeDossier.ctaHref} className="os-btn-primary">
                      {activeDossier.ctaLabel} →
                    </a>
                    <a href="/create-project/" style={{ fontFamily: "'JetBrains Mono Variable', monospace", fontSize: "0.74rem", color: "#163CE2" }}>
                      Abrir ficha completa →
                    </a>
                  </div>
                </article>
              </div>

              {/* Right: LIVE EMBEDDED STEVE WORKBENCH (First-Class Visible Product!) */}
              <div className="os-steve-pane">
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.85rem" }}>
                  <span className="os-badge" style={{ background: "#D4522A", color: "#FFFFFF" }}>
                    STEVE EN VIVO · ASESOR COMERCIAL INTEGRADO
                  </span>
                  <span style={{ fontFamily: "'JetBrains Mono Variable', monospace", fontSize: "0.7rem", color: "#575B69" }}>
                    OPCIONAL · DIRECTO EN MESA
                  </span>
                </div>
                <div style={{ height: 470 }}>
                  <SteveLiveDrawer theme="studio" embedded={true} pageId="/playground/open-studio/" />
                </div>
              </div>
            </section>
          </>
        ) : (
          /* Accessible Classic Index Mode (Zero friction, keyboard-first) */
          <section style={{ padding: "2rem clamp(1rem, 3vw, 2.5rem)", maxWidth: 1180, marginInline: "auto" }}>
            <h1 style={{ fontFamily: "'Bricolage Grotesque Variable', sans-serif", fontSize: "clamp(2rem, 4vw, 3rem)", margin: "0 0 0.75rem" }}>
              Índice Directo de Capacidades — ENIX Studio
            </h1>
            <p style={{ color: "#434650", marginBottom: "2rem", maxWidth: "60ch" }}>
              Vista accesible sin interacciones espaciales ni canvas. Accede a cualquier disciplina, a Steve o al contacto directo.
            </p>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(290px, 1fr))", gap: "1rem" }}>
              {DOSSIERS.map((dos) => (
                <article key={dos.id} style={{ border: "1.5px solid #163CE2", background: "#FFFFFF", padding: "1.35rem", display: "flex", flexDirection: "column", gap: "0.65rem" }}>
                  <span style={{ fontFamily: "'JetBrains Mono Variable', monospace", fontSize: "0.72rem", color: dos.accent }}>{dos.code} · {dos.audience}</span>
                  <h2 style={{ margin: 0, fontFamily: "'Bricolage Grotesque Variable', sans-serif", fontSize: "1.3rem" }}>{dos.title}</h2>
                  <p style={{ margin: 0, fontSize: "0.9rem", color: "#434650", lineHeight: 1.5 }}>{dos.summary}</p>
                  <a href={dos.ctaHref} style={{ marginTop: "auto", color: "#163CE2", fontWeight: 700, fontSize: "0.88rem" }}>{dos.ctaLabel} →</a>
                </article>
              ))}
            </div>
          </section>
        )}
      </main>

      <style>{`
        .os-page {
          min-height: 100vh;
          background-color: #F7F6F1;
          color: #17181C;
          background-image:
            linear-gradient(to right, rgba(22, 60, 226, 0.11) 1px, transparent 1px),
            linear-gradient(to bottom, rgba(22, 60, 226, 0.08) 1px, transparent 1px);
          background-size: 25% 120px;
        }
        .os-header {
          position: sticky;
          top: 0;
          z-index: 45;
          background: rgba(247, 246, 241, 0.96);
          border-bottom: 1.5px solid #163CE2;
          padding: 0.75rem clamp(1rem, 3vw, 2.25rem);
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          justify-content: space-between;
          gap: 0.75rem;
        }
        .os-mono-link {
          font-family: 'JetBrains Mono Variable', monospace;
          font-size: 0.72rem;
          text-transform: uppercase;
          letter-spacing: 0.06em;
          color: #163CE2;
          text-decoration: none;
          border-left: 1px solid rgba(22, 60, 226, 0.35);
          padding-left: 0.75rem;
        }
        .os-coords {
          display: grid;
          grid-template-columns: repeat(4, 1fr);
          border-bottom: 1px dashed #163CE2;
          font-family: 'JetBrains Mono Variable', monospace;
          font-size: 0.68rem;
          letter-spacing: 0.1em;
          color: #163CE2;
        }
        .os-coords span {
          padding: 0.45rem 0.9rem;
          border-right: 1px dashed rgba(22, 60, 226, 0.4);
        }
        .os-stagger-grid {
          display: grid;
          grid-template-columns: minmax(0, 1fr) minmax(0, 1.15fr);
          border-bottom: 1.5px solid #163CE2;
        }
        .os-cell {
          padding: clamp(1.5rem, 3vw, 2.75rem);
        }
        .os-thesis-col {
          border-right: 1px dashed #163CE2;
          display: flex;
          flex-direction: column;
          justify-content: flex-start;
          gap: 1.1rem;
        }
        .os-instrument-col {
          padding-top: clamp(2rem, 5vw, 4.25rem);
        }
        .os-badge {
          align-self: flex-start;
          font-family: 'JetBrains Mono Variable', monospace;
          font-size: 0.7rem;
          letter-spacing: 0.08em;
          text-transform: uppercase;
          padding: 0.25rem 0.6rem;
          background: #163CE2;
          color: #FFFFFF;
        }
        .os-title {
          font-family: 'Bricolage Grotesque Variable', sans-serif;
          font-size: clamp(2.15rem, 4.4vw, 3.85rem);
          line-height: 0.98;
          letter-spacing: -0.04em;
          margin: 0;
        }
        .os-title span {
          color: #163CE2;
          font-family: 'Fraunces Variable', serif;
          font-style: italic;
          font-weight: 500;
        }
        .os-lead {
          margin: 0;
          color: #434650;
          font-size: 1.04rem;
          line-height: 1.6;
          max-width: 52ch;
        }
        .os-btn-primary {
          display: inline-flex;
          align-items: center;
          padding: 0.72rem 1.25rem;
          background: #163CE2;
          color: #FFFFFF;
          text-decoration: none;
          font-weight: 600;
          font-size: 0.9rem;
        }
        .os-btn-ghost {
          display: inline-flex;
          align-items: center;
          padding: 0.72rem 1.2rem;
          border: 1.5px solid #17181C;
          color: #17181C;
          text-decoration: none;
          font-weight: 600;
          font-size: 0.9rem;
        }
        .os-mini-tile {
          border: 1px solid #163CE2;
          background: #FFFFFF;
          padding: 0.65rem 0.75rem;
          text-decoration: none;
          color: #17181C;
          display: flex;
          flex-direction: column;
          gap: 0.2rem;
        }
        .os-mini-tile span {
          font-family: 'JetBrains Mono Variable', monospace;
          font-size: 0.66rem;
          color: #163CE2;
        }
        .os-mini-tile strong {
          font-family: 'Bricolage Grotesque Variable', sans-serif;
          font-size: 0.92rem;
        }
        .os-workbench-row {
          display: grid;
          grid-template-columns: minmax(0, 1.15fr) minmax(0, 0.85fr);
          gap: 0;
        }
        .os-dossiers-pane {
          padding: clamp(1.5rem, 3vw, 2.5rem);
          border-right: 1px dashed #163CE2;
        }
        .os-steve-pane {
          padding: clamp(1.5rem, 3vw, 2.5rem);
          background: rgba(255, 255, 255, 0.55);
        }
        .os-folder-tabs {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 0.35rem;
          margin-bottom: -1.5px;
        }
        .os-folder-tab {
          text-align: left;
          padding: 0.65rem 0.75rem;
          border: 1px solid rgba(22, 60, 226, 0.35);
          border-top: 3px solid transparent;
          background: #EFECE3;
          color: #434650;
          cursor: pointer;
          display: flex;
          flex-direction: column;
          gap: 0.15rem;
        }
        .os-folder-tab span {
          font-family: 'JetBrains Mono Variable', monospace;
          font-size: 0.64rem;
        }
        .os-folder-tab strong {
          font-family: 'Bricolage Grotesque Variable', sans-serif;
          font-size: 0.86rem;
        }
        .os-folder-tab.is-open {
          background: #FFFFFF;
          color: #17181C;
          border-color: #163CE2;
          border-bottom-color: #FFFFFF;
          position: relative;
          z-index: 2;
        }
        @media (max-width: 980px) {
          .os-coords { display: none; }
          .os-stagger-grid,
          .os-workbench-row {
            grid-template-columns: 1fr;
          }
          .os-thesis-col,
          .os-dossiers-pane {
            border-right: none;
            border-bottom: 1.5px solid #163CE2;
          }
          .os-instrument-col {
            padding-top: 1.5rem;
          }
        }
        @media (max-width: 600px) {
          .os-folder-tabs {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }
        }
      `}</style>
    </div>
  );
}
