import React, { useEffect, useRef, useState } from "react";

type PaletteId = "vermilion" | "mineral" | "blueprint";

interface PaletteSpec {
  id: PaletteId;
  name: string;
  tagline: string;
  bg: string;
  surface: string;
  ink: string;
  muted: string;
  accent: string;
  accentAlt: string;
  accentInk: string;
  swatches: { name: string; hex: string }[];
}

const PALETTES: PaletteSpec[] = [
  {
    id: "vermilion",
    name: "Sistema I — Papel & Bermellón Editorial",
    tagline: "Inspirado en imprenta suiza contemporánea y cine editorial. Cero negro+azul.",
    bg: "#F4EFE6",
    surface: "#FAF7F1",
    ink: "#131210",
    muted: "#5C554C",
    accent: "#E33D19",
    accentAlt: "#C7A97C",
    accentInk: "#FAF7F1",
    swatches: [
      { name: "Papel Crudo", hex: "#F4EFE6" },
      { name: "Tinta Carbón", hex: "#131210" },
      { name: "Bermellón", hex: "#E33D19" },
      { name: "Arena Editorial", hex: "#C7A97C" }
    ]
  },
  {
    id: "mineral",
    name: "Sistema II — Pino Abisal & Lima Mineral",
    tagline: "Sofisticación orgánica y alta tecnología sin caer en neón genérico.",
    bg: "#F6F7F3",
    surface: "#0D2420",
    ink: "#0D2420",
    muted: "#485E59",
    accent: "#C5F036",
    accentAlt: "#1D7A67",
    accentInk: "#0D2420",
    swatches: [
      { name: "Porcelana", hex: "#F6F7F3" },
      { name: "Pino Abisal", hex: "#0D2420" },
      { name: "Lima Mineral", hex: "#C5F036" },
      { name: "Jade Técnico", hex: "#1D7A67" }
    ]
  },
  {
    id: "blueprint",
    name: "Sistema III — Tiza, Ultramar & Terracota",
    tagline: "Estudio de ingeniería visible sobre papel arquitectónico luminoso.",
    bg: "#F8F7F4",
    surface: "#FFFFFF",
    ink: "#18191F",
    muted: "#575B69",
    accent: "#163CE2",
    accentAlt: "#D65A31",
    accentInk: "#FFFFFF",
    swatches: [
      { name: "Tiza Papel", hex: "#F8F7F4" },
      { name: "Azul Ultramar", hex: "#163CE2" },
      { name: "Terracota", hex: "#D65A31" },
      { name: "Grafito", hex: "#18191F" }
    ]
  }
];

/** Live interactive resonance mark for ID-06 (Identidad Dinámica) */
function DynamicResonanceMark({
  color,
  accent,
  size = 136,
  monochrome = false
}: {
  color: string;
  accent: string;
  size?: number;
  monochrome?: boolean;
}) {
  const [phase, setPhase] = useState(0);
  const [interactiveBias, setInteractiveBias] = useState(0.5);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) return;
    let start = performance.now();
    const loop = (now: number) => {
      setPhase((now - start) * 0.0022);
      rafRef.current = requestAnimationFrame(loop);
    };
    rafRef.current = requestAnimationFrame(loop);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  const bars = [0, 1, 2, 3, 4, 5, 6];
  return (
    <svg
      viewBox="0 0 120 120"
      width={size}
      height={size}
      onPointerMove={(e) => {
        const rect = e.currentTarget.getBoundingClientRect();
        setInteractiveBias(Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width)));
      }}
      style={{ cursor: "crosshair" }}
      role="img"
      aria-label="Identidad Dinámica ENIX — Resonance Field"
    >
      {bars.map((i) => {
        const dist = Math.abs(i / 6 - interactiveBias);
        const wave = Math.sin(phase + i * 0.85) * 10;
        const h = Math.max(24, Math.min(96, 86 - dist * 54 + wave));
        const y = (120 - h) / 2;
        const w = i === 3 ? 12 : 8;
        const x = 14 + i * 14.5;
        return (
          <rect
            key={i}
            x={x}
            y={y}
            width={w}
            height={h}
            rx={w / 2}
            fill={!monochrome && i === 3 ? accent : color}
          />
        );
      })}
    </svg>
  );
}

