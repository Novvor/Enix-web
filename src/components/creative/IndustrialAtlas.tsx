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
    name: "Mining & Industry",
    tagline: "Field operations with intermittent connectivity, critical assets and mandatory traceability.",
    href: "/industries/industrial/",
    layers: [
      { id: "field", code: "L1 · FIELD", label: "Offline-First Capture", summary: "Inspection forms, safety checklists and maintenance orders that work without signal and sync on reconnect.", artifacts: ["Offline mobile app / PWA with sync queues", "Timestamped photo evidence", "Signatures and status per crew"] },
      { id: "erp", code: "L2 · INTEGRATION", label: "ERP & Legacy Bridge", summary: "Auditable connectors between the field and existing back-office systems without disrupting daily operations.", artifacts: ["Idempotent APIs and retry queues", "Schema validation before writing to ERP", "Conflict log and recovery"] },
      { id: "ops", code: "L3 · CONTROL", label: "Supervision Dashboard", summary: "Consolidated visibility of open orders, downtime, deviations and compliance per site or plant.", artifacts: ["Role-based views (operator, supervisor, management)", "Configurable operational alerts", "Clean audit exports"] },
      { id: "ai", code: "L4 · SUPERVISED AI", label: "Technical Queries & Protocols", summary: "Document assistants over equipment manuals and internal procedures with cited sources and no unauthorized autonomy.", artifacts: ["RAG search over approved manuals", "Shift report drafting assistance", "Permission control per area"] }
    ]
  },
  {
    id: "contractors",
    code: "SEC-02",
    name: "Contractors & Field Services",
    tagline: "Multi-crew coordination, progress billing, accreditations and project progress control.",
    layers: [
      { id: "field", code: "L1 · FIELD", label: "Digital Daily Reports", summary: "Replace loose spreadsheets and chat messages with structured reports covering hours, materials and evidence.", artifacts: ["Attendance and progress per work front", "Consumables and assigned equipment control", "Daily close validated by supervisors"] },
      { id: "erp", code: "L2 · INTEGRATION", label: "Progress Billing & Invoicing", summary: "Automatically consolidate field execution to prepare progress billing without weeks of manual reconciliation.", artifacts: ["Physical vs contracted progress", "Centralized supporting documents", "Accounting / invoicing integration"] },
      { id: "ops", code: "L3 · CONTROL", label: "Client & Owner Portal", summary: "Controlled access so each client can check progress, current documentation and approvals.", artifacts: ["Real-time milestone tracking", "Accreditation expiry alerts", "Complete observation history"] },
      { id: "ai", code: "L4 · SUPERVISED AI", label: "Request Classification", summary: "Assistance processing technical specs, tender requirements and frequent client questions.", artifacts: ["Structured requirement extraction", "Missing document detection", "Mandatory human review"] }
    ]
  },
  {
    id: "education",
    code: "SEC-03",
    name: "Education & Training",
    tagline: "Commercial admissions, course management, verifiable attendance and modern portals for students and companies.",
    href: "/industries/education/",
    layers: [
      { id: "field", code: "L1 · ACQUISITION", label: "Digital Admissions & Enrollment", summary: "Fast websites, clear sign-up flows and automated applicant follow-up without losing leads.", artifacts: ["Program catalog with clear filters", "Simple step-by-step enrollment and payments", "Direct connection with CRM and campaigns"] },
      { id: "erp", code: "L2 · MANAGEMENT", label: "Academic Operations", summary: "Centralized control of courses, instructors, schedules, attendance and orderly certificate issuance.", artifacts: ["Student, instructor and client company panel", "Attendance and assessment traceability", "Verifiable certificate generation"] },
      { id: "ops", code: "L3 · PORTAL", label: "Student Experience", summary: "Clean mobile and desktop portals for materials, calendar, announcements and frictionless support.", artifacts: ["Unified access to classes and resources", "Session and deadline notifications", "Retention and completion metrics"] },
      { id: "ai", code: "L4 · SUPERVISED AI", label: "Program Guidance", summary: "Assistants answering curriculum, requirement and date questions, escalating complex cases to human admissions.", artifacts: ["Up-to-date knowledge base per program", "Initial prospect qualification", "Direct handoff to the sales team"] }
    ]
  },
  {
    id: "healthcare",
    code: "SEC-04",
    name: "Healthcare & Clinics",
    tagline: "Smart scheduling, patient communication and administrative portals designed with privacy in mind.",
    layers: [
      { id: "field", code: "L1 · PATIENTS", label: "Clear Booking & Confirmation", summary: "Online scheduling without repetitive calls, automatic reminders and orderly rescheduling.", artifacts: ["Availability by specialty and professional", "Reminders that reduce no-shows", "Pre-appointment instructions"] },
      { id: "erp", code: "L2 · PRIVACY", label: "Access-Controlled Architecture", summary: "Separation of administrative and sensitive data, strict roles and regulatory review together with the client.", artifacts: ["Granular per-profile control", "Action and access traceability", "Design aligned with applicable privacy policies"] },
      { id: "ops", code: "L3 · MANAGEMENT", label: "Internal Coordination", summary: "Visibility of room occupancy, waiting times and demand per service.", artifacts: ["Schedule and demand dashboard", "Occupancy and cancellation reports", "Coordinated reception and staff communication"] },
      { id: "ai", code: "L4 · SUPERVISED AI", label: "Administrative Pre-Guidance", summary: "Answers about schedules, preparations and coverage — never medical diagnosis — with immediate human handoff.", artifacts: ["Strict rules outside clinical judgment", "Instant escalation to reception", "Auditable interaction log"] }
    ]
  },
  {
    id: "commerce",
    code: "SEC-05",
    name: "B2B Commerce & Logistics",
    tagline: "Technical catalogs, recurring orders, dispatch tracking and measurable growth.",
    layers: [
      { id: "field", code: "L1 · COMMERCIAL", label: "B2B Catalogs & Orders", summary: "Portals with per-client price lists, recurring orders and fast quotes.", artifacts: ["Technical catalog with instant search", "Per-account commercial rules", "Frictionless reorder flow"] },
      { id: "erp", code: "L2 · OPERATIONS", label: "Stock & Dispatch Sync", summary: "Orderly connection between sales, warehouse and dispatch to eliminate stockouts and typing errors.", artifacts: ["Clear preparation and delivery states", "ERP and inventory integration", "Automatic milestone notifications"] },
      { id: "ops", code: "L3 · GROWTH", label: "Acquisition & Analytics", summary: "Technical SEO, paid campaigns and conversion optimization connected to real sales.", artifacts: ["Server-side tracking and clear funnels", "Landing pages per product line", "Data-driven continuous improvement"] },
      { id: "ai", code: "L4 · SUPERVISED AI", label: "Order & Support Assistance", summary: "Order status lookup, technical sheets and handoff to account executives.", artifacts: ["Authenticated dispatch status lookup", "Technical reference recommendations", "Escalation to B2B sales"] }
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
                {lang === "en" ? `Explore ${sector.name} →` : `Ver vertical ${sector.name} →`}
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
