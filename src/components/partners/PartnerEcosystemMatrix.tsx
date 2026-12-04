import { useState } from "react";
import {
  PARTNER_ECOSYSTEM_ITEMS,
  type EcosystemStatus,
  type PartnerModality
} from "@/lib/partners/schema";

type FilterKey = "all" | EcosystemStatus;

const STATUS_LABEL: Record<EcosystemStatus, { es: string; en: string; accent: string }> = {
  available: {
    es: "Disponible",
    en: "Available",
    accent: "#ffffff"
  },
  implementation: {
    es: "Capacidad de implementación",
    en: "Implementation",
    accent: "#f6bf9a"
  },
  in_development: {
    es: "En desarrollo",
    en: "In development",
    accent: "rgba(255, 255, 255, 0.48)"
  }
};

const MODALITY_SHORT: Record<PartnerModality, string> = {
  agency: "Agency",
  technology: "Technology",
  solution: "Solution",
  referral: "Referral"
};

const EN_ITEM_NAMES: Record<string, string> = {
  "api-mcp-integrations": "API & MCP Integrations",
  "custom-development": "Custom development"
};

export default function PartnerEcosystemMatrix({ lang = "es" }: { lang?: "es" | "en" }) {
  const [filter, setFilter] = useState<FilterKey>("all");

  const filters: Array<{ key: FilterKey; label: string }> = [
    { key: "all", label: lang === "en" ? "All" : "Todo" },
    { key: "available", label: lang === "en" ? "Available technologies" : "Tecnologías disponibles" },
    { key: "implementation", label: lang === "en" ? "Implementation capabilities" : "Capacidades de implementación" },
    { key: "in_development", label: lang === "en" ? "In development" : "En desarrollo" }
  ];

  const visibleItems =
    filter === "all"
      ? PARTNER_ECOSYSTEM_ITEMS
      : PARTNER_ECOSYSTEM_ITEMS.filter((item) => item.status === filter);

  return (
    <div style={{ display: "grid", gap: "1.75rem" }}>
      {/* Understated Editorial Filter Bar (text underline — zero neon pill spam) */}
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          gap: "1.5rem",
          borderBottom: "1px solid rgba(255, 255, 255, 0.14)",
          paddingBottom: "0.85rem"
        }}
      >
        {filters.map((f) => {
          const active = filter === f.key;
          return (
            <button
              key={f.key}
              type="button"
              onClick={() => setFilter(f.key)}
              style={{
                background: "transparent",
                border: "none",
                padding: "0.2rem 0",
                borderBottom: active ? "2px solid #e8451e" : "2px solid transparent",
                color: active ? "#ffffff" : "rgba(255, 255, 255, 0.5)",
                fontSize: "0.88rem",
                fontWeight: active ? 600 : 400,
                cursor: "pointer",
                transition: "color 140ms ease, border-color 140ms ease"
              }}
            >
              {f.label}
            </button>
          );
        })}
      </div>

      {/* Architectural Hairline Index Rows (Collins / Swiss editorial table feel) */}
      <div style={{ display: "grid" }}>
        {visibleItems.map((item) => {
          const status = STATUS_LABEL[item.status];
          return (
            <article
              key={item.id}
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 220px), 1fr))",
                gap: "1rem 2rem",
                alignItems: "baseline",
                padding: "1.35rem 0",
                borderBottom: "1px solid rgba(255, 255, 255, 0.11)"
              }}
            >
              <div>
                <h3
                  style={{
                    fontFamily: "var(--font-display)",
                    fontSize: "1.28rem",
                    fontWeight: 500,
                    letterSpacing: "-0.02em",
                    margin: 0,
                    color: "#ffffff"
                  }}
                >
                  {lang === "en" && EN_ITEM_NAMES[item.id] ? EN_ITEM_NAMES[item.id] : item.name}
                </h3>
                <span
                  style={{
                    display: "inline-block",
                    marginTop: "0.3rem",
                    fontSize: "0.74rem",
                    letterSpacing: "0.08em",
                    textTransform: "uppercase",
                    color: status.accent
                  }}
                >
                  {status[lang]}
                </span>
              </div>

              <p
                style={{
                  margin: 0,
                  fontSize: "0.94rem",
                  lineHeight: 1.56,
                  color: "rgba(255, 255, 255, 0.78)"
                }}
              >
                {item.summary[lang]}
              </p>

              <div style={{ display: "grid", gap: "0.35rem" }}>
                <p style={{ margin: 0, fontSize: "0.84rem", lineHeight: 1.48, color: "rgba(255, 255, 255, 0.56)" }}>
                  {item.partnerRole[lang]}
                </p>
                <span style={{ fontSize: "0.74rem", color: "rgba(255, 255, 255, 0.42)" }}>
                  {item.modalities.map((m) => MODALITY_SHORT[m]).join(" · ")}
                </span>
              </div>
            </article>
          );
        })}
      </div>

      {/* Honest scope note */}
      <p style={{ margin: 0, fontSize: "0.82rem", color: "rgba(255,255,255,0.48)", lineHeight: 1.55, maxWidth: "74ch" }}>
        {lang === "en"
          ? "Technologies marked 'In development' are under active evolution and open for early technical dialogue or controlled pilots. Scope, availability and commercial terms are evaluated individually."
          : "Las tecnologías marcadas «En desarrollo» están en evolución activa y abiertas a diálogo técnico temprano o pilotos controlados. El alcance, la disponibilidad y las condiciones comerciales se acuerdan individualmente."}
      </p>
    </div>
  );
}