/** 6 Distinct Real Visual Mark Renderers */
function renderIdentitySvg(
  id: number,
  color: string,
  accent: string,
  size: number,
  monochrome = false
) {
  const acc = monochrome ? color : accent;

  switch (id) {
    case 1:
      // ID-01: Wordmark Experimental — Sculptural Sheared Ligature with optical slice
      return (
        <svg viewBox="0 0 260 88" width={size * 2.1} height={size * 0.72} fill="none" role="img" aria-label="Propuesta 01 Wordmark Experimental ENIX">
          <defs>
            <clipPath id={`slice-top-${monochrome ? "bw" : "c"}-${size}`}>
              <rect x="0" y="0" width="260" height="42" />
            </clipPath>
            <clipPath id={`slice-bot-${monochrome ? "bw" : "c"}-${size}`}>
              <rect x="0" y="45" width="260" height="43" />
            </clipPath>
          </defs>
          <g clipPath={`url(#slice-top-${monochrome ? "bw" : "c"}-${size})`}>
            <text
              x="6"
              y="68"
              fill={color}
              fontFamily="'Syne Variable', sans-serif"
              fontWeight="800"
              fontSize="66"
              letterSpacing="-0.06em"
            >
              ENIX
            </text>
          </g>
          <g clipPath={`url(#slice-bot-${monochrome ? "bw" : "c"}-${size})`} transform="translate(6, 0)">
            <text
              x="6"
              y="68"
              fill={color}
              fontFamily="'Syne Variable', sans-serif"
              fontWeight="800"
              fontSize="66"
              letterSpacing="-0.06em"
            >
              ENIX
            </text>
          </g>
          <line x1="2" y1="43.5" x2="254" y2="43.5" stroke={acc} strokeWidth="3.5" />
        </svg>
      );

    case 2:
      // ID-02: Símbolo Orgánico — Fluid Sculpted Silk Ribbon / Living Loop
      return (
        <svg viewBox="0 0 120 120" width={size} height={size} fill="none" role="img" aria-label="Propuesta 02 Símbolo Orgánico ENIX">
          <path
            d="M22 86C14 60 28 24 62 20C88 17 104 34 98 54C93 70 72 72 60 62C47 51 55 34 73 37C51 39 39 58 46 77C53 96 81 102 100 84C92 104 62 112 38 100C30 96 25 91 22 86Z"
            fill={color}
          />
          <circle cx="80" cy="48" r="10" fill={acc} />
        </svg>
      );

    case 3:
      // ID-03: Símbolo Geométrico — Asymmetric Optical Aperture (NOT Assembly Monolith, NOT X, NOT hexagon)
      return (
        <svg viewBox="0 0 120 120" width={size} height={size} fill="none" role="img" aria-label="Propuesta 03 Símbolo Geométrico ENIX">
          <path d="M16 60A44 44 0 0 1 82 22L54 60L82 98A44 44 0 0 1 16 60Z" fill={color} />
          <path d="M104 60A44 44 0 0 0 88 26L66 60L88 94A44 44 0 0 0 104 60Z" fill={acc} />
        </svg>
      );

    case 4:
      // ID-04: Identidad Modular — 4-Unit Graphic Stamp System (Quarter-arc, solid, bar, dot)
      return (
        <svg viewBox="0 0 120 120" width={size} height={size} fill="none" role="img" aria-label="Propuesta 04 Identidad Modular ENIX">
          <path d="M16 16H60V60H16V16Z" fill={color} />
          <path d="M64 16H104A40 40 0 0 1 64 56V16Z" fill={acc} />
          <path d="M16 64H56A40 40 0 0 1 16 104V64Z" fill={color} />
          <circle cx="84" cy="84" r="20" stroke={color} strokeWidth="10" />
        </svg>
      );

    case 5:
      // ID-05: Identidad Tipográfica — Swiss 2x2 Editorial Monogram (COLLINS / DEMO spirit)
      return (
        <svg viewBox="0 0 120 120" width={size} height={size} fill="none" role="img" aria-label="Propuesta 05 Identidad Tipográfica ENIX">
          <rect x="8" y="8" width="104" height="104" stroke={color} strokeWidth="4" />
          <line x1="8" y1="60" x2="112" y2="60" stroke={color} strokeWidth="2.5" />
          <text x="19" y="51" fill={color} fontFamily="'Fraunces Variable', serif" fontWeight="700" fontSize="42" fontStyle="italic">EN</text>
          <text x="51" y="102" fill={acc} fontFamily="'Bricolage Grotesque Variable', sans-serif" fontWeight="800" fontSize="42" letterSpacing="-0.05em">IX</text>
        </svg>
      );

    default:
      return <DynamicResonanceMark color={color} accent={accent} size={size} monochrome={monochrome} />;
  }
}

