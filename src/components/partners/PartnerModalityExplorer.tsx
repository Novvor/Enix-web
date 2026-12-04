import { useState } from "react";
import type { PartnerModality } from "@/lib/partners/schema";

interface ModalityDetail {
  id: PartnerModality;
  name: string;
  tagline: string;
  scope: string;
  summary: string;
  who: string;
  enixBrings: string[];
  workflow: string[];
  ecosystem: string[];
  flow: [string, string, string];
}

const MODALITIES: Record<"es" | "en", ModalityDetail[]> = {
  es: [
    {
      id: "agency",
      name: "Agency Partners",
      tagline: "Your clients. Our engineering.",
      scope: "Marca blanca · Ingeniería bajo demanda",
      summary:
        "Nos integramos de forma discreta como brazo de ingeniería senior para agencias creativas, estudios de diseño y consultoras que lideran la relación comercial.",
      who: "Agencias creativas, estudios UI/UX, agencias de marketing y consultoras digitales.",
      enixBrings: [
        "Ejecución marca blanca con confidencialidad total y cero competencia por tus cuentas.",
        "Ingeniería senior en software, Creative Dev, WebGL, integraciones y rescate técnico.",
        "Código limpio, documentado y heredable bajo tus estándares de entrega."
      ],
      workflow: [
        "Tu agencia lidera estrategia, creatividad y relación directa con el cliente.",
        "ENIX aporta arquitectura, desarrollo, pruebas y despliegue predecible.",
        "Colaboración por proyecto o capacidad bajo demanda según picos de operación."
      ],
      ecosystem: ["ENIX Factory", "ENIX Experiences", "ENIX Growth", "Desarrollo personalizado", "Integraciones API y MCP"],
      flow: ["Tu Agencia — Estrategia y cuenta", "ENIX — Arquitectura e ingeniería", "Tu Cliente — Entrega bajo tu marca"]
    },
    {
      id: "technology",
      name: "Technology Partners",
      tagline: "Connect systems. Expand capability.",
      scope: "APIs · MCP · Software e IA",
      summary:
        "Colaboración técnica con fabricantes de software, plataformas SaaS e integradores para conectar APIs, protocolos MCP y soluciones complementarias.",
      who: "Empresas SaaS, proveedores de ERP/CRM, equipos de infraestructura e integradores técnicos.",
      enixBrings: [
        "Diseño y desarrollo de conectores tipados, contratos OpenAPI y servidores MCP.",
        "Integración con portales a medida, identidad y flujos operativos de clientes.",
        "Co-ingeniería sobre capacidades disponibles y evaluación temprana del ecosistema NOVVOR."
      ],
      workflow: [
        "Definimos arquitectura de integración, límites de seguridad y contrato de datos.",
        "Construimos o co-implementamos la capa que conecta ambas plataformas.",
        "Acompañamiento técnico conjunto en despliegues con clientes compartidos."
      ],
      ecosystem: ["Integraciones API y MCP", "NOVVOR Cloud Identity", "ENIX Factory", "NOVVOR Messaging", "ORBIT Intelligence"],
      flow: ["Tu Plataforma — API y datos", "Integración — OpenAPI, MCP e identidad", "Cliente — Operación conectada"]
    },
    {
      id: "solution",
      name: "Solution Partners",
      tagline: "Real solutions. Joint delivery.",
      scope: "Implementación · Soluciones empresariales",
      summary:
        "Alianza comercial y de implementación para consultoras e integradores que llevan soluciones digitales y software empresarial a industrias exigentes.",
      who: "Consultoras de negocio, integradores sectoriales y especialistas en transformación operativa.",
      enixBrings: [
        "Respaldo de arquitectura e ingeniería para implementar portales, plataformas y módulos a medida.",
        "Acompañamiento técnico en preventa y definición realista de alcance.",
        "Visibilidad temprana de capacidades empresariales en evolución dentro del ecosistema."
      ],
      workflow: [
        "Identifican la necesidad operativa y diseñan el encaje de negocio con el cliente.",
        "ENIX estructura la arquitectura y co-ejecuta la implementación técnica.",
        "Condiciones comerciales y alcance acordados caso a caso según cada oportunidad."
      ],
      ecosystem: ["ENIX Factory", "Desarrollo personalizado", "ENIX Growth", "NOVVOR Workspace", "VEGA Business Suite"],
      flow: ["Tu Consultora — Vertical y negocio", "ENIX — Arquitectura y entrega", "Empresa — Sistema operativo real"]
    },
    {
      id: "referral",
      name: "Referral Partners",
      tagline: "Open doors. Build trust.",
      scope: "Oportunidades comerciales · Red B2B",
      summary:
        "Canal directo y transparente para asesores, consultores independientes y líderes que detectan empresas con necesidades concretas de ingeniería o crecimiento.",
      who: "Consultores independientes, advisors, directores comerciales y fundadores con red B2B.",
      enixBrings: [
        "Evaluación seria y directa de cada oportunidad presentada.",
        "Protección de tu reputación profesional mediante entregas claras y sin promesas vacías.",
        "Acuerdo comercial individual y seguimiento transparente de cada introducción."
      ],
      workflow: [
        "Detectas una necesidad real de software, web, IA o rescate en tu red.",
        "Coordinamos una presentación directa o llamada conjunta de calificación.",
        "ENIX asume la propuesta y ejecución bajo condiciones previamente acordadas."
      ],
      ecosystem: ["ENIX Factory", "ENIX Experiences", "ENIX Growth", "Desarrollo personalizado", "VEGA Business Suite"],
      flow: ["Tu Red — Oportunidad calificada", "ENIX — Alcance y propuesta", "Proyecto — Acuerdo transparente"]
    }
  ],
  en: [
    {
      id: "agency",
      name: "Agency Partners",
      tagline: "Your clients. Our engineering.",
      scope: "White-label · On-demand engineering",
      summary:
        "We plug in discreetly as a senior engineering arm for creative agencies, design studios and consultancies leading the client relationship.",
      who: "Creative agencies, UI/UX studios, performance agencies and digital consultancies.",
      enixBrings: [
        "White-label execution with strict confidentiality and zero competition for your accounts.",
        "Senior engineering across software, Creative Dev, WebGL, integrations and technical rescues.",
        "Clean, documented, inheritable code delivered to your studio standards."
      ],
      workflow: [
        "Your agency owns strategy, creative direction and client communication.",
        "ENIX delivers architecture, engineering, QA and predictable launch.",
        "Project-based collaboration or on-demand capacity for peak delivery."
      ],
      ecosystem: ["ENIX Factory", "ENIX Experiences", "ENIX Growth", "Custom development", "API & MCP Integrations"],
      flow: ["Your Agency — Strategy & account", "ENIX — Architecture & engineering", "Your Client — Delivered under your brand"]
    },
    {
      id: "technology",
      name: "Technology Partners",
      tagline: "Connect systems. Expand capability.",
      scope: "APIs · MCP · Software & AI",
      summary:
        "Technical collaboration with software vendors, SaaS platforms and integrators to connect APIs, MCP protocols and complementary capabilities.",
      who: "SaaS vendors, ERP/CRM platforms, cloud/data teams and technical integrators.",
      enixBrings: [
        "Typed connectors, OpenAPI contracts and MCP servers engineered for reliability.",
        "Integration with custom client portals, identity and operational workflows.",
        "Co-engineering across available capabilities and early evaluation of NOVVOR ecosystem."
      ],
      workflow: [
        "Define integration architecture, security boundaries and data contracts.",
        "Build or co-implement the bridge connecting both platforms.",
        "Joint technical backing for shared client deployments."
      ],
      ecosystem: ["API & MCP Integrations", "NOVVOR Cloud Identity", "ENIX Factory", "NOVVOR Messaging", "ORBIT Intelligence"],
      flow: ["Your Platform — API & data", "Integration — OpenAPI, MCP & identity", "Client — Connected operations"]
    },
    {
      id: "solution",
      name: "Solution Partners",
      tagline: "Real solutions. Joint delivery.",
      scope: "Implementation · Enterprise solutions",
      summary:
        "Commercial and implementation alliance for consultancies and integrators bringing digital solutions and custom software to demanding industries.",
      who: "Business consultancies, vertical integrators and operational transformation advisors.",
      enixBrings: [
        "Senior architecture and engineering backing for custom portals, platforms and modules.",
        "Technical support during pre-sales and realistic scoping.",
        "Early visibility into evolving enterprise capabilities across the ecosystem."
      ],
      workflow: [
        "You identify the operational need and shape business fit with the client.",
        "ENIX designs the technical architecture and co-delivers the build.",
        "Commercial terms and scope agreed individually per opportunity."
      ],
      ecosystem: ["ENIX Factory", "Custom development", "ENIX Growth", "NOVVOR Workspace", "VEGA Business Suite"],
      flow: ["Your Consultancy — Vertical & account", "ENIX — Architecture & build", "Enterprise — Working system"]
    },
    {
      id: "referral",
      name: "Referral Partners",
      tagline: "Open doors. Build trust.",
      scope: "Commercial opportunities · B2B Network",
      summary:
        "Direct, transparent channel for independent consultants, advisors and leaders who spot companies with concrete engineering or growth needs.",
      who: "Independent consultants, fractional leaders, commercial advisors and B2B founders.",
      enixBrings: [
        "Serious, senior evaluation of every introduced opportunity.",
        "Protection of your professional reputation through honest scoping and real delivery.",
        "Individually agreed commercial terms and clear visibility on each introduction."
      ],
      workflow: [
        "You spot a real software, web, AI or rescue need in your network.",
        "We coordinate a warm introduction or joint qualification call.",
        "ENIX leads scoping and delivery under mutually agreed terms."
      ],
      ecosystem: ["ENIX Factory", "ENIX Experiences", "ENIX Growth", "Custom development", "VEGA Business Suite"],
      flow: ["Your Network — Qualified lead", "ENIX — Scope & proposal", "Engagement — Transparent terms"]
    }
  ]
};

