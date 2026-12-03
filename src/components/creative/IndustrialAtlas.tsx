import { useState } from "react";

interface SectorLayer {
  id: string;
  label: string;
  code: string;
  summary: string;
  artifacts: string[];
}

interface IndustrySector {
  id: string;
  code: string;
  name: string;
  tagline: string;
  href?: string;
  layers: SectorLayer[];
}

const SECTORS_ES: IndustrySector[] = [
  {
    id: "industrial",
    code: "SEC-01",
    name: "Minería e Industria",
    tagline: "Operaciones en terreno con conectividad intermitente, activos críticos y trazabilidad obligatoria.",
    href: "/industries/industrial/",
    layers: [
      {
        id: "field",
        code: "L1 · TERRENO",
        label: "Captura Offline-First",
        summary: "Formularios de inspección, checklists de seguridad y órdenes de mantenimiento que operan sin señal y sincronizan al reconectar.",
        artifacts: ["App móvil / PWA offline con colas de sincronización", "Evidencia fotográfica con marca temporal", "Firmas y estados por cuadrilla"]
      },
      {
        id: "erp",
        code: "L2 · INTEGRACIÓN",
        label: "Puente ERP & Legacy",
        summary: "Conectores auditables entre terreno y sistemas administrativos existentes sin interrumpir la operación diaria.",
        artifacts: ["APIs idempotentes y colas de reintento", "Validación de esquemas antes de escribir en ERP", "Registro de conflictos y recuperación"]
      },
      {
        id: "ops",
        code: "L3 · CONTROL",
        label: "Tablero de Supervisión",
        summary: "Visibilidad consolidada de órdenes abiertas, tiempos muertos, desviaciones y cumplimiento por faena o planta.",
        artifacts: ["Panel por roles (operador, supervisor, gerencia)", "Alertas operativas configurables", "Exportación limpia para auditoría"]
      },
      {
        id: "ai",
        code: "L4 · IA SUPERVISADA",
        label: "Consulta Técnica & Protocolos",
        summary: "Asistentes documentales sobre manuales de equipos y procedimientos internos con fuentes citadas y sin autonomía no autorizada.",
        artifacts: ["Búsqueda RAG sobre manuales aprobados", "Asistencia en redacción de reportes de turno", "Control de permisos por área"]
      }
    ]
  },
  {
    id: "contractors",
    code: "SEC-02",
    name: "Contratistas y Servicios en Terreno",
    tagline: "Coordinación multi-cuadrilla, estados de pago, acreditaciones y control de avance por proyecto.",
    layers: [
      {
        id: "field",
        code: "L1 · TERRENO",
        label: "Partes Diarios Digitales",
        summary: "Reemplaza planillas sueltas y mensajes de WhatsApp por partes estructurados con horas, materiales y respaldo.",
        artifacts: ["Registro de asistencia y avances por frente", "Control de consumibles y equipos asignados", "Cierre diario validado por jefatura"]
      },
      {
        id: "erp",
        code: "L2 · INTEGRACIÓN",
        label: "Estados de Pago & Facturación",
        summary: "Consolida automáticamente lo ejecutado en terreno para preparar estados de pago sin semanas de cuadratura manual.",
        artifacts: ["Cálculo de avance físico vs contratado", "Respaldo documental centralizado", "Integración con contabilidad / facturación"]
      },
      {
        id: "ops",
        code: "L3 · CONTROL",
        label: "Portal de Clientes y Mandantes",
        summary: "Acceso controlado para que cada cliente consulte avances, documentación vigente y aprobaciones.",
        artifacts: ["Seguimiento en tiempo real de hitos", "Alertas de vencimiento de acreditaciones", "Historial completo de observaciones"]
      },
      {
        id: "ai",
        code: "L4 · IA SUPERVISADA",
        label: "Clasificación de Solicitudes",
        summary: "Asistencia para procesar bases técnicas, requerimientos de licitación y preguntas frecuentes de clientes.",
        artifacts: ["Extracción estructurada de requisitos", "Detección de documentos faltantes", "Revisión humana obligatoria"]
      }
    ]
  },
  {
    id: "education",
    code: "SEC-03",
    name: "Educación, OTEC y Capacitación",
    tagline: "Admisión comercial, gestión de cursos, asistencia verificable y portales modernos para alumnos y empresas.",
    href: "/industries/education/",
    layers: [
      {
        id: "field",
        code: "L1 · CAPTACIÓN",
        label: "Admisión y Matrícula Digital",
        summary: "Sitios rápidos, flujos claros de inscripción y seguimiento automatizado de postulantes sin perder leads.",
        artifacts: ["Catálogo de programas con filtros claros", "Inscripción en pasos simples y pagos", "Conexión directa con CRM y campañas"]
      },
      {
        id: "erp",
        code: "L2 · GESTIÓN",
        label: "Operación Académica & OTEC",
        summary: "Control centralizado de cursos, relatores, horarios, asistencia y emisión ordenada de certificados.",
        artifacts: ["Panel de alumnos, relatores y empresas cliente", "Trazabilidad de asistencia y evaluaciones", "Generación verificable de diplomas"]
      },
      {
        id: "ops",
        code: "L3 · PORTAL",
        label: "Experiencia del Estudiante",
        summary: "Portales limpios en móvil y escritorio para materiales, calendario, avisos y soporte sin fricción.",
        artifacts: ["Acceso unificado a clases y recursos", "Notificaciones de sesiones y plazos", "Métricas de permanencia y completitud"]
      },
      {
        id: "ai",
        code: "L4 · IA SUPERVISADA",
        label: "Orientación de Programas",
        summary: "Asistentes que responden dudas de mallas, requisitos y fechas derivando casos complejos a admisión humana.",
        artifacts: ["Base de conocimiento actualizada por programa", "Calificación inicial de interesados", "Handoff directo a equipo comercial"]
      }
    ]
  },
  {
    id: "healthcare",
    code: "SEC-04",
    name: "Salud, Clínicas y Centros",
    tagline: "Agenda inteligente, comunicación con pacientes y portales administrativos diseñados con criterio de privacidad.",
    layers: [
      {
        id: "field",
        code: "L1 · PACIENTES",
        label: "Reserva y Confirmación Clara",
        summary: "Agendamiento en línea sin llamadas repetitivas, recordatorios automáticos y reprogramación ordenada.",
        artifacts: ["Disponibilidad por especialidad y profesional", "Recordatorios que reducen ausentismo", "Indicaciones previas a la consulta"]
      },
      {
        id: "erp",
        code: "L2 · PRIVACIDAD",
        label: "Arquitectura con Control de Acceso",
        summary: "Separación de datos administrativos y sensibles, roles estrictos y revisión de cumplimiento normativo junto al cliente.",
        artifacts: ["Control granular por perfil", "Trazabilidad de acciones y accesos", "Diseño alineado a políticas locales de privacidad"]
      },
      {
        id: "ops",
        code: "L3 · GESTIÓN",
        label: "Coordinación Interna",
        summary: "Visibilidad de ocupación de boxes, tiempos de espera y demanda por prestación.",
        artifacts: ["Tablero operativo de agenda y demanda", "Reportes de ocupación y cancelaciones", "Comunicación coordinada entre recepción y equipo"]
      },
      {
        id: "ai",
        code: "L4 · IA SUPERVISADA",
        label: "Pre-orientación Administrativa",
        summary: "Respuestas sobre horarios, preparaciones y convenios — nunca diagnóstico médico — con derivación humana inmediata.",
        artifacts: ["Reglas estrictas fuera de criterio clínico", "Escalamiento instantáneo a recepción", "Registro auditable de interacciones"]
      }
    ]
  },
  {
    id: "commerce",
    code: "SEC-05",
    name: "Comercio B2B y Logística",
    tagline: "Catálogos técnicos, pedidos recurrentes, seguimiento de despachos y crecimiento medible.",
    layers: [
      {
        id: "field",
        code: "L1 · COMERCIAL",
        label: "Catálogos y Pedidos B2B",
        summary: "Portales con listas de precios por cliente, pedidos recurrentes y cotizaciones rápidas.",
        artifacts: ["Catálogo técnico con búsqueda instantánea", "Reglas comerciales por cuenta", "Flujo de recompra sin fricción"]
      },
      {
        id: "erp",
        code: "L2 · OPERACIÓN",
        label: "Sincronización de Stock y Despacho",
        summary: "Conexión ordenada entre ventas, bodega y despacho para eliminar quiebres y errores de digitación.",
        artifacts: ["Estados de preparación y entrega claros", "Integración con ERP e inventario", "Notificaciones automáticas por hito"]
      },
      {
        id: "ops",
        code: "L3 · GROWTH",
        label: "Adquisición y Analítica",
        summary: "SEO técnico, campañas pagadas y optimización de conversión conectados con ventas reales.",
        artifacts: ["Medición server-side y embudos claros", "Landing pages por línea de producto", "Mejora continua basada en datos"]
      },
      {
        id: "ai",
        code: "L4 · IA SUPERVISADA",
        label: "Asistencia de Pedidos y Soporte",
        summary: "Consulta de estado de orden, fichas técnicas y derivación a ejecutivos comerciales.",
        artifacts: ["Consulta autenticada de estado de despacho", "Recomendación de referencias técnicas", "Escalamiento a ventas B2B"]
      }
    ]
  }
];

