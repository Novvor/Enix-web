import { useState } from "react";

interface CrisisCase {
  id: string;
  label: string;
  beforeTitle: string;
  beforeSymptoms: string[];
  afterTitle: string;
  afterOutcomes: string[];
}

const CASES: CrisisCase[] = [
  {
    id: "legacy",
    label: "Código heredado o abandonado",
    beforeTitle: "Sistema fracturado sin dueño técnico",
    beforeSymptoms: [
      "El proveedor o desarrollador anterior dejó el código sin documentación ni pruebas.",
      "Cada cambio pequeño rompe otra pantalla en producción.",
      "Dependencias desactualizadas impiden compilar o escalar con seguridad."
    ],
    afterTitle: "Base auditable, tipada y mantenible",
    afterOutcomes: [
      "Mapa de arquitectura real y deuda priorizada por riesgo de negocio.",
      "Pruebas automatizadas en flujos críticos antes de tocar producción.",
      "Repositorio limpio y documentado que tu equipo puede heredar sin dependencia cautiva."
    ]
  },
  {
    id: "perf",
    label: "Rendimiento, caídas y SEO técnico",
    beforeTitle: "Experiencia lenta que hace perder ventas",
    beforeSymptoms: [
      "Tiempos de carga lentos en móvil, scripts bloqueantes y errores silenciosos.",
      "Páginas desindexadas, rutas rotas o pérdidas de tráfico tras un rediseño.",
      "Consumo descontrolado de servidor o consultas a base de datos sin índices."
    ],
    afterTitle: "Operación rápida, medible y estable",
    afterOutcomes: [
      "Optimización de consultas, caché, imágenes y bundle frontend.",
      "Corrección de canonicals, redirecciones 301 limpias y arquitectura indexable.",
      "Monitoreo real de errores y tiempos de respuesta."
    ]
  },
  {
    id: "integrations",
    label: "Integraciones rotas y datos duplicados",
    beforeTitle: "Trabajo manual parchando errores cada semana",
    beforeSymptoms: [
      "Pedidos o pagos que se duplican cuando un webhook reintenta.",
      "ERP, CRM y web desincronizados obligando a cuadrar en Excel.",
      "Errores de autenticación o llaves expuestas sin control de reintento."
    ],
    afterTitle: "Conectores idempotentes y trazables",
    afterOutcomes: [
      "Colas y llaves de idempotencia que eliminan registros duplicados.",
      "Validación estricta de esquemas y alertas claras ante fallos externos.",
      "Registro auditable para diagnosticar cualquier incidencia en minutos."
    ]
  },
  {
    id: "ai-debt",
    label: "Prototipo generado con IA bloqueado",
    beforeTitle: "Demo rápida que no soporta clientes reales",
    beforeSymptoms: [
      "Vibe-code o MVP que funcionaba en demo pero falla con usuarios concurrentes.",
      "Falta validación en servidor, control de permisos o seguridad de datos.",
      "Imposible sumar nuevas funciones sin reescribir medio proyecto."
    ],
    afterTitle: "Producto endurecido para producción",
    afterOutcomes: [
      "Conservamos lo que aporta valor y reestructuramos las capas críticas.",
      "Seguridad, autenticación, roles y contratos de API en servidor.",
      "Hoja de ruta limpia para crecer sin empezar desde cero innecesariamente."
    ]
  }
];