const PROPOSALS = [
  {
    num: "01",
    category: "Wordmark Experimental",
    title: "The Sheared Ligature",
    concept:
      "Tipografía escultórica Syne seccionada por una falla óptica horizontal que desplaza el bloque inferior: comunica precisión de corte e ingeniería creativa sin necesidad de un icono aparte.",
    distinction: "Rompe por completo con la tipografía corporativa rígida de NOVVOR.",
    animatedNote: "En digital, la línea de corte desliza con la velocidad de scroll."
  },
  {
    num: "02",
    category: "Símbolo Orgánico",
    title: "The Liquid Nexus",
    concept:
      "Una cinta escultórica fluida con un núcleo excéntrico. Abandona los bloques rígidos de consultora TI para proyectar imaginación, plasticidad y software vivo.",
    distinction: "Silueta orgánica 100% reconocible a 16px y en blanco y negro.",
    animatedNote: "Ideal para materializarse en shaders fluidos (Concepto A — Living Canvas)."
  },
  {
    num: "03",
    category: "Símbolo Geométrico",
    title: "The Optical Aperture",
    concept:
      "Dos cuñas ópticas asimétricas que forman un diafragma de enfoque hacia el futuro. Cero X genérica, cero cubos flotantes, cero hexágonos de IA.",
    distinction: "Geometría suiza pura con tensión direccional inmediata.",
    animatedNote: "La apertura se dilata o contrae según la disciplina activa."
  },
  {
    num: "04",
    category: "Identidad Modular",
    title: "The 4-Unit Stamp System",
    concept:
      "Sistema gráfico de cuatro sellos geométricos primarios (bloque, cuarto de arco, cuña y anillo) que arman la marca maestra y se recombinan para Industries, Factory y Growth.",
    distinction: "Lenguaje de diseño gráfico contemporáneo (Bauhaus / Studio Dumbar).",
    animatedNote: "Los cuatro sellos rotan en múltiplos de 90° al navegar capítulos."
  },
  {
    num: "05",
    category: "Identidad Tipográfica",
    title: "The Editorial Quadrant",
    concept:
      "Colisión editorial entre serif expresiva (Fraunces itálica) y grotesca industrial (Bricolage) dentro de un marco 2×2. Estética de monografía cultural y estudio internacional.",
    distinction: "Se siente como un estudio creativo clase COLLINS, nunca como un SaaS.",
    animatedNote: "Núcleo natural del Concepto B — Digital Editorial."
  },
  {
    num: "06",
    category: "Identidad Dinámica",
    title: "The Resonance Field",
    concept:
      "Siete láminas resonantes con versión maestra estática nítida que responden en tiempo real al puntero (pasa el cursor sobre la marca para verla modular).",
    distinction: "Marca viva que demuestra ingeniería creativa en su propio signo.",
    animatedNote: "Interactiva en vivo mediante cursor o estado conversacional de Steve."
  }
];

