import { useState } from "react";
import { Briefcase, Cable, Code2, KeyRound, LayoutGrid, MessageSquare } from "lucide-react";
import { EnixGlyph } from "@/components/icons/EnixIcons";
import {
  PARTNER_ECOSYSTEM_ITEMS,
  type EcosystemStatus
} from "@/lib/partners/schema";

type FilterKey = "all" | EcosystemStatus;

const EN_ITEM_NAMES: Record<string, string> = {
  "api-mcp-integrations": "API & MCP Integrations",
  "custom-development": "Custom development"
};

/**
 * Concise, scannable one-line descriptions tailored for quick executive reading.
 */
const CONCISE_COPY: Record<string, { es: string; en: string }> = {
  "novvor-cloud-identity": {
    es: "Autenticación, sesiones y control de permisos para portales y apps.",
    en: "Authentication, sessions and role-based access for portals and apps."
  },
  "api-mcp-integrations": {
    es: "Conectores tipados, OpenAPI y servidores MCP hacia ERP y CRM.",
    en: "Typed connectors, OpenAPI contracts and MCP servers for ERP & CRM."
  },
  "enix-factory": {
    es: "Software a medida, apps y sistemas empresariales bajo tu marca.",
    en: "Custom software, web/mobile apps and enterprise systems under your brand."
  },
  "enix-experiences": {
    es: "Sitios editoriales, motion, WebGL/3D y lanzamientos de alto impacto.",
    en: "Editorial websites, motion, WebGL/3D and high-impact digital launches."
  },
  "enix-growth": {
    es: "SEO técnico, landing pages de conversión y medición conectada a CRM.",
    en: "Technical SEO, conversion landing pages and CRM-linked analytics."
  },
  "custom-development": {
    es: "Módulos a medida, automatizaciones y rescate de sistemas críticos.",
    en: "Bespoke modules, workflow automations and technical system rescue."
  },
  "novvor-messaging": {
    es: "Mensajería omnicanal con continuidad de sesión y traspaso humano.",
    en: "Omnichannel messaging with session continuity and human handoff."
  },
  "orbit-intelligence": {
    es: "Orquestación de agentes de IA supervisados con control de costos.",
    en: "Supervised AI agent orchestration with governance and cost controls."
  },
  "novvor-workspace": {
    es: "Entorno modular para coordinación operativa y seguimiento de entregas.",
    en: "Modular workspace for team coordination and delivery visibility."
  },
  "vega-business-suite": {
    es: "Suite empresarial para gestión comercial, operativa y administrativa.",
    en: "Business suite for commercial, operational and administrative control."
  }
};

function EcosystemIcon({ id }: { id: string }) {
  switch (id) {
    case "novvor-cloud-identity":
      return <KeyRound size={24} strokeWidth={1.65} color="#f6b88e" aria-hidden="true" />;
    case "api-mcp-integrations":
      return <Cable size={24} strokeWidth={1.65} color="#f6b88e" aria-hidden="true" />;
    case "enix-factory":
      return <EnixGlyph name="factory" size={28} accent="#e8451e" style={{ color: "#ffffff" }} />;
    case "enix-experiences":
      return <EnixGlyph name="creative" size={28} accent="#e8451e" style={{ color: "#ffffff" }} />;
    case "enix-growth":
      return <EnixGlyph name="growth" size={28} accent="#e8451e" style={{ color: "#ffffff" }} />;
    case "custom-development":
      return <Code2 size={24} strokeWidth={1.65} color="#f6b88e" aria-hidden="true" />;
    case "novvor-messaging":
      return <MessageSquare size={24} strokeWidth={1.65} color="#f6b88e" aria-hidden="true" />;
    case "orbit-intelligence":
      return <EnixGlyph name="ai" size={28} accent="#e8451e" style={{ color: "#ffffff" }} />;
    case "novvor-workspace":
      return <LayoutGrid size={24} strokeWidth={1.65} color="#f6b88e" aria-hidden="true" />;
    default:
      return <Briefcase size={24} strokeWidth={1.65} color="#f6b88e" aria-hidden="true" />;
  }
}