const SECTORS_EN: IndustrySector[] = [
  {
    id: "industrial",
    code: "SEC-01",
    name: "Mining & Industrial Operations",
    tagline: "Field operations with intermittent connectivity, critical assets and mandatory auditability.",
    layers: [
      {
        id: "field",
        code: "L1 · FIELD",
        label: "Offline-First Capture",
        summary: "Inspection forms, safety checklists and work orders that run without signal and sync reliably.",
        artifacts: ["Offline-capable PWA / mobile app", "Timestamped photo evidence", "Crew sign-offs & status tracking"]
      },
      {
        id: "erp",
        code: "L2 · INTEGRATION",
        label: "ERP & Legacy Bridge",
        summary: "Auditable connectors between field operations and existing administrative systems without downtime.",
        artifacts: ["Idempotent APIs and retry queues", "Schema validation before ERP writes", "Conflict audit & recovery"]
      },
      {
        id: "ops",
        code: "L3 · CONTROL",
        label: "Operations Dashboard",
        summary: "Consolidated visibility of open orders, downtime, deviations and compliance across sites.",
        artifacts: ["Role-based supervisor views", "Configurable operational alerts", "Clean audit exports"]
      },
      {
        id: "ai",
        code: "L4 · SUPERVISED AI",
        label: "Technical Manuals & Protocols",
        summary: "Document assistants grounded in approved procedures with cited sources and strict permissions.",
        artifacts: ["Verified RAG over equipment manuals", "Shift-report drafting assistance", "Departmental access governance"]
      }
    ]
  },
  {
    id: "education",
    code: "SEC-02",
    name: "Education & Training Organizations",
    tagline: "Digital enrollment, cohort management, attendance traceability and modern student portals.",
    layers: [
      {
        id: "field",
        code: "L1 · ADMISSIONS",
        label: "Enrollment & Lead Flow",
        summary: "High-speed program catalogs, structured sign-up and automated prospect follow-up.",
        artifacts: ["Filterable program architecture", "Frictionless digital enrollment", "CRM & campaign attribution"]
      },
      {
        id: "erp",
        code: "L2 · OPERATIONS",
        label: "Academic & Corporate Management",
        summary: "Centralized control over cohorts, instructors, attendance and verifiable certification.",
        artifacts: ["Student, instructor & corporate portals", "Attendance & assessment tracking", "Verifiable certificate issuance"]
      },
      {
        id: "ops",
        code: "L3 · PORTAL",
        label: "Student Experience",
        summary: "Responsive mobile and desktop access to materials, schedules and support.",
        artifacts: ["Unified course workspace", "Session and deadline reminders", "Completion visibility"]
      },
      {
        id: "ai",
        code: "L4 · SUPERVISED AI",
        label: "Program Guidance Assistant",
        summary: "Answers curriculum and schedule questions accurately while escalating complex cases to admissions.",
        artifacts: ["Up-to-date program knowledge base", "Initial prospect qualification", "Direct human handoff"]
      }
    ]
  },
  {
    id: "commerce",
    code: "SEC-03",
    name: "B2B Commerce, Logistics & Services",
    tagline: "Technical catalogs, recurring orders, fulfillment tracking and data-backed growth.",
    layers: [
      {
        id: "field",
        code: "L1 · COMMERCE",
        label: "B2B Ordering Portals",
        summary: "Account-specific price lists, fast reordering and technical quote workflows.",
        artifacts: ["Instant-search technical catalog", "Per-account commercial rules", "Streamlined reorder flows"]
      },
      {
        id: "erp",
        code: "L2 · FULFILLMENT",
        label: "Inventory & Dispatch Sync",
        summary: "Clean synchronization between sales, warehouse and logistics without spreadsheet drift.",
        artifacts: ["Clear order stage visibility", "ERP & stock connectors", "Milestone notifications"]
      },
      {
        id: "ops",
        code: "L3 · GROWTH",
        label: "Acquisition & CRO",
        summary: "Technical SEO, paid acquisition and conversion engineering tied to real pipeline.",
        artifacts: ["Clean funnel telemetry", "High-intent landing pages", "Iterative conversion testing"]
      },
      {
        id: "ai",
        code: "L4 · SUPERVISED AI",
        label: "Order & Technical Support",
        summary: "Authenticated status checks, specification lookups and direct sales escalation.",
        artifacts: ["Authenticated order lookup", "Spec sheet assistance", "Sales team routing"]
      }
    ]
  }
];

