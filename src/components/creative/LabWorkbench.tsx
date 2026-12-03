import { useState } from "react";

type LabCategory = "all" | "creative-dev" | "webgl" | "agentic-ai" | "operations";

interface LabItem {
  id: string;
  code: string;
  title: string;
  category: Exclude<LabCategory, "all">;
  categoryLabel: string;
  status: string;
  summary: string;
  href: string;
  cta: string;
  image?: string;
}

const ITEMS: LabItem[] = [
  {
    id: "living-canvas",
    code: "LAB-01",
    title: "Living Canvas Scroll & GLSL Engine",
    category: "creative-dev",
    categoryLabel: "Creative Dev",
    status: "En producción en portada",
    summary: "Shader GLSL reactivo al puntero combinado con coreografía full-viewport en GSAP ScrollTrigger y degradación limpia en móvil.",
    href: "/",
    cta: "Ver en portada →",
    image: "/assets/plates/plate-experiences.jpg"
  },
  {
    id: "parametric-3d",
    code: "LAB-02",
    title: "Configurador Escultórico 3D PBR",
    category: "webgl",
    categoryLabel: "WebGL / Three.js",
    status: "Interactivo en vivo",
    summary: "Superficie paramétrica procedural con cambio de materiales PBR, iluminación de estudio y torsión controlada en tiempo real.",
    href: "/experiences/",
    cta: "Abrir configurador 3D →",
    image: "/assets/plates/plate-factory.jpg"
  },
  {
    id: "agentic-sim",
    code: "LAB-03",
    title: "Orquestador Agentic AI (10 Estados)",
    category: "agentic-ai",
    categoryLabel: "Agentic AI",
    status: "Simulación operativa",
    summary: "Recorrido interactivo por RAG verificado, herramientas tipadas, Policy Guard, Human-in-the-Loop y trazabilidad.",
    href: "/factory/agentic-systems/",
    cta: "Ejecutar simulador →",
    image: "/assets/plates/plate-industries.jpg"
  },
  {
    id: "growth-modeler",
    code: "LAB-04",
    title: "Simulador de Embudo & CRO",
    category: "operations",
    categoryLabel: "Operaciones & Growth",
    status: "Modelo ilustrativo",
    summary: "Visualización de 6 etapas de adquisición a retención con modelador hipotético transparente de conversión y calificación.",
    href: "/growth/",
    cta: "Abrir simulador →",
    image: "/assets/plates/plate-growth.jpg"
  },
  {
    id: "demo-orders",
    code: "LAB-05",
    title: "Flujo de Gestión de Pedidos B2B",
    category: "operations",
    categoryLabel: "Operaciones",
    status: "Demo interactiva",
    summary: "Recorrido funcional entre ventas, bodega, despacho y entrega con datos de ejemplo para ilustrar trazabilidad interna.",
    href: "/demos/order-management/",
    cta: "Probar flujo →"
  },
  {
    id: "demo-automation",
    code: "LAB-06",
    title: "Automatización de Cotizaciones & Soporte",
    category: "agentic-ai",
    categoryLabel: "Agentic AI",
    status: "Demo interactiva",
    summary: "Comparativa interactiva antes/después de clasificar y enrutar solicitudes empresariales con validación humana.",
    href: "/demos/automation/",
    cta: "Probar automatización →"
  }
];

const FILTERS: { id: LabCategory; label: string }[] = [
  { id: "all", label: "Todos" },
  { id: "creative-dev", label: "Creative Dev" },
  { id: "webgl", label: "WebGL" },
  { id: "agentic-ai", label: "Agentic AI" },
  { id: "operations", label: "Operaciones" }
];

