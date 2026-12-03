import { useState } from "react";

interface StackLayer {
  index: string;
  name: string;
  headline: string;
  detail: string;
  deliverables: string[];
  antiPattern: string;
}

const LAYERS_ES: StackLayer[] = [
  {
    index: "01",
    name: "Arquitectura UX & Flujos",
    headline: "Claridad operativa antes de escribir la primera línea de código.",
    detail: "Diseñamos flujos reales por rol, estados vacíos, manejo de errores y prototipos navegables en escritorio y móvil.",
    deliverables: ["Mapa de procesos y permisos", "Sistema de diseño y estados de interfaz", "Validación temprana con usuarios clave"],
    antiPattern: "Evitamos pantallas genéricas que se ven bien en presentaciones pero frenan el trabajo diario."
  },
  {
    index: "02",
    name: "Frontend & Creative Engineering",
    headline: "Interfaces veloces, accesibles y con dirección visual real.",
    detail: "Astro, React, TypeScript, CSS moderno, WebGL/Three.js controlado y animaciones coreografiadas respetando rendimiento y Core Web Vitals.",
    deliverables: ["Arquitectura modular tipada", "Accesibilidad por teclado y contraste real", "Presupuesto estricto de carga y GPU"],
    antiPattern: "Evitamos efectos pesados que destruyen el LCP o dejan móvil inoperable."
  },
  {
    index: "03",
    name: "Backend, APIs & Integraciones",
    headline: "Reglas de negocio robustas e integración segura con tus sistemas.",
    detail: "Construimos APIs idempotentes, colas de procesamiento, webhooks verificados y conectores estables con ERP, CRM y pasarelas de pago.",
    deliverables: ["Contratos de API documentados", "Idempotencia y control de reintentos", "Pruebas automatizadas en flujos críticos"],
    antiPattern: "Evitamos integraciones frágiles que duplican pedidos o pierden datos ante una caída de red."
  },
  {
    index: "04",
    name: "Datos & Observabilidad",
    headline: "Modelado limpio, auditoría y visibilidad real de lo que ocurre.",
    detail: "Estructuramos bases de datos preparadas para crecer, trazabilidad por evento y métricas técnicas y comerciales confiables.",
    deliverables: ["Esquemas relacionales versionados", "Logs estructurados sin exposición de secretos", "Paneles de operación y alertas"],
    antiPattern: "Evitamos cajas negras donde nadie sabe por qué falló un proceso o cuánto cuesta operarlo."
  },
  {
    index: "05",
    name: "Seguridad & Gobernanza",
    headline: "Control de acceso, validación en servidor y protección de presupuesto.",
    detail: "Autenticación robusta, separación de roles, sanitización estricta, límites de tasa y protección contra inyección y abuso.",
    deliverables: ["Validación autoritativa en servidor", "Cookies firmadas y cabeceras de seguridad", "Gestión limpia de variables y secretos"],
    antiPattern: "Evitamos confiar en datos enviados desde el cliente o exponer llaves en el navegador."
  },
  {
    index: "06",
    name: "Agentic AI & Automatización",
    headline: "Agentes que ejecutan flujos supervisados con herramientas reales.",
    detail: "Orquestación multi-agente, RAG sobre conocimiento aprobado, límites explícitos de permisos y aprobación humana en decisiones críticas.",
    deliverables: ["Herramientas validadas por esquema", "Registro auditable de acciones", "Fallback determinístico ante error de modelo"],
    antiPattern: "Evitamos chatbots desconectados que inventan respuestas o prometen cosas no autorizadas."
  },
  {
    index: "07",
    name: "Infraestructura & Continuidad",
    headline: "Despliegues predecibles, documentación y código que tu equipo puede heredar.",
    detail: "Pipelines CI/CD, entornos de staging, respaldos y transferencia técnica ordenada sin dependencia cautiva.",
    deliverables: ["Repositorio limpio y reproducible", "Pruebas en cada cambio", "Documentación operativa y handoff"],
    antiPattern: "Evitamos despliegues manuales por FTP o dependencias ocultas que impiden evolucionar."
  }
];