export default function IdentityShowcase() {
  const [paletteId, setPaletteId] = useState<PaletteId>("vermilion");
  const palette = PALETTES.find((p) => p.id === paletteId) || PALETTES[0];

  return (
    <div style={{ background: palette.bg, color: palette.ink, minHeight: "100vh", transition: "background-color 280ms ease, color 280ms ease" }}>
      {/* Top Playground Bar */}
      <header
        style={{
          position: "sticky",
          top: 0,
          zIndex: 40,
          background: palette.bg,
          borderBottom: `1px solid ${palette.ink}22`,
          padding: "0.9rem clamp(1.25rem, 4vw, 3rem)",
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "1rem"
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "1rem", flexWrap: "wrap" }}>
          <a
            href="/playground/"
            style={{
              fontFamily: "'JetBrains Mono Variable', monospace",
              fontSize: "0.75rem",
              textTransform: "uppercase",
              letterSpacing: "0.08em",
              color: palette.ink,
              textDecoration: "none",
              borderBottom: `1px solid ${palette.ink}`
            }}
          >
            ← Creative Playground
          </a>
          <span style={{ fontFamily: "'JetBrains Mono Variable', monospace", fontSize: "0.75rem", color: palette.muted }}>
            IDENTIDAD VISUAL · 6 PROPUESTAS REALES · NOINDEX
          </span>
        </div>

        {/* 3 Independent Color Systems Switcher */}
        <div role="group" aria-label="Sistemas cromáticos exploratorios" style={{ display: "flex", flexWrap: "wrap", gap: "0.4rem" }}>
          {PALETTES.map((p) => (
            <button
              key={p.id}
              type="button"
              aria-pressed={paletteId === p.id}
              onClick={() => setPaletteId(p.id)}
              style={{
                padding: "0.45rem 0.85rem",
                fontSize: "0.78rem",
                fontFamily: "'JetBrains Mono Variable', monospace",
                cursor: "pointer",
                border: `1.5px solid ${paletteId === p.id ? palette.ink : `${palette.ink}33`}`,
                background: paletteId === p.id ? palette.ink : "transparent",
                color: paletteId === p.id ? palette.bg : palette.ink
              }}
            >
              {p.name.split("—")[0].trim()}
            </button>
          ))}
        </div>
      </header>

      <main style={{ maxWidth: 1400, marginInline: "auto", padding: "clamp(2rem, 5vw, 4rem) clamp(1.25rem, 4vw, 3rem)" }}>
        {/* Intro + Active Chromatic System */}
        <section style={{ marginBottom: "3.5rem", display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: "2rem", alignItems: "end" }}>
          <div>
            <p style={{ fontFamily: "'JetBrains Mono Variable', monospace", fontSize: "0.78rem", letterSpacing: "0.1em", textTransform: "uppercase", color: palette.muted, margin: "0 0 0.75rem" }}>
              Creative Reset · Exploración de Marca ENIX (independiente de NOVVOR)
            </p>
            <h1 style={{ fontFamily: "'Bricolage Grotesque Variable', sans-serif", fontSize: "clamp(2.4rem, 5.4vw, 4.4rem)", lineHeight: 0.96, letterSpacing: "-0.04em", margin: 0 }}>
              Seis identidades visuales distintas, probadas en vivo.
            </h1>
          </div>
          <div style={{ border: `1.5px solid ${palette.ink}25`, padding: "1.25rem", background: palette.id === "mineral" ? "#FFFFFF" : palette.surface }}>
            <strong style={{ display: "block", fontFamily: "'Bricolage Grotesque Variable', sans-serif", fontSize: "1.05rem", marginBottom: "0.35rem" }}>
              {palette.name}
            </strong>
            <p style={{ margin: "0 0 1rem", fontSize: "0.88rem", color: palette.muted, lineHeight: 1.5 }}>{palette.tagline}</p>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "0.5rem" }}>
              {palette.swatches.map((sw) => (
                <div key={sw.hex}>
                  <div style={{ height: 34, background: sw.hex, border: `1px solid ${palette.ink}28`, marginBottom: "0.3rem" }} />
                  <span style={{ display: "block", fontFamily: "'JetBrains Mono Variable', monospace", fontSize: "0.66rem" }}>{sw.hex}</span>
                  <span style={{ display: "block", fontSize: "0.7rem", color: palette.muted }}>{sw.name}</span>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 6 Real Identity Plates */}
        <div style={{ display: "flex", flexDirection: "column", gap: "2.5rem" }}>
          {PROPOSALS.map((prop, idx) => {
            const idNum = idx + 1;
            const darkPlateBg = palette.id === "mineral" ? "#0D2420" : "#131210";
            const darkPlateInk = "#F7F5F0";
            return (
              <article
                key={prop.num}
                style={{
                  border: `1.5px solid ${palette.ink}28`,
                  background: "#FFFFFF",
                  color: "#131210",
                  overflow: "hidden"
                }}
              >
                {/* Plate Header */}
                <div
                  style={{
                    display: "flex",
                    flexWrap: "wrap",
                    justifyContent: "space-between",
                    alignItems: "baseline",
                    gap: "1rem",
                    padding: "1.25rem 1.5rem",
                    borderBottom: "1px solid rgba(19,18,16,0.14)"
                  }}
                >
                  <div>
                    <span style={{ fontFamily: "'JetBrains Mono Variable', monospace", fontSize: "0.74rem", letterSpacing: "0.08em", textTransform: "uppercase", color: palette.accent === "#C5F036" ? "#1D7A67" : palette.accent }}>
                      PROPUESTA {prop.num} · {prop.category}
                    </span>
                    <h2 style={{ fontFamily: "'Bricolage Grotesque Variable', sans-serif", fontSize: "clamp(1.5rem, 2.8vw, 2.2rem)", margin: "0.2rem 0 0", letterSpacing: "-0.03em" }}>
                      {prop.title}
                    </h2>
                  </div>
                  <p style={{ margin: 0, maxWidth: "56ch", fontSize: "0.92rem", color: "#4D4842", lineHeight: 1.5 }}>
                    {prop.concept}
                  </p>
                </div>

                {/* 4 Visual Proof Panels: Large Master | Pure B&W | Favicons 32 & 16 | Digital Context */}
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(230px, 1fr))" }}>
                  {/* 1. Large Format (Active Chromatic System) */}
                  <div
                    style={{
                      padding: "2rem 1.5rem",
                      background: palette.bg,
                      borderRight: "1px solid rgba(19,18,16,0.12)",
                      borderBottom: "1px solid rgba(19,18,16,0.12)",
                      display: "flex",
                      flexDirection: "column",
                      justifyContent: "space-between",
                      gap: "1.25rem",
                      minHeight: 240
                    }}
                  >
                    <span style={{ fontFamily: "'JetBrains Mono Variable', monospace", fontSize: "0.68rem", textTransform: "uppercase", color: palette.muted }}>
                      01 / GRAN FORMATO ({palette.id.toUpperCase()})
                    </span>
                    <div style={{ display: "grid", placeItems: "center", flex: 1 }}>
                      {renderIdentitySvg(idNum, palette.ink, palette.accent, 118, false)}
                    </div>
                  </div>

                  {/* 2. Pure Black & White (Zero Color Test) */}
                  <div
                    style={{
                      padding: "2rem 1.5rem",
                      background: "#FFFFFF",
                      borderRight: "1px solid rgba(19,18,16,0.12)",
                      borderBottom: "1px solid rgba(19,18,16,0.12)",
                      display: "flex",
                      flexDirection: "column",
                      justifyContent: "space-between",
                      gap: "1.25rem",
                      minHeight: 240
                    }}
                  >
                    <span style={{ fontFamily: "'JetBrains Mono Variable', monospace", fontSize: "0.68rem", textTransform: "uppercase", color: "#555" }}>
                      02 / BLANCO Y NEGRO PURO
                    </span>
                    <div style={{ display: "grid", placeItems: "center", flex: 1 }}>
                      {renderIdentitySvg(idNum, "#000000", "#000000", 110, true)}
                    </div>
                  </div>

                  {/* 3. Favicon 32px & 16px Reduction Proof */}
                  <div
                    style={{
                      padding: "2rem 1.5rem",
                      background: "#F5F5F3",
                      borderRight: "1px solid rgba(19,18,16,0.12)",
                      borderBottom: "1px solid rgba(19,18,16,0.12)",
                      display: "flex",
                      flexDirection: "column",
                      justifyContent: "space-between",
                      gap: "1.25rem",
                      minHeight: 240
                    }}
                  >
                    <span style={{ fontFamily: "'JetBrains Mono Variable', monospace", fontSize: "0.68rem", textTransform: "uppercase", color: "#555" }}>
                      03 / REDUCCIÓN FAVICON (48 / 32 / 16 PX)
                    </span>
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: "1.25rem", flex: 1 }}>
                      <div style={{ width: 48, height: 48, background: darkPlateBg, display: "grid", placeItems: "center", borderRadius: 8, overflow: "hidden", padding: 5 }}>
                        {renderIdentitySvg(idNum, darkPlateInk, palette.accent, idNum === 1 ? 22 : 34, false)}
                      </div>
                      <div style={{ width: 32, height: 32, background: darkPlateBg, display: "grid", placeItems: "center", borderRadius: 6, overflow: "hidden", padding: 3 }}>
                        {renderIdentitySvg(idNum, darkPlateInk, palette.accent, idNum === 1 ? 14 : 22, false)}
                      </div>
                      <div style={{ width: 18, height: 18, background: darkPlateBg, display: "grid", placeItems: "center", borderRadius: 3, overflow: "hidden", padding: 2 }}>
                        {renderIdentitySvg(idNum, darkPlateInk, palette.accent, idNum === 1 ? 8 : 13, false)}
                      </div>
                    </div>
                    <span style={{ fontSize: "0.78rem", color: "#555" }}>{prop.distinction}</span>
                  </div>

                  {/* 4. Digital Context & Motion Note */}
                  <div
                    style={{
                      padding: "2rem 1.5rem",
                      background: darkPlateBg,
                      color: darkPlateInk,
                      borderBottom: "1px solid rgba(19,18,16,0.12)",
                      display: "flex",
                      flexDirection: "column",
                      justifyContent: "space-between",
                      gap: "1rem",
                      minHeight: 240
                    }}
                  >
                    <span style={{ fontFamily: "'JetBrains Mono Variable', monospace", fontSize: "0.68rem", textTransform: "uppercase", color: "rgba(247,245,240,0.65)" }}>
                      04 / CONTEXTO DIGITAL & MOVIMIENTO
                    </span>
                    <div style={{ display: "flex", alignItems: "center", gap: "0.85rem", border: "1px solid rgba(255,255,255,0.16)", padding: "0.85rem 1rem" }}>
                      {renderIdentitySvg(idNum, darkPlateInk, palette.accent, idNum === 1 ? 30 : 38, false)}
                      {idNum !== 1 && (
                        <div>
                          <strong style={{ display: "block", fontFamily: "'Bricolage Grotesque Variable', sans-serif", letterSpacing: "0.14em", fontSize: "0.95rem" }}>
                            ENIX
                          </strong>
                          <span style={{ fontSize: "0.7rem", opacity: 0.7, fontFamily: "'JetBrains Mono Variable', monospace" }}>
                            CREATIVE ENGINEERING
                          </span>
                        </div>
                      )}
                    </div>
                    <span style={{ fontSize: "0.8rem", color: "rgba(247,245,240,0.78)", lineHeight: 1.45 }}>
                      {prop.animatedNote}
                    </span>
                  </div>
                </div>
              </article>
            );
          })}
        </div>

        <footer style={{ marginTop: "3rem", paddingTop: "1.5rem", borderTop: `1px solid ${palette.ink}22`, fontSize: "0.85rem", color: palette.muted }}>
          Nota legal obligatoria: las seis propuestas visuales son exploraciones conceptuales sin símbolo ®; la dirección elegida requerirá búsqueda de distintividad y disponibilidad marcaria antes de su registro definitivo.
        </footer>
      </main>
    </div>
  );
}
