import { useEffect, useRef, useState } from "react";
import { ArrowRight, Check, Minus } from "lucide-react";
import { EnixGlyph } from "@/components/icons/EnixIcons";
import {
  SPRINT_CATALOG,
  SPRINT_FINDER_PROMPTS,
  type SprintId
} from "@/lib/sprints/catalog";

export default function SprintsEditorialExperience() {
  const [activeId, setActiveId] = useState<SprintId>("discovery");
  const [selectedNeedId, setSelectedNeedId] = useState<string | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);

  // Sync with existing deep-link anchors (#discovery, #engineering, #ai, #creative, #growth, #performance)
  useEffect(() => {
    const syncFromHash = () => {
      const hash = window.location.hash.replace(/^#/, "") as SprintId;
      if (SPRINT_CATALOG.some((s) => s.id === hash)) {
        setActiveId(hash);
      }
    };
    syncFromHash();
    window.addEventListener("hashchange", syncFromHash);
    return () => window.removeEventListener("hashchange", syncFromHash);
  }, []);

  const activeSprint = SPRINT_CATALOG.find((s) => s.id === activeId) || SPRINT_CATALOG[0];
  const activeNeed = selectedNeedId
    ? SPRINT_FINDER_PROMPTS.find((p) => p.id === selectedNeedId) || null
    : null;
  const recommendedSprint = activeNeed
    ? SPRINT_CATALOG.find((s) => s.id === activeNeed.recommendedSprintId) || activeSprint
    : null;

  const selectSprint = (id: SprintId, scrollToStage = false) => {
    setActiveId(id);
    if (typeof window !== "undefined") {
      window.history.replaceState(null, "", `#${id}`);
    }
    if (scrollToStage) {
      stageRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  const handleRequestSprint = (sprintId: SprintId) => {
    const sprint = SPRINT_CATALOG.find((s) => s.id === sprintId);
    if (!sprint) return;
    window.dispatchEvent(
      new CustomEvent("enix:prefill-inquiry", {
        detail: {
          inquiryType: "sprint",
          notes: sprint.prefillNote
        }
      })
    );
    document.getElementById("solicitar-sprint")?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <div style={{ display: "grid", gap: "clamp(3rem, 6vh, 5rem)" }}>
      {/* Invisible anchor markers so direct links /sprints/#growth etc. land cleanly */}
      <div aria-hidden="true" style={{ position: "relative", height: 0, overflow: "hidden" }}>
        {SPRINT_CATALOG.map((s) => (
          <span key={s.id} id={s.id} style={{ position: "absolute", top: "-96px" }} />
        ))}
      </div>

      {/* 1. Deterministic Sprint Finder (Zero LLM, crisp editorial selection) */}
      <section aria-label="Selector de Sprint recomendado" style={{ display: "grid", gap: "1.5rem" }}>
        <div style={{ display: "flex", flexWrap: "wrap", alignItems: "baseline", justifyContent: "space-between", gap: "1rem" }}>
          <div>
            <span style={{ fontSize: "0.75rem", letterSpacing: "0.14em", textTransform: "uppercase", color: "#f6bf9a" }}>
              Sprint Finder
            </span>
            <h2
              style={{
                fontFamily: "var(--font-display)",
                fontSize: "clamp(1.6rem, 3vw, 2.45rem)",
                fontWeight: 500,
                letterSpacing: "-0.025em",
                margin: "0.4rem 0 0",
                color: "#ffffff"
              }}
            >
              ¿Qué necesitas destrabar hoy?
            </h2>
          </div>
          <p style={{ margin: 0, fontSize: "0.92rem", color: "rgba(255,255,255,0.58)", maxWidth: "42ch" }}>
            Elige la situación que mejor describe tu momento actual y te sugerimos el punto de partida exacto.
          </p>
        </div>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 290px), 1fr))",
            borderTop: "1px solid rgba(255,255,255,0.14)"
          }}
        >
          {SPRINT_FINDER_PROMPTS.map((prompt) => {
            const isSelected = selectedNeedId === prompt.id;
            const target = SPRINT_CATALOG.find((s) => s.id === prompt.recommendedSprintId)!;
            return (
              <button
                key={prompt.id}
                type="button"
                onClick={() => {
                  setSelectedNeedId(prompt.id);
                  selectSprint(prompt.recommendedSprintId, false);
                }}
                style={{
                  textAlign: "left",
                  padding: "1.2rem 1.25rem 1.2rem 0.25rem",
                  background: isSelected ? "rgba(232, 69, 30, 0.1)" : "transparent",
                  border: "none",
                  borderBottom: "1px solid rgba(255,255,255,0.12)",
                  color: "#ffffff",
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: "1rem",
                  transition: "background 160ms ease"
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: "0.9rem", minWidth: 0 }}>
                  <EnixGlyph
                    name={target.glyph}
                    size={26}
                    accent={isSelected ? "#E8451E" : "rgba(246,191,154,0.7)"}
                    style={{ color: isSelected ? "#ffffff" : "rgba(255,255,255,0.62)" }}
                  />
                  <span style={{ fontSize: "0.95rem", lineHeight: 1.4, color: isSelected ? "#ffffff" : "rgba(255,255,255,0.82)", fontWeight: isSelected ? 500 : 400 }}>
                    {prompt.need}
                  </span>
                </div>
                <ArrowRight
                  size={16}
                  strokeWidth={1.6}
                  style={{
                    flexShrink: 0,
                    color: isSelected ? "#E8451E" : "rgba(255,255,255,0.35)",
                    transform: isSelected ? "translateX(3px)" : "none",
                    transition: "transform 160ms ease, color 160ms ease"
                  }}
                />
              </button>
            );
          })}
        </div>

        {/* Deterministic Recommendation Banner (always bound to activeNeed's exact recommendedSprint) */}
        {activeNeed && recommendedSprint && (
          <div
            role="status"
            style={{
              display: "flex",
              flexWrap: "wrap",
              alignItems: "center",
              justifyContent: "space-between",
              gap: "1.25rem",
              padding: "1.35rem 1.5rem",
              borderLeft: "2px solid #E8451E",
              background: "rgba(255,255,255,0.035)"
            }}
          >
            <div style={{ display: "grid", gap: "0.3rem", maxWidth: "62ch" }}>
              <span style={{ fontSize: "0.74rem", letterSpacing: "0.1em", textTransform: "uppercase", color: "#f6bf9a" }}>
                Recomendación sugerida · {recommendedSprint.name}
              </span>
              <p style={{ margin: 0, fontSize: "0.96rem", color: "#ffffff", lineHeight: 1.55 }}>
                {activeNeed.rationale}
              </p>
            </div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: "0.75rem" }}>
              <button
                type="button"
                className="lc-btn-vermilion"
                onClick={() => handleRequestSprint(recommendedSprint.id)}
              >
                Solicitar {recommendedSprint.shortName} →
              </button>
              <button
                type="button"
                className="lc-btn-ghost"
                onClick={() => {
                  selectSprint(recommendedSprint.id, true);
                }}
              >
                Ver detalle abajo
              </button>
            </div>
          </div>
        )}
      </section>

      {/* 2. Open Editorial Sprint Explorer (NO sidebar, NO 6 giant technical cards) */}
      <section ref={stageRef} style={{ scrollMarginTop: "100px", display: "grid", gap: "0" }}>
        {/* Horizontal Architectural Sprint Selector */}
        <div
          role="tablist"
          aria-label="Catálogo de seis Sprints"
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 165px), 1fr))",
            borderTop: "1px solid rgba(255,255,255,0.16)",
            borderBottom: "1px solid rgba(255,255,255,0.16)"
          }}
        >
          {SPRINT_CATALOG.map((sprint) => {
            const selected = sprint.id === activeId;
            return (
              <button
                key={sprint.id}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => selectSprint(sprint.id, false)}
                style={{
                  textAlign: "left",
                  padding: "1.25rem 1rem",
                  background: selected ? "rgba(255,255,255,0.045)" : "transparent",
                  border: "none",
                  borderBottom: selected ? "2px solid #E8451E" : "2px solid transparent",
                  color: "#ffffff",
                  cursor: "pointer",
                  display: "grid",
                  gap: "0.65rem",
                  transition: "background 160ms ease, border-color 160ms ease"
                }}
              >
                <EnixGlyph
                  name={sprint.glyph}
                  size={28}
                  accent={selected ? "#E8451E" : "rgba(255,255,255,0.35)"}
                  style={{ color: selected ? "#ffffff" : "rgba(255,255,255,0.48)" }}
                />
                <strong
                  style={{
                    fontFamily: "var(--font-display)",
                    fontSize: "0.98rem",
                    fontWeight: selected ? 600 : 400,
                    color: selected ? "#ffffff" : "rgba(255,255,255,0.58)",
                    lineHeight: 1.2
                  }}
                >
                  {sprint.name}
                </strong>
              </button>
            );
          })}
        </div>

        {/* Active Sprint Editorial Spread (Commercial benefit FIRST, technical scope SECOND) */}
        <div
          key={activeSprint.id}
          role="tabpanel"
          style={{
            padding: "clamp(2.25rem, 4.8vw, 3.75rem) 0 1rem",
            display: "grid",
            gap: "2.5rem"
          }}
        >
          {/* Top Monumental Pictogram + Commercial Outcome */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "minmax(0, auto) minmax(0, 1fr)",
              gap: "clamp(1.5rem, 4vw, 3.25rem)",
              alignItems: "start"
            }}
            className="sp-stage-head"
          >
            <div style={{ paddingTop: "0.25rem", color: "#ffffff" }}>
              <EnixGlyph name={activeSprint.glyph} size={82} accent="#E8451E" />
            </div>

            <div style={{ display: "grid", gap: "1rem" }}>
              <h3
                style={{
                  fontFamily: "var(--font-display)",
                  fontSize: "clamp(2rem, 4vw, 3.4rem)",
                  lineHeight: 1.02,
                  letterSpacing: "-0.035em",
                  fontWeight: 500,
                  margin: 0,
                  color: "#ffffff"
                }}
              >
                {activeSprint.name}
              </h3>

              <p
                style={{
                  margin: 0,
                  fontSize: "clamp(1.12rem, 1.7vw, 1.38rem)",
                  lineHeight: 1.48,
                  color: "#f6bf9a",
                  maxWidth: "56ch"
                }}
              >
                {activeSprint.outcome}
              </p>

              <p
                style={{
                  margin: 0,
                  fontSize: "0.98rem",
                  lineHeight: 1.62,
                  color: "rgba(255,255,255,0.74)",
                  maxWidth: "60ch"
                }}
              >
                <strong style={{ color: "#ffffff", fontWeight: 500 }}>Qué resuelve: </strong>
                {activeSprint.problem}
              </p>

              <div style={{ marginTop: "0.5rem" }}>
                <button
                  type="button"
                  className="lc-btn-vermilion"
                  onClick={() => handleRequestSprint(activeSprint.id)}
                >
                  Solicitar {activeSprint.name} →
                </button>
              </div>
            </div>
          </div>

          {/* Scope Comparison: Qué incluye vs Qué no incluye */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 290px), 1fr))",
              gap: "clamp(1.75rem, 4vw, 3.5rem)",
              paddingTop: "2rem",
              borderTop: "1px solid rgba(255,255,255,0.12)"
            }}
          >
            <div>
              <span style={{ display: "block", fontSize: "0.75rem", letterSpacing: "0.14em", textTransform: "uppercase", color: "rgba(255,255,255,0.5)", marginBottom: "1rem" }}>
                Qué incluye
              </span>
              <ul style={{ listStyle: "none", padding: 0, margin: 0, display: "grid", gap: "0.85rem" }}>
                {activeSprint.includes.map((item) => (
                  <li key={item} style={{ display: "flex", gap: "0.7rem", alignItems: "flex-start", color: "rgba(255,255,255,0.88)", fontSize: "0.96rem", lineHeight: 1.55 }}>
                    <Check size={16} strokeWidth={2} style={{ color: "#6ee7b7", marginTop: "0.22rem", flexShrink: 0 }} />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <span style={{ display: "block", fontSize: "0.75rem", letterSpacing: "0.14em", textTransform: "uppercase", color: "rgba(255,255,255,0.5)", marginBottom: "1rem" }}>
                Qué no incluye
              </span>
              <ul style={{ listStyle: "none", padding: 0, margin: 0, display: "grid", gap: "0.85rem" }}>
                {activeSprint.excludes.map((item) => (
                  <li key={item} style={{ display: "flex", gap: "0.7rem", alignItems: "flex-start", color: "rgba(255,255,255,0.68)", fontSize: "0.96rem", lineHeight: 1.55 }}>
                    <Minus size={16} strokeWidth={2} style={{ color: "#E8451E", marginTop: "0.22rem", flexShrink: 0 }} />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Deliverable & Client Inputs Footer */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 290px), 1fr))",
              gap: "clamp(1.75rem, 4vw, 3.5rem)",
              paddingTop: "1.75rem",
              borderTop: "1px solid rgba(255,255,255,0.1)"
            }}
          >
            <div>
              <span style={{ display: "block", fontSize: "0.75rem", letterSpacing: "0.14em", textTransform: "uppercase", color: "#f6bf9a", marginBottom: "0.5rem" }}>
                Qué se entrega
              </span>
              <p style={{ margin: 0, fontSize: "0.96rem", lineHeight: 1.58, color: "rgba(255,255,255,0.86)" }}>
                {activeSprint.deliverable}
              </p>
            </div>
            <div>
              <span style={{ display: "block", fontSize: "0.75rem", letterSpacing: "0.14em", textTransform: "uppercase", color: "rgba(255,255,255,0.5)", marginBottom: "0.5rem" }}>
                Qué necesitas aportar
              </span>
              <p style={{ margin: 0, fontSize: "0.96rem", lineHeight: 1.58, color: "rgba(255,255,255,0.74)" }}>
                {activeSprint.inputs}
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