const LAYERS_EN: StackLayer[] = [
  {
    index: "01",
    name: "UX Architecture & Flows",
    headline: "Operational clarity before writing the first line of code.",
    detail: "We design real flows per role, empty states, error handling and navigable prototypes on desktop and mobile.",
    deliverables: ["Process and permission map", "Design system and interface states", "Early validation with key users"],
    antiPattern: "We avoid generic screens that look good in presentations but slow down daily work."
  },
  {
    index: "02",
    name: "Frontend & Creative Engineering",
    headline: "Fast, accessible interfaces with real art direction.",
    detail: "Astro, React, TypeScript, modern CSS, controlled WebGL/Three.js and choreographed animation that respects performance and Core Web Vitals.",
    deliverables: ["Typed modular architecture", "Real keyboard accessibility and contrast", "Strict load and GPU budget"],
    antiPattern: "We avoid heavy effects that destroy LCP or leave mobile unusable."
  },
  {
    index: "03",
    name: "Backend, APIs & Integrations",
    headline: "Robust business rules and secure integration with your systems.",
    detail: "We build idempotent APIs, processing queues, verified webhooks and stable connectors with ERP, CRM and payment gateways.",
    deliverables: ["Documented API contracts", "Idempotency and retry control", "Automated tests on critical flows"],
    antiPattern: "We avoid fragile integrations that duplicate orders or lose data when the network drops."
  },
  {
    index: "04",
    name: "Data & Observability",
    headline: "Clean modeling, auditing and real visibility into what happens.",
    detail: "We structure databases ready to grow, event-level traceability and reliable technical and business metrics.",
    deliverables: ["Versioned relational schemas", "Structured logs with no secret exposure", "Operations dashboards and alerts"],
    antiPattern: "We avoid black boxes where nobody knows why a process failed or what it costs to run."
  },
  {
    index: "05",
    name: "Security & Governance",
    headline: "Access control, server-side validation and budget protection.",
    detail: "Robust authentication, role separation, strict sanitization, rate limits and protection against injection and abuse.",
    deliverables: ["Authoritative server-side validation", "Signed cookies and security headers", "Clean management of variables and secrets"],
    antiPattern: "We avoid trusting client-sent data or exposing keys in the browser."
  },
  {
    index: "06",
    name: "Agentic AI & Automation",
    headline: "Agents that run supervised workflows with real tools.",
    detail: "Multi-agent orchestration, RAG over approved knowledge, explicit permission limits and human approval on critical decisions.",
    deliverables: ["Schema-validated tools", "Auditable action log", "Deterministic fallback on model errors"],
    antiPattern: "We avoid disconnected chatbots that invent answers or promise unauthorized things."
  },
  {
    index: "07",
    name: "Infrastructure & Continuity",
    headline: "Predictable deployments, documentation and code your team can inherit.",
    detail: "CI/CD pipelines, staging environments, backups and orderly technical handoff with no lock-in.",
    deliverables: ["Clean, reproducible repository", "Tests on every change", "Operational documentation and handoff"],
    antiPattern: "We avoid manual FTP deployments or hidden dependencies that block evolution."
  }
];