export default function RescueTransformStage() {
  const [activeId, setActiveId] = useState(CASES[0].id);
  const [viewMode, setViewMode] = useState<"split" | "before" | "after">("split");
  const item = CASES.find((c) => c.id === activeId) || CASES[0];

  return (
    <div style={{ display: "grid", gap: "1.4rem" }}>
      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: "0.85rem" }}>
        <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem" }}>
          {CASES.map((c) => {
            const active = c.id === item.id;
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => setActiveId(c.id)}
                style={{
                  padding: "0.62rem 1rem",
                  borderRadius: 999,
                  border: active ? "1px solid #e8451e" : "1px solid rgba(255,255,255,0.18)",
                  background: active ? "rgba(232,69,30,0.22)" : "rgba(255,255,255,0.04)",
                  color: "#fff",
                  fontSize: "0.84rem",
                  fontWeight: 600,
                  cursor: "pointer"
                }}
              >
                {c.label}
              </button>
            );
          })}
        </div>

        <div
          role="group"
          aria-label="Modo de comparación"
          style={{
            display: "inline-flex",
            padding: "0.25rem",
            borderRadius: 999,
            border: "1px solid rgba(255,255,255,0.16)",
            background: "rgba(255,255,255,0.04)"
          }}
        >
          {(
            [
              { id: "before", label: "Antes" },
              { id: "split", label: "Comparativa" },
              { id: "after", label: "Estabilizado" }
            ] as const
          ).map((mode) => (
            <button
              key={mode.id}
              type="button"
              onClick={() => setViewMode(mode.id)}
              style={{
                padding: "0.42rem 0.85rem",
                borderRadius: 999,
                border: "none",
                background: viewMode === mode.id ? "#e8451e" : "transparent",
                color: viewMode === mode.id ? "#fff" : "rgba(255,255,255,0.7)",
                fontSize: "0.78rem",
                fontWeight: 600,
                cursor: "pointer"
              }}
            >
              {mode.label}
            </button>
          ))}
        </div>
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns:
            viewMode === "split" ? "repeat(auto-fit, minmax(min(100%, 320px), 1fr))" : "1fr",
          gap: "1.25rem"
        }}
      >
        {(viewMode === "split" || viewMode === "before") && (
          <div
            style={{
              padding: "clamp(1.4rem, 3vw, 2.1rem)",
              borderRadius: 16,
              border: "1px solid rgba(232, 69, 30, 0.38)",
              background: "linear-gradient(160deg, rgba(58, 18, 12, 0.45) 0%, rgba(14, 11, 11, 0.94) 100%)"
            }}
          >
            <span className="lc-mono-tag" style={{ color: "#ff9b7d" }}>
              ESTADO INICIAL · FRICCIÓN Y RIESGO
            </span>
            <h3 style={{ fontFamily: "var(--font-display)", fontSize: "clamp(1.35rem, 2.3vw, 1.8rem)", marginTop: "0.65rem", color: "#fff" }}>
              {item.beforeTitle}
            </h3>
            <ul style={{ listStyle: "none", padding: 0, margin: "1.15rem 0 0", display: "grid", gap: "0.75rem" }}>
              {item.beforeSymptoms.map((s) => (
                <li key={s} style={{ display: "flex", gap: "0.65rem", color: "rgba(255,255,255,0.85)", fontSize: "0.95rem", lineHeight: 1.55 }}>
                  <span style={{ color: "#e8451e", fontFamily: "var(--font-mono)", fontWeight: 700 }}>!</span>
                  <span>{s}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {(viewMode === "split" || viewMode === "after") && (
          <div
            style={{
              padding: "clamp(1.4rem, 3vw, 2.1rem)",
              borderRadius: 16,
              border: "1px solid rgba(110, 231, 183, 0.36)",
              background: "linear-gradient(160deg, rgba(16, 44, 34, 0.48) 0%, rgba(11, 13, 12, 0.94) 100%)"
            }}
          >
            <span className="lc-mono-tag" style={{ color: "#6ee7b7" }}>
              POST-RESCUE ENIX · ARQUITECTURA ESTABILIZADA
            </span>
            <h3 style={{ fontFamily: "var(--font-display)", fontSize: "clamp(1.35rem, 2.3vw, 1.8rem)", marginTop: "0.65rem", color: "#fff" }}>
              {item.afterTitle}
            </h3>
            <ul style={{ listStyle: "none", padding: 0, margin: "1.15rem 0 0", display: "grid", gap: "0.75rem" }}>
              {item.afterOutcomes.map((o) => (
                <li key={o} style={{ display: "flex", gap: "0.65rem", color: "#f8f6f2", fontSize: "0.95rem", lineHeight: 1.55 }}>
                  <span style={{ color: "#6ee7b7", fontFamily: "var(--font-mono)", fontWeight: 700 }}>✓</span>
                  <span>{o}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}