export default function PartnerModalityExplorer({ lang = "es" }: { lang?: "es" | "en" }) {
  const list = MODALITIES[lang];
  const [activeId, setActiveId] = useState<PartnerModality>("agency");
  const active = list.find((m) => m.id === activeId) || list[0];

  const handleApplyWithModality = (modality: PartnerModality) => {
    window.dispatchEvent(new CustomEvent("enix:partner-select-modality", { detail: { modality } }));
    document.getElementById("steve-partner-intake")?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <div style={{ display: "grid", gap: "0" }}>
      {/* Editorial Hairline Tab Index (Swiss architectural strip — zero generic boxed cards) */}
      <div
        role="tablist"
        aria-label={lang === "en" ? "Partner collaboration modalities" : "Modalidades de colaboración"}
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 210px), 1fr))",
          borderTop: "1px solid rgba(255, 255, 255, 0.16)",
          borderBottom: "1px solid rgba(255, 255, 255, 0.16)"
        }}
      >
        {list.map((item) => {
          const selected = item.id === activeId;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={selected}
              onClick={() => setActiveId(item.id)}
              style={{
                textAlign: "left",
                padding: "1.45rem 1.25rem",
                background: selected ? "rgba(255, 255, 255, 0.045)" : "transparent",
                border: "none",
                borderBottom: selected ? "2px solid #e8451e" : "2px solid transparent",
                color: "#ffffff",
                cursor: "pointer",
                transition: "background 180ms ease, border-color 180ms ease"
              }}
            >
              <strong
                style={{
                  display: "block",
                  fontFamily: "var(--font-display)",
                  fontSize: "1.18rem",
                  fontWeight: selected ? 600 : 400,
                  letterSpacing: "-0.02em",
                  color: selected ? "#ffffff" : "rgba(255, 255, 255, 0.56)"
                }}
              >
                {item.name}
              </strong>
              <span
                style={{
                  display: "block",
                  marginTop: "0.32rem",
                  fontSize: "0.78rem",
                  color: selected ? "#f6bf9a" : "rgba(255, 255, 255, 0.38)"
                }}
              >
                {item.scope}
              </span>
            </button>
          );
        })}
      </div>

      {/* Editorial Stage */}
      <div
        role="tabpanel"
        style={{
          padding: "clamp(2.2rem, 4.5vw, 3.8rem) 0 1.5rem",
          display: "grid",
          gap: "2.5rem"
        }}
      >
        {/* Top Monumental Statement + Primary Action */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 320px), 1fr))",
            gap: "2rem",
            alignItems: "end"
          }}
        >
          <div>
            <p
              style={{
                margin: 0,
                fontSize: "0.78rem",
                letterSpacing: "0.14em",
                textTransform: "uppercase",
                color: "#f6bf9a"
              }}
            >
              {active.name}
            </p>
            <h3
              style={{
                fontFamily: "var(--font-display)",
                fontSize: "clamp(2.1rem, 4.2vw, 3.6rem)",
                lineHeight: 1.02,
                letterSpacing: "-0.035em",
                fontWeight: 500,
                margin: "0.65rem 0 0",
                color: "#ffffff"
              }}
            >
              {active.tagline}
            </h3>
          </div>

          <div style={{ display: "grid", gap: "1.25rem", justifyItems: "start" }}>
            <p style={{ margin: 0, color: "rgba(255,255,255,0.78)", fontSize: "1.05rem", lineHeight: 1.62 }}>
              {active.summary}
            </p>
            <button
              type="button"
              className="lc-btn-vermilion"
              onClick={() => handleApplyWithModality(active.id)}
            >
              {lang === "en" ? `Request collaboration — ${active.name} →` : `Solicitar colaboración — ${active.name} →`}
            </button>
          </div>
        </div>

        {/* Architectural Flow Strip (minimal horizontal line progression) */}
        <div
          aria-label={lang === "en" ? "Collaboration flow" : "Flujo de colaboración"}
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 220px), 1fr))",
            borderTop: "1px solid rgba(255,255,255,0.12)",
            borderBottom: "1px solid rgba(255,255,255,0.12)"
          }}
        >
          {active.flow.map((node, idx) => {
            const [head, detail] = node.split(" — ");
            return (
              <div
                key={node}
                style={{
                  padding: "1.25rem 1rem 1.25rem 0",
                  display: "grid",
                  gap: "0.25rem"
                }}
              >
                <span style={{ fontSize: "0.74rem", color: idx === 1 ? "#e8451e" : "rgba(255,255,255,0.45)", letterSpacing: "0.08em", textTransform: "uppercase" }}>
                  {idx === 0 ? "→" : idx === 1 ? "⇄" : "✓"} {head}
                </span>
                <span style={{ fontSize: "0.95rem", color: "#ffffff", fontWeight: 500 }}>{detail}</span>
              </div>
            );
          })}
        </div>

        {/* Clean 2-Column Editorial Specification */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 300px), 1fr))",
            gap: "clamp(1.75rem, 4vw, 3.5rem)"
          }}
        >
          <div>
            <span style={{ display: "block", fontSize: "0.74rem", letterSpacing: "0.14em", textTransform: "uppercase", color: "rgba(255,255,255,0.48)", marginBottom: "1rem" }}>
              {lang === "en" ? "What ENIX brings" : "Qué aporta ENIX"}
            </span>
            <ul style={{ listStyle: "none", padding: 0, margin: 0, display: "grid", gap: "0.85rem" }}>
              {active.enixBrings.map((pt) => (
                <li
                  key={pt}
                  style={{
                    color: "rgba(255,255,255,0.86)",
                    fontSize: "0.96rem",
                    lineHeight: 1.58,
                    paddingLeft: "1rem",
                    borderLeft: "1px solid rgba(232, 69, 30, 0.55)"
                  }}
                >
                  {pt}
                </li>
              ))}
            </ul>
          </div>

          <div>
            <span style={{ display: "block", fontSize: "0.74rem", letterSpacing: "0.14em", textTransform: "uppercase", color: "rgba(255,255,255,0.48)", marginBottom: "1rem" }}>
              {lang === "en" ? "How we work together" : "Cómo trabajamos juntos"}
            </span>
            <ul style={{ listStyle: "none", padding: 0, margin: 0, display: "grid", gap: "0.85rem" }}>
              {active.workflow.map((step) => (
                <li
                  key={step}
                  style={{
                    color: "rgba(255,255,255,0.8)",
                    fontSize: "0.96rem",
                    lineHeight: 1.58,
                    paddingLeft: "1rem",
                    borderLeft: "1px solid rgba(255, 255, 255, 0.18)"
                  }}
                >
                  {step}
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Quiet Metadata Footer */}
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            alignItems: "baseline",
            justifyContent: "space-between",
            gap: "1rem",
            paddingTop: "1.25rem",
            borderTop: "1px solid rgba(255,255,255,0.1)",
            fontSize: "0.86rem",
            color: "rgba(255,255,255,0.58)"
          }}
        >
          <span>
            <strong style={{ color: "rgba(255,255,255,0.9)", fontWeight: 500 }}>
              {lang === "en" ? "Profile: " : "Perfil: "}
            </strong>
            {active.who}
          </span>
          <span style={{ color: "rgba(255,255,255,0.72)" }}>{active.ecosystem.join(" · ")}</span>
        </div>
      </div>
    </div>
  );
}
