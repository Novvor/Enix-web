import { useState } from "react";

interface FunnelStage {
  code: string;
  name: string;
  system: string;
  metricFocus: string;
  detail: string;
}

const STAGES_ES: FunnelStage[] = [
  {
    code: "01",
    name: "Adquisición",
    system: "SEO Técnico + Google / Meta Ads",
    metricFocus: "Demanda calificada por intención",
    detail: "Atraemos tráfico con intención real separando siempre tu inversión directa en medios de los honorarios de gestión."
  },
  {
    code: "02",
    name: "Interacción",
    system: "Experiencia Web + Velocidad real",
    metricFocus: "Claridad de propuesta en < 5 s",
    detail: "Sitios rápidos, claros y diferenciados que explican qué resuelves sin parecer una plantilla más del mercado."
  },
  {
    code: "03",
    name: "Conversión",
    system: "CRO + Formularios + Steve",
    metricFocus: "Reducción de fricción",
    detail: "Páginas de captación diseñadas para convertir, pruebas claras y captura directa o asistida según prefiera el visitante."
  },
  {
    code: "04",
    name: "Calificación",
    system: "Enrutamiento + Automatización",
    metricFocus: "Priorización de oportunidades",
    detail: "Ordenamos tipo de cliente, necesidad y urgencia antes de que el equipo comercial invierta horas en reuniones vacías."
  },
  {
    code: "05",
    name: "Venta",
    system: "CRM + Seguimiento trazable",
    metricFocus: "Velocidad de respuesta comercial",
    detail: "Conectamos los leads directamente al flujo comercial con historial completo para cerrar con contexto real."
  },
  {
    code: "06",
    name: "Retención",
    system: "Analítica + Evolución continua",
    metricFocus: "Iteración basada en evidencia",
    detail: "Medimos qué canal y mensaje generan negocio real para ajustar campañas, contenido y producto mes a mes."
  }
];

const STAGES_EN: FunnelStage[] = [
  {
    code: "01",
    name: "Acquisition",
    system: "Technical SEO + Paid Search & Social",
    metricFocus: "High-intent demand",
    detail: "Capture qualified demand while keeping ad spend paid directly to platforms transparently separate from studio fees."
  },
  {
    code: "02",
    name: "Engagement",
    system: "Creative Web + Speed",
    metricFocus: "Immediate positioning clarity",
    detail: "Distinctive, fast experiences engineered to prove capability instead of blending into generic templates."
  },
  {
    code: "03",
    name: "Conversion",
    system: "CRO + Forms + Conversational AI",
    metricFocus: "Friction elimination",
    detail: "Purpose-built landing flows combining direct forms and intelligent qualification."
  },
  {
    code: "04",
    name: "Qualification",
    system: "Routing & Automation",
    metricFocus: "Sales-ready briefs",
    detail: "Structure scope, urgency and fit before senior sales time is spent."
  },
  {
    code: "05",
    name: "Close",
    system: "CRM Attribution",
    metricFocus: "Response speed & context",
    detail: "Deliver complete context straight to your sales team without lead drop-off."
  },
  {
    code: "06",
    name: "Retention",
    system: "Analytics & Iteration",
    metricFocus: "Compounding improvements",
    detail: "Track real downstream outcomes and continuously refine acquisition and landing pages."
  }
];

