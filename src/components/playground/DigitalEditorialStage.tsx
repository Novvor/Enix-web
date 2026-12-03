import React, { useState } from "react";
import SteveLiveDrawer from "./SteveLiveDrawer";

interface ProgramRow {
  code: string;
  name: string;
  tag: string;
  thesis: string;
  deliverable: string;
  accentBg: string;
  accentInk: string;
  href: string;
}

const PROGRAMS: ProgramRow[] = [
  {
    code: "01",
    name: "ENIX Industries",
    tag: "Industria · Minería · Educación",
    thesis: "Digitalizamos operaciones críticas en terreno, portales de contratistas y plataformas educativas donde el software genérico falla.",
    deliverable: "Portales B2B, visualización operativa e IA aplicada",
    accentBg: "#E84118",
    accentInk: "#FAF6EE",
    href: "/solutions/"
  },
  {
    code: "02",
    name: "ENIX Factory",
    tag: "Software · Apps · Rescate · Sprints",
    thesis: "Fábrica de ingeniería senior bajo demanda: construimos desde cero, integramos APIs o rescatamos sistemas detenidos.",
    deliverable: "Apps web/móviles, arquitectura limpia y Sprints acotados",
    accentBg: "#11100F",
    accentInk: "#E8FF47",
    href: "/contact/"
  },
  {
    code: "03",
    name: "ENIX Growth",
    tag: "Adquisición · SEO Técnico · CRO · CRM",
    thesis: "Crecimiento empresarial medible mediante pauta pagada, posicionamiento técnico, experimentación y automatización comercial.",
    deliverable: "Google/Meta Ads, SEO técnico, analítica y Opportunity Scan",
    accentBg: "#163CE2",
    accentInk: "#FAF6EE",
    href: "/marketing/"
  },
  {
    code: "04",
    name: "ENIX Partners",
    tag: "Marca Blanca para Agencias y Consultoras",
    thesis: "Tu equipo de ingeniería creativa, WebGL, backend e IA operando bajo NDA estricto detrás de tu relación comercial.",
    deliverable: "Capacidad senior por proyecto o Sprint, 100% confidencial",
    accentBg: "#0D2622",
    accentInk: "#C7F238",
    href: "/contact/"
  },
  {
    code: "05",
    name: "ENIX Experiences & Lab",
    tag: "WebGL · Configuradores · Showrooms",
    thesis: "Sitios de lanzamiento, catálogos interactivos y visualización de maquinaria que posicionan a tu marca en otra liga.",
    deliverable: "Creative coding, identidad cinética y prototipos interactivos",
    accentBg: "#D4A359",
    accentInk: "#11100F",
    href: "/demos/"
  }
];

/**
 * Concept B — DIGITAL EDITORIAL
 * ZERO WebGL! Pure contemporary graphic design poster in motion inspired by
 * DEMO Festival (2x2 monumental elastic quadrant), COLLINS (editorial monograph +
 * hairline program index + sudden full-bleed vermilion spread), and ManvsMachine (sharp 0px mosaic).
 * Extraordinary even as a static screenshot.
 */