export default function LabWorkbench() {
  const [filter, setFilter] = useState<LabCategory>("all");
  const [viewMode, setViewMode] = useState<"spatial" | "list">("spatial");

  const visible = filter === "all" ? ITEMS : ITEMS.filter((item) => item.category === filter);

  return (
    <div style={{ display: "grid", gap: "1.6rem" }}>
      {/* Filter & View Switcher Bar */}
      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: "0.9rem" }}>
        <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem" }} role="tablist" aria-label="Filtrar experimentos">
          {FILTERS.map((f) => {
            const active = f.id === filter;
            return (
              <button
                key={f.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setFilter(f.id)}
                style={{
                  padding: "0.58rem 1rem",
                  borderRadius: 999,
                  border: active ? "1px solid #e8451e" : "1px solid rgba(255,255,255,0.18)",
                  background: active ? "#e8451e" : "rgba(255,255,255,0.04)",
                  color: "#fff",
                  fontSize: "0.84rem",
                  fontWeight: 600,
                  cursor: "pointer"
                }}
              >
                {f.label}
              </button>
            );
          })}
        </div>

        <div
          role="group"
          aria-label="Modo de visualización"
          style={{
            display: "inline-flex",
            padding: "0.24rem",
            borderRadius: 999,
            border: "1px solid rgba(255,255,255,0.16)",
            background: "rgba(255,255,255,0.04)"
          }}
        >
          <button
            type="button"
            onClick={() => setViewMode("spatial")}
            style={{
              padding: "0.42rem 0.9rem",
              borderRadius: 999,
              border: "none",
              background: viewMode === "spatial" ? "#f8f6f2" : "transparent",
              color: viewMode === "spatial" ? "#131110" : "rgba(255,255,255,0.74)",
              fontSize: "0.78rem",
              fontWeight: 700,
              cursor: "pointer"
            }}
          >
            Vista Espacial
          </button>
          <button
            type="button"
            onClick={() => setViewMode("list")}
            style={{
              padding: "0.42rem 0.9rem",
              borderRadius: 999,
              border: "none",
              background: viewMode === "list" ? "#f8f6f2" : "transparent",
              color: viewMode === "list" ? "#131110" : "rgba(255,255,255,0.74)",
              fontSize: "0.78rem",
              fontWeight: 700,
              cursor: "pointer"
            }}
          >
            Lista Accesible
          </button>
        </div>
      </div>

      {/* Spatial Grid View */}
      {viewMode === "spatial" ? (
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill, minmax(min(100%, 330px), 1fr))",
            gap: "1.25rem"
          }}
        >
          {visible.map((item) => (
            <article
              key={item.id}
              style={{
                borderRadius: 16,
                overflow: "hidden",
                border: "1px solid rgba(255,255,255,0.14)",
                background: "rgba(18, 16, 16, 0.85)",
                display: "flex",
                flexDirection: "column"
              }}
            >
              {item.image && (
                <div style={{ aspectRatio: "16 / 9", overflow: "hidden", background: "#0b0a0a" }}>
                  <img
                    src={item.image}
                    alt={item.title}
                    loading="lazy"
                    decoding="async"
                    style={{ width: "100%", height: "100%", objectFit: "cover", opacity: 0.86 }}
                  />
                </div>
              )}
              <div style={{ padding: "1.35rem", display: "flex", flexDirection: "column", gap: "0.7rem", flex: 1 }}>
                <div style={{ display: "flex", justifyContent: "space-between", gap: "0.5rem", alignItems: "center" }}>
                  <span className="lc-mono-tag" style={{ fontSize: "0.68rem" }}>
                    {item.code} · {item.categoryLabel}
                  </span>
                  <span style={{ fontSize: "0.72rem", color: "#6ee7b7", fontFamily: "var(--font-mono)" }}>
                    {item.status}
                  </span>
                </div>
                <h3 style={{ fontFamily: "var(--font-display)", fontSize: "1.3rem", margin: 0, color: "#fff" }}>
                  {item.title}
                </h3>
                <p style={{ margin: 0, color: "rgba(255,255,255,0.78)", fontSize: "0.93rem", lineHeight: 1.55 }}>
                  {item.summary}
                </p>
                <div style={{ marginTop: "auto", paddingTop: "0.75rem" }}>
                  <a href={item.href} className="lc-btn-ghost" style={{ width: "100%" }}>
                    {item.cta}
                  </a>
                </div>
              </div>
            </article>
          ))}
        </div>
      ) : (
        /* Accessible Structured List View */
        <div style={{ display: "grid", gap: "0.75rem" }}>
          {visible.map((item) => (
            <article
              key={item.id}
              style={{
                padding: "1.15rem 1.35rem",
                borderRadius: 12,
                border: "1px solid rgba(255,255,255,0.14)",
                background: "rgba(18, 16, 16, 0.82)",
                display: "flex",
                flexWrap: "wrap",
                alignItems: "center",
                justifyContent: "space-between",
                gap: "1rem"
              }}
            >
              <div style={{ flex: "1 1 320px" }}>
                <span className="lc-mono-tag" style={{ fontSize: "0.68rem" }}>
                  {item.code} · {item.categoryLabel} · {item.status}
                </span>
                <h3 style={{ fontFamily: "var(--font-display)", fontSize: "1.2rem", margin: "0.35rem 0 0.25rem", color: "#fff" }}>
                  {item.title}
                </h3>
                <p style={{ margin: 0, color: "rgba(255,255,255,0.76)", fontSize: "0.9rem" }}>{item.summary}</p>
              </div>
              <a href={item.href} className="lc-btn-vermilion">
                {item.cta}
              </a>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