export default function PartnerEcosystemMatrix({ lang = "es" }: { lang?: "es" | "en" }) {
  const [filter, setFilter] = useState<FilterKey>("all");

  const filters: Array<{ key: FilterKey; label: string }> = [
    { key: "all", label: lang === "en" ? "All" : "Todo" },
    { key: "available", label: lang === "en" ? "Technologies" : "Tecnologías" },
    { key: "implementation", label: lang === "en" ? "Implementation" : "Implementación" },
    { key: "in_development", label: lang === "en" ? "In development" : "En desarrollo" }
  ];

  const visibleItems =
    filter === "all"
      ? PARTNER_ECOSYSTEM_ITEMS
      : PARTNER_ECOSYSTEM_ITEMS.filter((item) => item.status === filter);

  return (
    <div style={{ display: "grid", gap: "1.65rem" }}>
      {/* Compact Filter Tabs */}
      <div
        role="tablist"
        aria-label={lang === "en" ? "Filter ecosystem capabilities" : "Filtrar ecosistema"}
        style={{
          display: "flex",
          flexWrap: "wrap",
          gap: "0.55rem"
        }}
      >
        {filters.map((f) => {
          const active = filter === f.key;
          return (
            <button
              key={f.key}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setFilter(f.key)}
              style={{
                background: active ? "#e8451e" : "rgba(255, 255, 255, 0.05)",
                border: active ? "1px solid #e8451e" : "1px solid rgba(255, 255, 255, 0.14)",
                borderRadius: 999,
                padding: "0.48rem 0.95rem",
                color: active ? "#ffffff" : "rgba(255, 255, 255, 0.78)",
                fontSize: "0.85rem",
                fontWeight: active ? 600 : 500,
                cursor: "pointer",
                transition: "background 140ms ease, border-color 140ms ease, color 140ms ease"
              }}
            >
              {f.label}
            </button>
          );
        })}
      </div>

      {/* Crisp Icon-Led Scannable Grid (1 concise line per item, no redundant "Disponible" noise) */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 285px), 1fr))",
          gap: "0.95rem"
        }}
      >
        {visibleItems.map((item) => {
          const isRoadmap = item.status === "in_development";
          const title = lang === "en" && EN_ITEM_NAMES[item.id] ? EN_ITEM_NAMES[item.id] : item.name;
          const desc = CONCISE_COPY[item.id]?.[lang] || item.summary[lang];

          return (
            <article
              key={item.id}
              style={{
                display: "flex",
                alignItems: "flex-start",
                gap: "0.95rem",
                padding: "1.25rem 1.3rem",
                borderRadius: 16,
                border: "1px solid rgba(255, 255, 255, 0.11)",
                background: isRoadmap ? "rgba(255, 255, 255, 0.025)" : "#141211"
              }}
            >
              <div
                style={{
                  flexShrink: 0,
                  width: 40,
                  height: 40,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  marginTop: "0.05rem"
                }}
              >
                <EcosystemIcon id={item.id} />
              </div>

              <div style={{ minWidth: 0, display: "grid", gap: "0.35rem" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "0.55rem", flexWrap: "wrap" }}>
                  <h3
                    style={{
                      fontFamily: "var(--font-display)",
                      fontSize: "1.06rem",
                      fontWeight: 600,
                      letterSpacing: "-0.015em",
                      margin: 0,
                      color: isRoadmap ? "rgba(255, 255, 255, 0.86)" : "#ffffff"
                    }}
                  >
                    {title}
                  </h3>
                  {isRoadmap && (
                    <span
                      style={{
                        fontSize: "0.7rem",
                        fontWeight: 600,
                        padding: "0.14rem 0.5rem",
                        borderRadius: 999,
                        border: "1px solid rgba(255, 255, 255, 0.16)",
                        color: "rgba(255, 255, 255, 0.62)"
                      }}
                    >
                      {lang === "en" ? "In development" : "En desarrollo"}
                    </span>
                  )}
                </div>

                <p
                  style={{
                    margin: 0,
                    fontSize: "0.89rem",
                    lineHeight: 1.5,
                    color: "rgba(255, 255, 255, 0.72)"
                  }}
                >
                  {desc}
                </p>
              </div>
            </article>
          );
        })}
      </div>

      {/* Concise honesty note */}
      <p style={{ margin: 0, fontSize: "0.82rem", color: "rgba(255,255,255,0.48)", lineHeight: 1.5, maxWidth: "68ch" }}>
        {lang === "en"
          ? "Items marked 'In development' are open for early technical dialogue; availability and terms are confirmed per case."
          : "Las plataformas marcadas como «En desarrollo» están abiertas a diálogo técnico temprano; su alcance se confirma caso a caso."}
      </p>
    </div>
  );
}