export default function DigitalEditorialStage() {
  const [pointer, setPointer] = useState({ x: 0.5, y: 0.5 });
  const [activeProgram, setActiveProgram] = useState(0);
  const [kineticOn, setKineticOn] = useState(true);

  const selected = PROGRAMS[activeProgram];
  const enWeight = kineticOn ? Math.round(350 + pointer.x * 550) : 700;
  const ixWeight = kineticOn ? Math.round(800 - pointer.x * 420) : 800;
  const splitPercent = kineticOn ? 46 + (pointer.x - 0.5) * 14 : 50;

  return (
    <div style={{ background: "#F5EFE6", color: "#11100F", minHeight: "100vh" }}>
      {/* Top Swiss Editorial Strip */}
      <header
        style={{
          position: "sticky",
          top: 0,
          zIndex: 45,
          background: "#F5EFE6",
          borderBottom: "1.5px solid #11100F",
          padding: "0.75rem clamp(1rem, 3vw, 2.5rem)",
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "0.75rem"
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "0.85rem" }}>
          {/* Applied Identity ID-05: Editorial Quadrant */}
          <svg viewBox="0 0 120 120" width="32" height="32" fill="none" aria-hidden="true">
            <rect x="6" y="6" width="108" height="108" stroke="#11100F" strokeWidth="6" />
            <line x1="6" y1="60" x2="114" y2="60" stroke="#11100F" strokeWidth="4" />
            <text x="18" y="51" fill="#11100F" fontFamily="'Fraunces Variable', serif" fontWeight="700" fontSize="42" fontStyle="italic">EN</text>
            <text x="50" y="102" fill="#E84118" fontFamily="'Bricolage Grotesque Variable', sans-serif" fontWeight="800" fontSize="42">IX</text>
          </svg>
          <a
            href="/playground/"
            style={{
              fontFamily: "'JetBrains Mono Variable', monospace",
              fontSize: "0.72rem",
              letterSpacing: "0.08em",
              textTransform: "uppercase",
              color: "#11100F",
              textDecoration: "none"
            }}
          >
            ← Playground · Concepto B (Digital Editorial)
          </a>
        </div>

        <nav aria-label="Navegación editorial" style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "1.1rem" }}>
          <a href="#programs" style={{ color: "#11100F", textDecoration: "none", fontSize: "0.86rem", fontWeight: 600 }}>Disciplinas</a>
          <a href="#partners-spread" style={{ color: "#11100F", textDecoration: "none", fontSize: "0.86rem", fontWeight: 600 }}>Partners</a>
          <a href="/demos/" style={{ color: "#11100F", textDecoration: "none", fontSize: "0.86rem", fontWeight: 600 }}>Demos</a>
          <a href="/create-project/" style={{ color: "#E84118", textDecoration: "none", fontSize: "0.86rem", fontWeight: 700 }}>Steve</a>
          <a
            href="/contact/"
            style={{
              background: "#11100F",
              color: "#E8FF47",
              padding: "0.48rem 1rem",
              textDecoration: "none",
              fontFamily: "'JetBrains Mono Variable', monospace",
              fontSize: "0.74rem",
              letterSpacing: "0.08em",
              textTransform: "uppercase",
              fontWeight: 700
            }}
          >
            Contactar →
          </a>
        </nav>
      </header>

      {/* ===================================================================
          PLATE 01 — MONUMENTAL 2x2 LIVING GRAPHIC POSTER (DEMO + COLLINS)
          Zero WebGL · Extraordinary even in a static screenshot
         =================================================================== */}
      <section
        onPointerMove={(e) => {
          if (!kineticOn) return;
          const rect = e.currentTarget.getBoundingClientRect();
          setPointer({
            x: Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width)),
            y: Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height))
          });
        }}
        className="ed-poster-grid"
      >
        {/* Top-Left Quadrant: Sculptural Elastic Serif "EN" */}
        <div className="ed-cell ed-cell-tl" style={{ flexBasis: `${splitPercent}%` }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <span className="ed-mono">EDICIÓN 03 · CHILE / GLOBAL</span>
            <button
              type="button"
              onClick={() => setKineticOn((v) => !v)}
              style={{
                border: "1px solid #11100F",
                background: "transparent",
                padding: "0.25rem 0.6rem",
                fontFamily: "'JetBrains Mono Variable', monospace",
                fontSize: "0.68rem",
                cursor: "pointer"
              }}
            >
              {kineticOn ? "❚❚ Fijar poster" : "▶ Activar cinética"}
            </button>
          </div>
          <div
            aria-hidden="true"
            style={{
              fontFamily: "'Fraunces Variable', serif",
              fontStyle: "italic",
              fontVariationSettings: `"wght" ${enWeight}, "opsz" 144`,
              fontSize: "clamp(5.4rem, 14.5vw, 13rem)",
              lineHeight: 0.78,
              letterSpacing: "-0.06em",
              color: "#11100F",
              userSelect: "none"
            }}
          >
            EN
          </div>
        </div>

        {/* Top-Right Quadrant: Kinetic SVG Optical Poster Plate (Vermilion + Chartreuse) */}
        <div className="ed-cell ed-cell-tr">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", color: "#FAF6EE" }}>
            <span className="ed-mono" style={{ color: "#E8FF47" }}>NO SOMOS OTRA AGENCIA</span>
            <span className="ed-mono" style={{ color: "#FAF6EE" }}>00% PLANTILLAS</span>
          </div>
          {/* Bespoke SVG Graphic Art Plate (responds to pointer Y) */}
          <svg
            viewBox="0 0 420 210"
            style={{ width: "100%", height: "auto", marginBlock: "auto" }}
            role="img"
            aria-label="Composición gráfica cinética ENIX"
          >
            {[0, 1, 2, 3, 4, 5, 6].map((idx) => {
              const offset = kineticOn ? (pointer.y - 0.5) * (idx - 3) * 14 : 0;
              return (
                <path
                  key={idx}
                  d={`M0 ${24 + idx * 27} Q ${140 + offset * 2} ${6 + idx * 27 + offset}, 210 ${24 + idx * 27} T 420 ${24 + idx * 27}`}
                  fill="none"
                  stroke={idx === 3 ? "#E8FF47" : "#FAF6EE"}
                  strokeWidth={idx === 3 ? "8" : "2.5"}
                />
              );
            })}
            <circle
              cx={210 + (kineticOn ? (pointer.x - 0.5) * 90 : 0)}
              cy={105 + (kineticOn ? (pointer.y - 0.5) * 40 : 0)}
              r="34"
              fill="#11100F"
              stroke="#E8FF47"
              strokeWidth="4"
            />
          </svg>
          <p style={{ margin: 0, color: "#FAF6EE", fontSize: "0.95rem", lineHeight: 1.45, maxWidth: "42ch" }}>
            <strong>Ingeniería creativa, software a medida y crecimiento medible</strong> unidos en un solo estudio internacional.
          </p>
        </div>

        {/* Bottom-Left Quadrant: Editorial Commercial Thesis + Direct Actions */}
        <div className="ed-cell ed-cell-bl">
          <h1
            style={{
              fontFamily: "'Fraunces Variable', serif",
              fontSize: "clamp(1.85rem, 3.4vw, 3.15rem)",
              lineHeight: 1.05,
              letterSpacing: "-0.03em",
              margin: "0 0 1rem",
              fontWeight: 600
            }}
          >
            Convertimos desafíos complejos en sistemas que lideran su categoría.
          </h1>
          <p style={{ margin: "0 0 1.5rem", fontSize: "1rem", color: "#443F38", lineHeight: 1.55, maxWidth: "52ch" }}>
            Operamos en tres frentes —<strong>Industries, Factory y Growth</strong>— más ingeniería marca blanca para agencias (<strong>Partners</strong>) y nuestro asesor interactivo <strong>Steve</strong>.
          </p>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "0.75rem" }}>
            <a
              href="/contact/"
              style={{
                background: "#11100F",
                color: "#FAF6EE",
                padding: "0.8rem 1.4rem",
                textDecoration: "none",
                fontWeight: 600,
                fontSize: "0.92rem"
              }}
            >
              Presentar un proyecto →
            </a>
            <a
              href="#partners-spread"
              style={{
                border: "1.5px solid #11100F",
                color: "#11100F",
                padding: "0.8rem 1.3rem",
                textDecoration: "none",
                fontWeight: 600,
                fontSize: "0.92rem"
              }}
            >
              Soy agencia / Partner
            </a>
          </div>
        </div>

        {/* Bottom-Right Quadrant: Monumental Grotesque "IX" + Live Coordinates */}
        <div className="ed-cell ed-cell-br">
          <div
            aria-hidden="true"
            style={{
              fontFamily: "'Bricolage Grotesque Variable', sans-serif",
              fontVariationSettings: `"wght" ${ixWeight}`,
              fontSize: "clamp(5.4rem, 14.5vw, 13rem)",
              lineHeight: 0.78,
              letterSpacing: "-0.06em",
              color: "#11100F",
              alignSelf: "flex-end",
              userSelect: "none"
            }}
          >
            IX
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: "0.5rem", borderTop: "1px solid #11100F", paddingTop: "0.65rem" }}>
            <span className="ed-mono">INDUSTRIES · FACTORY · GROWTH</span>
            <span className="ed-mono">ZERO WEBGL · 100% GRÁFICO</span>
          </div>
        </div>
      </section>

      {/* ===================================================================
          PLATE 02 — COLLINS-INSPIRED HAIRLINE PROGRAM INDEX (ZERO CARDS!)
         =================================================================== */}
      <section id="programs" style={{ padding: "clamp(3rem, 7vw, 6rem) clamp(1.15rem, 3.5vw, 3rem)", borderBottom: "1.5px solid #11100F" }}>
        <div style={{ maxWidth: 1380, marginInline: "auto" }}>
          <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "flex-end", gap: "1rem", marginBottom: "2.25rem" }}>
            <div>
              <span className="ed-mono">ÍNDICE DE CAPACIDADES · SIN TARJETAS GENÉRICAS</span>
              <h2 style={{ fontFamily: "'Fraunces Variable', serif", fontSize: "clamp(2rem, 4.2vw, 3.6rem)", margin: "0.5rem 0 0", lineHeight: 1.02, letterSpacing: "-0.03em" }}>
                Cinco programas construidos para mover negocio.
              </h2>
            </div>
            <span className="ed-mono">SELECCIONA UNA FILA PARA INSPECCIONAR</span>
          </div>

          <div className="ed-index-layout">
            {/* Hairline interactive rows */}
            <div style={{ borderTop: "1.5px solid #11100F" }}>
              {PROGRAMS.map((prog, idx) => {
                const isSelected = idx === activeProgram;
                return (
                  <button
                    key={prog.code}
                    type="button"
                    onMouseEnter={() => setActiveProgram(idx)}
                    onFocus={() => setActiveProgram(idx)}
                    onClick={() => setActiveProgram(idx)}
                    style={{
                      width: "100%",
                      textAlign: "left",
                      display: "grid",
                      gridTemplateColumns: "48px 1fr auto",
                      alignItems: "center",
                      gap: "1rem",
                      padding: "1.25rem 0.75rem",
                      border: "none",
                      borderBottom: "1.5px solid #11100F",
                      background: isSelected ? "#11100F" : "transparent",
                      color: isSelected ? "#FAF6EE" : "#11100F",
                      cursor: "pointer",
                      transition: "background-color 160ms ease, color 160ms ease"
                    }}
                  >
                    <span className="ed-mono" style={{ color: isSelected ? "#E8FF47" : "#6A635A" }}>{prog.code}</span>
                    <span>
                      <strong style={{ display: "block", fontFamily: "'Bricolage Grotesque Variable', sans-serif", fontSize: "clamp(1.2rem, 2.2vw, 1.75rem)", letterSpacing: "-0.02em" }}>
                        {prog.name}
                      </strong>
                      <span style={{ fontSize: "0.84rem", opacity: 0.78 }}>{prog.tag}</span>
                    </span>
                    <span className="ed-mono" style={{ color: isSelected ? "#E8FF47" : "#11100F" }}>→</span>
                  </button>
                );
              })}
            </div>

            {/* Active Editorial Poster Specimen */}
            <aside
              style={{
                background: selected.accentBg,
                color: selected.accentInk,
                padding: "clamp(1.75rem, 3.5vw, 2.75rem)",
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-between",
                gap: "1.5rem",
                minHeight: 360,
                transition: "background-color 260ms ease, color 260ms ease"
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "1rem", flexWrap: "wrap" }}>
                <span className="ed-mono" style={{ color: "inherit", opacity: 0.85, whiteSpace: "nowrap" }}>PROGRAMA {selected.code}</span>
                <span className="ed-mono" style={{ color: "inherit", opacity: 0.85 }}>{selected.tag}</span>
              </div>
              <div>
                <h3 style={{ fontFamily: "'Fraunces Variable', serif", fontSize: "clamp(1.75rem, 3vw, 2.5rem)", lineHeight: 1.08, margin: "0 0 1rem" }}>
                  {selected.thesis}
                </h3>
                <p style={{ margin: 0, fontFamily: "'JetBrains Mono Variable', monospace", fontSize: "0.8rem", opacity: 0.9 }}>
                  ENTREGABLE: {selected.deliverable}
                </p>
              </div>
              <a
                href={selected.href}
                style={{
                  alignSelf: "flex-start",
                  padding: "0.7rem 1.25rem",
                  background: selected.accentInk,
                  color: selected.accentBg,
                  textDecoration: "none",
                  fontWeight: 700,
                  fontSize: "0.88rem"
                }}
              >
                Abrir {selected.name} →
              </a>
            </aside>
          </div>
        </div>
      </section>

      {/* ===================================================================
          PLATE 03 — SUDDEN FULL-BLEED VERMILION MONOGRAPH SPREAD (PARTNERS)
         =================================================================== */}
      <section id="partners-spread" style={{ background: "#E84118", color: "#FAF6EE", padding: "clamp(3.5rem, 8vw, 6.5rem) clamp(1.15rem, 3.5vw, 3rem) clamp(6rem, 10vw, 7.5rem)" }}>
        <div style={{ maxWidth: 1380, marginInline: "auto", display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: "2.5rem", alignItems: "end" }}>
          <div>
            <span className="ed-mono" style={{ color: "#11100F", background: "#E8FF47", padding: "0.25rem 0.6rem", display: "inline-block", marginBottom: "1rem" }}>
              ENIX PARTNERS · AGENCIAS & CONSULTORAS
            </span>
            <h2 style={{ fontFamily: "'Fraunces Variable', serif", fontSize: "clamp(2.6rem, 6.2vw, 5.4rem)", lineHeight: 0.94, letterSpacing: "-0.04em", margin: 0 }}>
              Your clients.<br />
              <em>Our engineering.</em>
            </h2>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
            <p style={{ margin: 0, fontSize: "1.12rem", lineHeight: 1.6, maxWidth: "48ch" }}>
              Ejecutamos software a medida, sitios interactivos, integraciones y rescate técnico bajo estricta confidencialidad NDA. Nunca competimos por tus cuentas.
            </p>
            <div style={{ display: "flex", flexWrap: "wrap", gap: "0.75rem" }}>
              <a href="/contact/" style={{ background: "#11100F", color: "#FAF6EE", padding: "0.85rem 1.5rem", textDecoration: "none", fontWeight: 700 }}>
                Solicitar alianza marca blanca →
              </a>
              <a href="/create-project/" style={{ border: "1.5px solid #FAF6EE", color: "#FAF6EE", padding: "0.85rem 1.4rem", textDecoration: "none", fontWeight: 600 }}>
                Estructurar alcance con Steve
              </a>
            </div>
          </div>
        </div>
      </section>

      <SteveLiveDrawer theme="editorial" pageId="/playground/digital-editorial/" triggerLabel="Steve · Studio Desk" />

      <style>{`
        .ed-mono {
          font-family: 'JetBrains Mono Variable', monospace;
          font-size: 0.72rem;
          letter-spacing: 0.1em;
          text-transform: uppercase;
        }
        .ed-poster-grid {
          display: grid;
          grid-template-columns: minmax(0, 1.05fr) minmax(0, 0.95fr);
          min-height: calc(100dvh - 58px);
          border-bottom: 1.5px solid #11100F;
        }
        .ed-cell {
          padding: clamp(1.25rem, 3vw, 2.5rem);
          display: flex;
          flex-direction: column;
          justify-content: space-between;
          gap: 1.25rem;
        }
        .ed-cell-tl {
          border-right: 1.5px solid #11100F;
          border-bottom: 1.5px solid #11100F;
          background: #F5EFE6;
        }
        .ed-cell-tr {
          border-bottom: 1.5px solid #11100F;
          background: #E84118;
        }
        .ed-cell-bl {
          border-right: 1.5px solid #11100F;
          background: #FAF6EE;
        }
        .ed-cell-br {
          background: #E8FF47;
        }
        .ed-index-layout {
          display: grid;
          grid-template-columns: minmax(0, 1.15fr) minmax(0, 0.85fr);
          gap: 2.5rem;
          align-items: start;
        }
        @media (max-width: 900px) {
          .ed-poster-grid {
            grid-template-columns: 1fr;
            min-height: auto;
          }
          .ed-cell-tl,
          .ed-cell-bl {
            border-right: none;
          }
          .ed-cell-bl {
            border-bottom: 1.5px solid #11100F;
          }
          .ed-index-layout {
            grid-template-columns: 1fr;
          }
        }
      `}</style>
    </div>
  );
}