export default function EngineeringRoom({ lang = "es" }: { lang?: "es" | "en" }) {
  const layers = lang === "en" ? LAYERS_EN : LAYERS_ES;
  const [selected, setSelected] = useState(0);
  const current = layers[selected] || layers[0];

  return (
    <div
      style={{
        display: "grid",
        gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 360px), 1fr))",
        gap: "1.5rem",
        alignItems: "stretch"
      }}
    >
      {/* Left: Interactive stacked blueprint strata */}
      <div style={{ display: "grid", gap: "0.55rem" }}>
        {layers.map((item, idx) => {
          const active = idx === selected;
          return (
            <button
              key={item.index}
              type="button"
              onClick={() => setSelected(idx)}
              style={{
                textAlign: "left",
                padding: "1rem 1.25rem",
                borderRadius: 12,
                border: active ? "1px solid #e8451e" : "1px solid rgba(255,255,255,0.12)",
                background: active
                  ? "linear-gradient(90deg, rgba(232,69,30,0.22) 0%, rgba(18,16,16,0.92) 100%)"
                  : "rgba(18, 16, 16, 0.72)",
                color: "#fff",
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: "1rem",
                transition: "all 150ms ease"
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: "0.9rem" }}>
                <span
                  style={{
                    fontFamily: "var(--font-mono)",
                    fontSize: "0.78rem",
                    fontWeight: 700,
                    color: active ? "#e8451e" : "rgba(255,255,255,0.45)"
                  }}
                >
                  {item.index}
                </span>
                <span style={{ fontWeight: 600, fontSize: "0.98rem" }}>{item.name}</span>
              </div>
              <span style={{ fontFamily: "var(--font-mono)", fontSize: "0.72rem", color: active ? "#f6bf9a" : "rgba(255,255,255,0.38)" }}>
                {active ? "ACTIVE" : "INSPECT"}
              </span>
            </button>
          );
        })}
      </div>

      {/* Right: Technical Schematic Inspector */}
      <div
        style={{
          borderRadius: 18,
          border: "1px solid rgba(255,255,255,0.16)",
          background: "linear-gradient(160deg, #161414 0%, #0b0a0a 100%)",
          padding: "clamp(1.5rem, 3.2vw, 2.35rem)",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          gap: "1.4rem"
        }}
      >
        <div>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "1rem" }}>
            <span className="lc-mono-tag">
              STRATUM {current.index} / 0{layers.length}
            </span>
            <span className="lc-chip-pill">ENGINEERING SPEC</span>
          </div>

          <h3 style={{ fontFamily: "var(--font-display)", fontSize: "clamp(1.5rem, 2.6vw, 2.15rem)", marginTop: "1rem", lineHeight: 1.1, color: "#fff" }}>
            {current.headline}
          </h3>

          <p style={{ marginTop: "0.85rem", color: "rgba(255,255,255,0.82)", lineHeight: 1.62, fontSize: "1rem" }}>
            {current.detail}
          </p>

          <div style={{ marginTop: "1.45rem", paddingTop: "1.2rem", borderTop: "1px solid rgba(255,255,255,0.12)" }}>
            <span className="lc-mono-tag" style={{ fontSize: "0.68rem" }}>
              {lang === "en" ? "WHAT WE DELIVER" : "ESTÁNDAR DE ENTREGA"}
            </span>
            <ul style={{ listStyle: "none", padding: 0, margin: "0.85rem 0 0", display: "grid", gap: "0.6rem" }}>
              {current.deliverables.map((del) => (
                <li key={del} style={{ display: "flex", gap: "0.6rem", color: "#f8f6f2", fontSize: "0.95rem" }}>
                  <span style={{ color: "#e8451e", fontFamily: "var(--font-mono)", fontWeight: 700 }}>+</span>
                  <span>{del}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div
          style={{
            padding: "1rem 1.15rem",
            borderRadius: 12,
            border: "1px solid rgba(246, 191, 154, 0.25)",
            background: "rgba(232, 69, 30, 0.08)"
          }}
        >
          <span style={{ display: "block", fontFamily: "var(--font-mono)", fontSize: "0.68rem", color: "#f6bf9a", letterSpacing: "0.1em", marginBottom: "0.35rem" }}>
            {lang === "en" ? "ANTI-PATTERN ELIMINATED" : "QUÉ ELIMINAMOS"}
          </span>
          <p style={{ margin: 0, fontSize: "0.9rem", color: "rgba(255,255,255,0.88)", lineHeight: 1.5 }}>
            {current.antiPattern}
          </p>
        </div>
      </div>
    </div>
  );
}