export default function GrowthEngineSimulator({ lang = "es" }: { lang?: "es" | "en" }) {
  const stages = lang === "en" ? STAGES_EN : STAGES_ES;
  const [activeStage, setActiveStage] = useState(0);
  const [monthlyVisits, setMonthlyVisits] = useState(5000);
  const [conversionRate, setConversionRate] = useState(2.2);
  const [qualificationRate, setQualificationRate] = useState(38);

  const stage = stages[activeStage] || stages[0];

  const baseLeads = Math.round(monthlyVisits * (conversionRate / 100));
  const qualifiedLeads = Math.round(baseLeads * (qualificationRate / 100));
  const improvedRate = Math.min(8, Number((conversionRate * 1.45).toFixed(1)));
  const improvedLeads = Math.round(monthlyVisits * (improvedRate / 100));
  const improvedQualified = Math.round(improvedLeads * (Math.min(75, qualificationRate + 10) / 100));

  return (
    <div style={{ display: "grid", gap: "2rem" }}>
      {/* 6-Stage Horizontal Interactive Pipeline */}
      <div style={{ display: "grid", gap: "1rem" }}>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))",
            gap: "0.6rem"
          }}
        >
          {stages.map((item, idx) => {
            const isCurrent = idx === activeStage;
            return (
              <button
                key={item.code}
                type="button"
                onClick={() => setActiveStage(idx)}
                style={{
                  textAlign: "left",
                  padding: "1rem",
                  borderRadius: 12,
                  border: isCurrent ? "1px solid #e8451e" : "1px solid rgba(255,255,255,0.14)",
                  background: isCurrent ? "rgba(232,69,30,0.2)" : "rgba(18,16,16,0.75)",
                  color: "#ffffff",
                  cursor: "pointer",
                  transition: "all 150ms ease"
                }}
              >
                <span style={{ fontFamily: "var(--font-mono)", fontSize: "0.7rem", color: isCurrent ? "#f6bf9a" : "rgba(255,255,255,0.48)" }}>
                  STAGE {item.code}
                </span>
                <strong style={{ display: "block", marginTop: "0.35rem", fontSize: "0.96rem" }}>{item.name}</strong>
              </button>
            );
          })}
        </div>

        <div
          style={{
            padding: "clamp(1.35rem, 2.8vw, 2rem)",
            borderRadius: 16,
            border: "1px solid rgba(255,255,255,0.14)",
            background: "rgba(14, 13, 13, 0.88)",
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 280px), 1fr))",
            gap: "1.25rem",
            alignItems: "center"
          }}
        >
          <div>
            <span className="lc-mono-tag">STAGE {stage.code} · {stage.system}</span>
            <h3 style={{ fontFamily: "var(--font-display)", fontSize: "clamp(1.45rem, 2.6vw, 2rem)", marginTop: "0.55rem", color: "#fff" }}>
              {stage.name}
            </h3>
            <p style={{ marginTop: "0.65rem", color: "rgba(255,255,255,0.84)", lineHeight: 1.6 }}>
              {stage.detail}
            </p>
          </div>
          <div
            style={{
              padding: "1.1rem 1.25rem",
              borderRadius: 12,
              background: "rgba(255,255,255,0.04)",
              border: "1px solid rgba(255,255,255,0.12)"
            }}
          >
            <span style={{ fontFamily: "var(--font-mono)", fontSize: "0.68rem", color: "#f6bf9a", letterSpacing: "0.1em" }}>
              {lang === "en" ? "PRIMARY FOCUS" : "FOCO OPERATIVO"}
            </span>
            <p style={{ margin: "0.45rem 0 0", color: "#ffffff", fontWeight: 600, fontSize: "1.02rem" }}>
              {stage.metricFocus}
            </p>
          </div>
        </div>
      </div>

      {/* Clearly labeled hypothetical scenario explorer */}
      <div
        style={{
          padding: "clamp(1.5rem, 3vw, 2.35rem)",
          borderRadius: 18,
          border: "1px solid rgba(246, 191, 154, 0.25)",
          background: "linear-gradient(155deg, rgba(28, 17, 14, 0.65) 0%, rgba(12, 11, 11, 0.95) 100%)",
          display: "grid",
          gap: "1.35rem"
        }}
      >
        <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: "0.85rem" }}>
          <div>
            <span className="lc-mono-tag">
              {lang === "en" ? "ILLUSTRATIVE SCENARIO EXPLORER" : "EXPLORADOR DE ESCENARIO ILUSTRATIVO"}
            </span>
            <h3 style={{ fontFamily: "var(--font-display)", fontSize: "clamp(1.35rem, 2.4vw, 1.85rem)", marginTop: "0.45rem", color: "#fff" }}>
              {lang === "en"
                ? "How engineering + CRO + qualification compound"
                : "Cómo se combinan ingeniería web, CRO y calificación"}
            </h3>
          </div>
          <span className="lc-sim-banner">
            {lang === "en"
              ? "HYPOTHETICAL MODEL · NOT A GUARANTEE OR HISTORICAL METRIC"
              : "ESCENARIO HIPOTÉTICO · NO ES GARANTÍA NI MÉTRICA HISTÓRICA"}
          </span>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "1.15rem" }}>
          <label style={{ display: "grid", gap: "0.45rem" }}>
            <span style={{ fontSize: "0.84rem", color: "rgba(255,255,255,0.82)", display: "flex", justifyContent: "space-between" }}>
              <span>{lang === "en" ? "Monthly qualified visits" : "Visitas mensuales"}</span>
              <strong style={{ fontFamily: "var(--font-mono)", color: "#f6bf9a" }}>{monthlyVisits.toLocaleString("es-CL")}</strong>
            </span>
            <input
              type="range"
              min={1000}
              max={25000}
              step={500}
              value={monthlyVisits}
              onChange={(e) => setMonthlyVisits(Number(e.target.value))}
              style={{ accentColor: "#e8451e" }}
            />
          </label>

          <label style={{ display: "grid", gap: "0.45rem" }}>
            <span style={{ fontSize: "0.84rem", color: "rgba(255,255,255,0.82)", display: "flex", justifyContent: "space-between" }}>
              <span>{lang === "en" ? "Current conversion (%)" : "Conversión actual (%)"}</span>
              <strong style={{ fontFamily: "var(--font-mono)", color: "#f6bf9a" }}>{conversionRate.toFixed(1)}%</strong>
            </span>
            <input
              type="range"
              min={0.8}
              max={5.0}
              step={0.2}
              value={conversionRate}
              onChange={(e) => setConversionRate(Number(e.target.value))}
              style={{ accentColor: "#e8451e" }}
            />
          </label>

          <label style={{ display: "grid", gap: "0.45rem" }}>
            <span style={{ fontSize: "0.84rem", color: "rgba(255,255,255,0.82)", display: "flex", justifyContent: "space-between" }}>
              <span>{lang === "en" ? "Qualified lead rate (%)" : "Tasa de calificación (%)"}</span>
              <strong style={{ fontFamily: "var(--font-mono)", color: "#f6bf9a" }}>{qualificationRate}%</strong>
            </span>
            <input
              type="range"
              min={15}
              max={65}
              step={1}
              value={qualificationRate}
              onChange={(e) => setQualificationRate(Number(e.target.value))}
              style={{ accentColor: "#e8451e" }}
            />
          </label>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "0.95rem" }}>
          <div style={{ padding: "1.1rem", borderRadius: 12, background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.12)" }}>
            <span style={{ fontFamily: "var(--font-mono)", fontSize: "0.68rem", color: "rgba(255,255,255,0.6)" }}>
              {lang === "en" ? "BASELINE ILLUSTRATION" : "LÍNEA BASE ILUSTRATIVA"}
            </span>
            <div style={{ fontFamily: "var(--font-display)", fontSize: "1.9rem", fontWeight: 700, marginTop: "0.35rem" }}>
              {baseLeads} → {qualifiedLeads}
            </div>
            <p style={{ margin: "0.3rem 0 0", fontSize: "0.82rem", color: "rgba(255,255,255,0.68)" }}>
              {lang === "en" ? "Monthly inquiries → sales-qualified" : "Consultas mensuales → calificadas"}
            </p>
          </div>

          <div style={{ padding: "1.1rem", borderRadius: 12, background: "rgba(232,69,30,0.14)", border: "1px solid rgba(232,69,30,0.45)" }}>
            <span style={{ fontFamily: "var(--font-mono)", fontSize: "0.68rem", color: "#ffd8c2" }}>
              {lang === "en" ? "HYPOTHETICAL CRO + QUALIFICATION SCENARIO" : "ESCENARIO HIPOTÉTICO CON CRO + CALIFICACIÓN"}
            </span>
            <div style={{ fontFamily: "var(--font-display)", fontSize: "1.9rem", fontWeight: 700, marginTop: "0.35rem", color: "#ffffff" }}>
              {improvedLeads} → {improvedQualified}
            </div>
            <p style={{ margin: "0.3rem 0 0", fontSize: "0.82rem", color: "#ffd8c2" }}>
              {lang === "en"
                ? `Modeling ${improvedRate}% conversion & +10pp qualification (illustrative only)`
                : `Simulando ${improvedRate}% de conversión y +10 pp de calificación (solo referencia)`}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