export default function IndustrialAtlas({ lang = "es" }: { lang?: "es" | "en" }) {
  const sectors = lang === "en" ? SECTORS_EN : SECTORS_ES;
  const [activeSectorId, setActiveSectorId] = useState(sectors[0].id);
  const [activeLayerIdx, setActiveLayerIdx] = useState(0);

  const sector = sectors.find((s) => s.id === activeSectorId) || sectors[0];
  const layer = sector.layers[activeLayerIdx] || sector.layers[0];

  return (
    <div style={{ display: "grid", gap: "1.75rem" }}>
      {/* Sector selector strip */}
      <div
        role="tablist"
        aria-label={lang === "en" ? "Industry sectors" : "Sectores industriales"}
        style={{ display: "flex", flexWrap: "wrap", gap: "0.65rem" }}
      >
        {sectors.map((item) => {
          const active = item.id === sector.id;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => {
                setActiveSectorId(item.id);
                setActiveLayerIdx(0);
              }}
              style={{
                padding: "0.72rem 1.15rem",
                borderRadius: 999,
                border: active ? "1px solid #e8451e" : "1px solid rgba(255,255,255,0.18)",
                background: active ? "rgba(232, 69, 30, 0.22)" : "rgba(255,255,255,0.04)",
                color: active ? "#ffffff" : "rgba(255,255,255,0.78)",
                fontWeight: 600,
                fontSize: "0.88rem",
                cursor: "pointer",
                display: "inline-flex",
                alignItems: "center",
                gap: "0.55rem",
                transition: "all 150ms ease"
              }}
            >
              <span style={{ fontFamily: "var(--font-mono)", fontSize: "0.7rem", color: active ? "#f6bf9a" : "rgba(255,255,255,0.48)" }}>
                {item.code}
              </span>
              {item.name}
            </button>
          );
        })}
      </div>

      {/* Main Atlas Interactive Canvas */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 340px), 1fr))",
          gap: "1.5rem",
          padding: "clamp(1.35rem, 3vw, 2.25rem)",
          borderRadius: 18,
          border: "1px solid rgba(255,255,255,0.14)",
          background: "linear-gradient(155deg, rgba(22, 19, 18, 0.92) 0%, rgba(11, 10, 10, 0.96) 100%)"
        }}
      >
        {/* Left column: Operational layer schematic */}
        <div style={{ display: "flex", flexDirection: "column", gap: "0.85rem" }}>
          <div style={{ marginBottom: "0.4rem" }}>
            <span className="lc-mono-tag">{sector.code} · {lang === "en" ? "ARCHITECTURE LAYERS" : "CAPAS OPERATIVAS"}</span>
            <h3 style={{ fontFamily: "var(--font-display)", fontSize: "clamp(1.45rem, 2.5vw, 2rem)", marginTop: "0.45rem", color: "#fff" }}>
              {sector.name}
            </h3>
            <p style={{ marginTop: "0.45rem", color: "rgba(255,255,255,0.78)", fontSize: "0.95rem", lineHeight: 1.55 }}>
              {sector.tagline}
            </p>
          </div>

          <div style={{ display: "grid", gap: "0.55rem" }}>
            {sector.layers.map((item, idx) => {
              const isCurrent = idx === activeLayerIdx;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveLayerIdx(idx)}
                  style={{
                    textAlign: "left",
                    padding: "0.95rem 1.1rem",
                    borderRadius: 12,
                    border: isCurrent ? "1px solid #e8451e" : "1px solid rgba(255,255,255,0.12)",
                    background: isCurrent ? "rgba(232, 69, 30, 0.14)" : "rgba(255,255,255,0.03)",
                    color: "#fff",
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: "0.75rem",
                    transition: "border-color 150ms ease, background-color 150ms ease"
                  }}
                >
                  <div>
                    <span style={{ display: "block", fontFamily: "var(--font-mono)", fontSize: "0.68rem", color: isCurrent ? "#f6bf9a" : "rgba(255,255,255,0.5)", letterSpacing: "0.1em" }}>
                      {item.code}
                    </span>
                    <strong style={{ fontSize: "0.98rem", fontWeight: 600 }}>{item.label}</strong>
                  </div>
                  <span style={{ color: isCurrent ? "#e8451e" : "rgba(255,255,255,0.35)", fontFamily: "var(--font-mono)" }}>
                    {isCurrent ? "●" : "→"}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right column: Active layer blueprint inspector */}
        <div
          style={{
            borderRadius: 14,
            border: "1px solid rgba(246, 191, 154, 0.24)",
            background: "rgba(9, 8, 8, 0.72)",
            padding: "clamp(1.25rem, 2.6vw, 1.85rem)",
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            gap: "1.25rem"
          }}
        >
          <div>
            <span className="lc-chip-pill">{layer.code}</span>
            <h4 style={{ fontFamily: "var(--font-display)", fontSize: "1.45rem", marginTop: "0.9rem", color: "#fff" }}>
              {layer.label}
            </h4>
            <p style={{ marginTop: "0.7rem", color: "rgba(255,255,255,0.86)", lineHeight: 1.6, fontSize: "0.98rem" }}>
              {layer.summary}
            </p>

            <div style={{ marginTop: "1.35rem", paddingTop: "1.1rem", borderTop: "1px solid rgba(255,255,255,0.12)" }}>
              <span className="lc-mono-tag" style={{ fontSize: "0.68rem" }}>
                {lang === "en" ? "TYPICAL SYSTEM DELIVERABLES" : "COMPONENTES CONCRETOS DE ESTA CAPA"}
              </span>
              <ul style={{ listStyle: "none", padding: 0, margin: "0.85rem 0 0", display: "grid", gap: "0.65rem" }}>
                {layer.artifacts.map((art) => (
                  <li key={art} style={{ display: "flex", gap: "0.6rem", color: "#f8f6f2", fontSize: "0.94rem" }}>
                    <span style={{ color: "#e8451e", fontFamily: "var(--font-mono)", fontWeight: 700 }}>+</span>
                    <span>{art}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div style={{ display: "flex", flexWrap: "wrap", gap: "0.75rem", paddingTop: "1rem", borderTop: "1px solid rgba(255,255,255,0.1)" }}>
            {sector.href && (
              <a href={sector.href} className="lc-btn-vermilion">
                {lang === "en" ? "Explore sector architecture →" : `Ver vertical ${sector.name} →`}
              </a>
            )}
            <a href={lang === "en" ? "/en/contact/" : "/contact/"} className="lc-btn-ghost">
              {lang === "en" ? "Evaluate my operation" : "Evaluar mi operación"}
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
