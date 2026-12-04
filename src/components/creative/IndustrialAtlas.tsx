import { useEffect, useState } from "react";
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  Compass,
  PlayCircle,
  Sparkles,
  WifiOff,
  FileSpreadsheet,
  BarChart3,
  ClipboardCheck,
  Receipt,
  Building2,
  UserPlus,
  GraduationCap,
  Award,
  CalendarCheck,
  ShieldCheck,
  Activity,
  ShoppingBag,
  Truck,
  TrendingUp,
  Briefcase,
  FolderKanban,
  MessageSquare
} from "lucide-react";
import { EnixGlyph, type EnixGlyphName } from "@/components/icons/EnixIcons";

type PainIconKey =
  | "offline"
  | "spreadsheet"
  | "chart"
  | "checklist"
  | "receipt"
  | "portal"
  | "admission"
  | "academic"
  | "certificate"
  | "calendar"
  | "shield"
  | "activity"
  | "catalog"
  | "truck"
  | "growth"
  | "briefcase"
  | "kanban"
  | "chat";

function PainIcon({ icon }: { icon: PainIconKey }) {
  const props = { size: 18, strokeWidth: 1.75, "aria-hidden": true as const };
  switch (icon) {
    case "offline":
      return <WifiOff {...props} />;
    case "spreadsheet":
      return <FileSpreadsheet {...props} />;
    case "chart":
      return <BarChart3 {...props} />;
    case "checklist":
      return <ClipboardCheck {...props} />;
    case "receipt":
      return <Receipt {...props} />;
    case "portal":
      return <Building2 {...props} />;
    case "admission":
      return <UserPlus {...props} />;
    case "academic":
      return <GraduationCap {...props} />;
    case "certificate":
      return <Award {...props} />;
    case "calendar":
      return <CalendarCheck {...props} />;
    case "shield":
      return <ShieldCheck {...props} />;
    case "activity":
      return <Activity {...props} />;
    case "catalog":
      return <ShoppingBag {...props} />;
    case "truck":
      return <Truck {...props} />;
    case "growth":
      return <TrendingUp {...props} />;
    case "briefcase":
      return <Briefcase {...props} />;
    case "kanban":
      return <FolderKanban {...props} />;
    case "chat":
      return <MessageSquare {...props} />;
  }
}

interface IndustryPain {
  id: string;
  icon: PainIconKey;
  painLabel: string;
  solutionTitle: string;
  solutionSummary: string;
  outcomes: string[];
  recommendedStart: string;
  demoHref: string;
  demoLabel: string;
}

interface IndustryProfile {
  id: string;
  glyph: EnixGlyphName;
  name: string;
  shortDesc: string;
  verticalHref?: string;
  pains: IndustryPain[];
}

const SECTORS_ES: IndustryProfile[] = [
  {
    id: "industrial",
    glyph: "mining",
    name: "Minería e Industria",
    shortDesc: "Operaciones en terreno, mantenimiento de activos y conexión segura con tu ERP actual.",
    verticalHref: "/industries/industrial/",
    pains: [
      {
        id: "offline-field",
        icon: "offline",
        painLabel: "Partes en papel y fotos por WhatsApp sin señal",
        solutionTitle: "App de terreno offline-first con sincronización auditable",
        solutionSummary:
          "Tus equipos completan inspecciones, checklists de seguridad y órdenes de mantenimiento sin internet. Al recuperar señal, todo se sincroniza sin duplicados ni pérdida de evidencia.",
        outcomes: [
          "Formularios móviles con fotos, firma digital y marca de tiempo",
          "Cola de sincronización segura cuando vuelve la conectividad",
          "Cierre de turno validado por supervisor sin transcribir planillas"
        ],
        recommendedStart: "Sprint Discovery (2 semanas) + prototipo validado en terreno",
        demoHref: "/lab/#demos",
        demoLabel: "Probar demo de órdenes"
      },
      {
        id: "erp-bridge",
        icon: "spreadsheet",
        painLabel: "Sistemas antiguos que no conversan con la operación",
        solutionTitle: "Integración limpia con tu ERP sin detener faenas",
        solutionSummary:
          "Construimos una capa de integración ordenada entre terreno y tu ERP o sistema contable actual, validando datos antes de escribir y manteniendo trazabilidad completa.",
        outcomes: [
          "Conectores seguros sin obligarte a reemplazar tu ERP de golpe",
          "Validación automática de códigos, centros de costo y estados",
          "Historial de movimientos y recuperación ante fallos de red"
        ],
        recommendedStart: "Auditoría de integración + conector piloto por módulo",
        demoHref: "/industries/industrial/",
        demoLabel: "Ver vertical Minería e Industria"
      },
      {
        id: "ops-visibility",
        icon: "chart",
        painLabel: "Falta de visibilidad diaria de órdenes y cumplimiento",
        solutionTitle: "Tablero operativo por faena, cuadrilla y rol",
        solutionSummary:
          "Consolida órdenes abiertas, tiempos de detención, desviaciones y cumplimiento por contrato en una vista clara para supervisores y gerencia.",
        outcomes: [
          "Vistas diferenciadas para operador, jefe de faena y gerencia",
          "Alertas tempranas de atrasos, mantenciones y vencimientos",
          "Exportación ordenada para auditoría y cliente mandante"
        ],
        recommendedStart: "Primera versión funcional en 4 a 6 semanas",
        demoHref: "/industries/industrial/",
        demoLabel: "Ver vertical Minería e Industria"
      }
    ]
  },
  {
    id: "contractors",
    glyph: "contractors",
    name: "Contratistas y Terreno",
    shortDesc: "Control multi-cuadrilla, estados de pago rápidos y portal claro para empresas mandantes.",
    pains: [
      {
        id: "daily-reports",
        icon: "checklist",
        painLabel: "Partes diarios dispersos entre cuadrillas y supervisores",
        solutionTitle: "Registro diario estructurado de horas, avance y materiales",
        solutionSummary:
          "Reemplaza Excel y mensajes dispersos por un parte digital rápido desde el teléfono, asociado a proyecto, frente de trabajo y respaldo fotográfico.",
        outcomes: [
          "Control real de horas hombre, equipos y consumibles por obra",
          "Aprobación diaria por jefatura antes del cierre semanal",
          "Cero pérdida de respaldos para cobrar trabajos adicionales"
        ],
        recommendedStart: "Sprint Discovery (2 semanas) + piloto con una cuadrilla",
        demoHref: "/lab/#demos",
        demoLabel: "Probar demo de órdenes"
      },
      {
        id: "progress-billing",
        icon: "receipt",
        painLabel: "Semanas cuadrando estados de pago a fin de mes",
        solutionTitle: "Consolidación automática de avance físico y facturación",
        solutionSummary:
          "Cruza lo ejecutado en terreno con las partidas contratadas para emitir estados de pago respaldados en horas en lugar de semanas.",
        outcomes: [
          "Comparación clara entre avance contratado y ejecutado",
          "Carpeta de respaldos lista para revisión del mandante",
          "Conexión directa con tu flujo de facturación y contabilidad"
        ],
        recommendedStart: "Implementación gradual sobre tu contrato principal",
        demoHref: "/factory/#sistemas",
        demoLabel: "Ver sistemas empresariales"
      },
      {
        id: "client-portal",
        icon: "portal",
        painLabel: "Clientes mandantes pidiendo estatus y acreditaciones por correo",
        solutionTitle: "Portal de seguimiento y control de acreditaciones",
        solutionSummary:
          "Entrega a cada cliente acceso controlado para consultar avances, documentos vigentes, acreditaciones de personal y aprobaciones en un solo lugar.",
        outcomes: [
          "Alertas automáticas antes del vencimiento de documentos",
          "Historial transparente de observaciones y entregas aprobadas",
          "Menos correos operativos y mejor percepción profesional"
        ],
        recommendedStart: "Primera versión de portal en 4 a 6 semanas",
        demoHref: "/factory/#plataformas",
        demoLabel: "Ver portales y plataformas"
      }
    ]
  },
  {
    id: "education",
    glyph: "education",
    name: "Educación y OTEC",
    shortDesc: "Más matrículas, gestión académica ordenada y portales modernos para alumnos y empresas.",
    verticalHref: "/industries/education/",
    pains: [
      {
        id: "admissions",
        icon: "admission",
        painLabel: "Se pierden postulantes entre campañas, web y admisión",
        solutionTitle: "Catálogo claro de programas e inscripción conectada a CRM",
        solutionSummary:
          "Un sitio rápido con filtros simples por modalidad y fecha, formularios de baja fricción y seguimiento ordenado de cada interesado desde el primer clic.",
        outcomes: [
          "Catálogo fácil de explorar en móvil y optimizado para Google",
          "Derivación automática de cada consulta al equipo de admisión",
          "Medición clara de qué campañas generan matrículas reales"
        ],
        recommendedStart: "Growth Sprint (2 semanas) o renovación de portal de admisión",
        demoHref: "/industries/education/",
        demoLabel: "Ver vertical Educación"
      },
      {
        id: "academic-ops",
        icon: "academic",
        painLabel: "Gestión manual de cursos, relatores, asistencia y empresas",
        solutionTitle: "Plataforma centralizada de operación académica y OTEC",
        solutionSummary:
          "Coordina cohortes, horarios, relatores, asistencia verificable y reportes para áreas de RR.HH. de empresas cliente sin planillas paralelas.",
        outcomes: [
          "Panel unificado para administración, relatores y empresas cliente",
          "Control de asistencia, evaluaciones y avance por cohorte",
          "Portal limpio para que cada alumno encuentre clases y recursos"
        ],
        recommendedStart: "Discovery Sprint (2 semanas) + módulos priorizados",
        demoHref: "/industries/education/",
        demoLabel: "Ver vertical Educación"
      },
      {
        id: "certificates",
        icon: "certificate",
        painLabel: "Emisión lenta de diplomas y dudas repetitivas de programas",
        solutionTitle: "Certificados verificables y orientación asistida por IA",
        solutionSummary:
          "Automatiza la generación de certificados trazables y apoya a postulantes con un asistente sobre mallas y fechas que deriva casos complejos a tu equipo.",
        outcomes: [
          "Diplomas con validación en línea y registro auditable",
          "Respuestas rápidas sobre requisitos y horarios sin saturar admisión",
          "Derivación directa a ejecutivos humanos cuando hay intención de matrícula"
        ],
        recommendedStart: "Agentic AI Sprint (2 semanas) o módulo de certificación",
        demoHref: "/factory/agentic-systems/",
        demoLabel: "Ver Agentic Systems"
      }
    ]
  },
  {
    id: "healthcare",
    glyph: "healthcare",
    name: "Salud y Clínicas",
    shortDesc: "Agendamiento sin fricción, menos ausentismo y operación ordenada con foco en privacidad.",
    pains: [
      {
        id: "booking-no-shows",
        icon: "calendar",
        painLabel: "Agenda saturada por llamadas y alta tasa de ausentismo",
        solutionTitle: "Reserva en línea clara con confirmaciones automáticas",
        solutionSummary:
          "Permite que tus pacientes agenden por especialidad o profesional en segundos, reciban recordatorios oportunos y puedan reprogramar sin colapsar recepción.",
        outcomes: [
          "Disponibilidad real por profesional, sede y prestación",
          "Recordatorios e indicaciones previas antes de la cita",
          "Reprogramación ordenada que libera horas canceladas"
        ],
        recommendedStart: "Prototipo de reserva y flujo de confirmación en 3 a 4 semanas",
        demoHref: "/lab/#demos",
        demoLabel: "Probar demo de reservas"
      },
      {
        id: "privacy-roles",
        icon: "shield",
        painLabel: "Necesidad de ordenar accesos y resguardar datos sensibles",
        solutionTitle: "Arquitectura con separación de roles y trazabilidad",
        solutionSummary:
          "Separamos flujos administrativos de información sensible, aplicando control de permisos por perfil y revisión de cumplimiento junto a tu equipo legal/clínico.",
        outcomes: [
          "Permisos estrictos por rol (recepción, administración, dirección)",
          "Registro auditable de accesos y cambios administrativos",
          "Diseño alineado a las políticas de privacidad aplicables"
        ],
        recommendedStart: "Discovery técnico y revisión de flujos de datos (2 semanas)",
        demoHref: "/factory/#plataformas",
        demoLabel: "Ver ingeniería y seguridad"
      },
      {
        id: "admin-triage",
        icon: "activity",
        painLabel: "Recepción saturada respondiendo horarios, convenios y preparaciones",
        solutionTitle: "Pre-orientación administrativa con derivación humana inmediata",
        solutionSummary:
          "Asistencia digital para consultas administrativas frecuentes —sin emitir nunca criterio clínico— con traspaso inmediato a recepción cuando se requiere atención personal.",
        outcomes: [
          "Reglas estrictas limitadas a información administrativa aprobada",
          "Escalamiento directo al equipo humano en un clic",
          "Visibilidad de demanda por prestación y ocupación de agenda"
        ],
        recommendedStart: "Agentic AI Sprint supervisado (2 semanas)",
        demoHref: "/factory/agentic-systems/",
        demoLabel: "Ver Agentic Systems"
      }
    ]
  },
  {
    id: "commerce",
    glyph: "commerce",
    name: "Comercio B2B y Logística",
    shortDesc: "Portales de pedidos B2B, sincronización de stock y captación comercial medible.",
    pains: [
      {
        id: "b2b-orders",
        icon: "catalog",
        painLabel: "Pedidos recurrentes tomados manualmente por correo o teléfono",
        solutionTitle: "Portal B2B con precios por cliente y recompra rápida",
        solutionSummary:
          "Tus clientes consultan stock, precios acordados y fichas técnicas, repiten pedidos frecuentes en minutos y reciben confirmación inmediata.",
        outcomes: [
          "Listas de precios y condiciones comerciales por cuenta",
          "Búsqueda rápida por SKU, referencia técnica o historial",
          "Menos errores de digitación y más velocidad para tu equipo comercial"
        ],
        recommendedStart: "Discovery Sprint (2 semanas) + portal piloto para clientes clave",
        demoHref: "/lab/#demos",
        demoLabel: "Probar demo de pedidos"
      },
      {
        id: "warehouse-dispatch",
        icon: "truck",
        painLabel: "Descoordinación entre ventas, bodega y despacho",
        solutionTitle: "Flujo conectado de inventario, preparación y entregas",
        solutionSummary:
          "Unifica los estados desde que entra una orden hasta la confirmación de entrega, integrando tu inventario actual y notificando hitos al cliente.",
        outcomes: [
          "Visibilidad en tiempo real de pedidos pendientes, en ruta y entregados",
          "Sincronización ordenada con ERP e inventario vigente",
          "Alertas de quiebres de stock y retrasos de despacho"
        ],
        recommendedStart: "Integración por fases en 4 a 6 semanas",
        demoHref: "/lab/#demos",
        demoLabel: "Probar demo multi-área"
      },
      {
        id: "b2b-growth",
        icon: "growth",
        painLabel: "Sitio lento o campañas que no reflejan oportunidades reales",
        solutionTitle: "SEO técnico, landing pages B2B y medición conectada a CRM",
        solutionSummary:
          "Mejoramos la arquitectura web para captar búsquedas comerciales de alta intención y conectamos cada solicitud con tu CRM para medir retorno real.",
        outcomes: [
          "Páginas específicas por línea de producto o industria",
          "Campañas transparentes en Google Ads y Meta Ads desde tu cuenta",
          "Atribución limpia de consultas calificadas en tu CRM"
        ],
        recommendedStart: "Diagnóstico de Growth o Growth Sprint (2 semanas)",
        demoHref: "/growth/#diagnostico",
        demoLabel: "Solicitar diagnóstico Growth"
      }
    ]
  },
  {
    id: "services",
    glyph: "services",
    name: "Servicios Profesionales",
    shortDesc: "Presencia comercial sólida, seguimiento de clientes y automatización de procesos internos.",
    pains: [
      {
        id: "web-authority",
        icon: "briefcase",
        painLabel: "La web actual no refleja el nivel real de la empresa ni genera reuniones",
        solutionTitle: "Sitio comercial editorial enfocado en confianza y conversión",
        solutionSummary:
          "Traducimos servicios complejos en una propuesta clara, rápida y creíble, con recorridos directos para solicitar propuestas o agendar evaluaciones.",
        outcomes: [
          "Diseño a medida que diferencia tu firma de plantillas genéricas",
          "Arquitectura preparada para posicionar en Google por servicio",
          "Formularios inteligentes y calificación asistida de leads"
        ],
        recommendedStart: "Sprint creativo y arquitectura comercial (2 a 4 semanas)",
        demoHref: "/factory/#desarrollo-web",
        demoLabel: "Ver diseño y desarrollo web"
      },
      {
        id: "client-ops",
        icon: "kanban",
        painLabel: "Cotizaciones, entregables y seguimiento atrapados en correos",
        solutionTitle: "Portal de clientes y automatización de flujos internos",
        solutionSummary:
          "Ordena aprobaciones, documentos, hitos de proyecto y notificaciones entre tu equipo y tus clientes con un sistema liviano adaptado a tu método.",
        outcomes: [
          "Espacio compartido por cliente con historial de entregables",
          "Recordatorios automáticos y menos trabajo administrativo manual",
          "Integración con CRM, correo y herramientas que ya utilizas"
        ],
        recommendedStart: "Discovery Sprint (2 semanas) + implementación modular",
        demoHref: "/lab/#demos",
        demoLabel: "Probar demo de automatización"
      },
      {
        id: "lead-triage",
        icon: "chat",
        painLabel: "Mucho tiempo respondiendo consultas iniciales poco calificadas",
        solutionTitle: "Asistente comercial guiado que ordena cada requerimiento",
        solutionSummary:
          "Califica necesidades, reúne contexto clave del prospecto y entrega a tu equipo un resumen estructurado listo para cotizar.",
        outcomes: [
          "Atención inmediata 24/7 sin perder el tono profesional de tu marca",
          "Fichas de oportunidad completas antes de la primera reunión",
          "Control total de respuestas, costos y traspaso humano"
        ],
        recommendedStart: "Agentic AI Sprint (2 semanas)",
        demoHref: "/factory/agentic-systems/",
        demoLabel: "Ver Agentic Systems"
      }
    ]
  }
];

const SECTORS_EN: IndustryProfile[] = [
  {
    id: "industrial",
    glyph: "mining",
    name: "Mining & Industry",
    shortDesc: "Field operations, asset maintenance and reliable integration with your existing ERP.",
    verticalHref: "/industries/industrial/",
    pains: [
      {
        id: "offline-field",
        icon: "offline",
        painLabel: "Paper reports and chat photos with unreliable field signal",
        solutionTitle: "Offline-first field app with auditable sync",
        solutionSummary:
          "Crews complete inspections, safety checklists and maintenance orders with zero connectivity. Everything syncs cleanly once signal returns.",
        outcomes: [
          "Mobile forms with photos, digital signatures and timestamps",
          "Duplicate-free sync queues on reconnection",
          "Supervisor shift sign-off without manual spreadsheet re-entry"
        ],
        recommendedStart: "Discovery Sprint (2 weeks) + field-tested prototype",
        demoHref: "/lab/#demos",
        demoLabel: "Try order workflow demo"
      },
      {
        id: "erp-bridge",
        icon: "spreadsheet",
        painLabel: "Legacy systems disconnected from daily operations",
        solutionTitle: "Clean ERP bridge without disrupting live operations",
        solutionSummary:
          "We build an auditable integration layer between field teams and your existing ERP or accounting software with strict data validation.",
        outcomes: [
          "Safe connectors without forcing a risky full ERP replacement",
          "Automatic schema and cost-center validation before writing",
          "Full activity log and network failure recovery"
        ],
        recommendedStart: "Integration audit + phased module rollout",
        demoHref: "/industries/industrial/",
        demoLabel: "Explore Mining & Industry"
      },
      {
        id: "ops-visibility",
        icon: "chart",
        painLabel: "No daily visibility across work orders and site compliance",
        solutionTitle: "Role-based operational dashboard per site and crew",
        solutionSummary:
          "Consolidate open orders, downtime, deviations and contract compliance into one clear view for supervisors and leadership.",
        outcomes: [
          "Tailored views for operators, supervisors and executives",
          "Early alerts for overdue maintenance and compliance expiries",
          "Audit-ready exports for clients and management"
        ],
        recommendedStart: "First working version in 4 to 6 weeks",
        demoHref: "/industries/industrial/",
        demoLabel: "Explore Mining & Industry"
      }
    ]
  },
  {
    id: "contractors",
    glyph: "contractors",
    name: "Contractors & Field Services",
    shortDesc: "Multi-crew coordination, faster progress billing and clear client portals.",
    pains: [
      {
        id: "daily-reports",
        icon: "checklist",
        painLabel: "Scattered daily logs across crews and messaging apps",
        solutionTitle: "Structured digital daily logs for hours and materials",
        solutionSummary:
          "Replace spreadsheets and chat threads with fast mobile daily reports linked to project codes, work fronts and photo evidence.",
        outcomes: [
          "Accurate tracking of labor hours, equipment and consumables",
          "Daily supervisor approval before weekly close",
          "Verifiable backup for scope changes and extras"
        ],
        recommendedStart: "Discovery Sprint (2 weeks) + single-crew pilot",
        demoHref: "/lab/#demos",
        demoLabel: "Try order workflow demo"
      },
      {
        id: "progress-billing",
        icon: "receipt",
        painLabel: "Weeks spent reconciling monthly progress billing",
        solutionTitle: "Automated physical progress and billing consolidation",
        solutionSummary:
          "Match field execution directly against contracted line items so progress billing is ready in hours instead of weeks.",
        outcomes: [
          "Clear contracted vs. executed progress tracking",
          "Centralized evidence pack for client approval",
          "Direct handoff to invoicing and accounting"
        ],
        recommendedStart: "Phased rollout on your primary contract",
        demoHref: "/en/factory/",
        demoLabel: "Explore enterprise systems"
      },
      {
        id: "client-portal",
        icon: "portal",
        painLabel: "Clients chasing status updates and crew accreditations by email",
        solutionTitle: "Client progress and accreditation portal",
        solutionSummary:
          "Give each client controlled access to milestones, valid documentation, crew accreditations and approvals in one place.",
        outcomes: [
          "Automatic alerts ahead of document expirations",
          "Clear history of approvals and observations",
          "Less back-and-forth email and stronger client trust"
        ],
        recommendedStart: "First portal release in 4 to 6 weeks",
        demoHref: "/en/factory/",
        demoLabel: "Explore portals & platforms"
      }
    ]
  },
  {
    id: "education",
    glyph: "education",
    name: "Education & Training",
    shortDesc: "Stronger enrollment funnels, orderly academic ops and modern student portals.",
    verticalHref: "/industries/education/",
    pains: [
      {
        id: "admissions",
        icon: "admission",
        painLabel: "Applicants dropping off between ads, website and admissions",
        solutionTitle: "Clear program catalog wired directly into your CRM",
        solutionSummary:
          "A fast website with effortless program filtering, frictionless sign-up steps and structured follow-up from first inquiry to enrollment.",
        outcomes: [
          "Mobile-first program catalog built for search visibility",
          "Instant lead routing to your admissions team",
          "Clear attribution from campaign spend to real enrollments"
        ],
        recommendedStart: "Growth Sprint (2 weeks) or admissions portal upgrade",
        demoHref: "/industries/education/",
        demoLabel: "Explore Education vertical"
      },
      {
        id: "academic-ops",
        icon: "academic",
        painLabel: "Manual tracking of cohorts, instructors and attendance",
        solutionTitle: "Unified academic operations and corporate client portal",
        solutionSummary:
          "Manage cohorts, schedules, instructors, verifiable attendance and HR training reports without parallel spreadsheets.",
        outcomes: [
          "One workspace for admins, instructors and corporate clients",
          "Attendance, grading and completion traceability",
          "Clean student portal for sessions, materials and notices"
        ],
        recommendedStart: "Discovery Sprint (2 weeks) + prioritized modules",
        demoHref: "/industries/education/",
        demoLabel: "Explore Education vertical"
      },
      {
        id: "certificates",
        icon: "certificate",
        painLabel: "Slow certificate issuance and repetitive program inquiries",
        solutionTitle: "Verifiable certificates and supervised program guidance",
        solutionSummary:
          "Automate traceable diplomas and answer recurring curriculum or date questions with an AI assistant that hands off qualified prospects to admissions.",
        outcomes: [
          "Online verifiable certificates with audit history",
          "Instant curriculum answers without overloading staff",
          "Seamless human handoff when prospects are ready to enroll"
        ],
        recommendedStart: "Agentic AI Sprint (2 weeks) or certification module",
        demoHref: "/en/factory/agentic-systems/",
        demoLabel: "Explore Agentic Systems"
      }
    ]
  },
  {
    id: "healthcare",
    glyph: "healthcare",
    name: "Healthcare & Clinics",
    shortDesc: "Frictionless scheduling, fewer no-shows and privacy-conscious administrative workflows.",
    pains: [
      {
        id: "booking-no-shows",
        icon: "calendar",
        painLabel: "Phone-heavy booking desk and high appointment no-shows",
        solutionTitle: "Clear online scheduling with automated reminders",
        solutionSummary:
          "Let patients book by specialty or practitioner in seconds, receive timely reminders and reschedule smoothly without clogging reception.",
        outcomes: [
          "Real availability by practitioner, location and service",
          "Pre-visit instructions and automated confirmation reminders",
          "Orderly rescheduling that frees canceled slots"
        ],
        recommendedStart: "Booking prototype and reminder flow in 3 to 4 weeks",
        demoHref: "/lab/#demos",
        demoLabel: "Try scheduling demo"
      },
      {
        id: "privacy-roles",
        icon: "shield",
        painLabel: "Need stricter access controls and data separation",
        solutionTitle: "Role-separated architecture with full auditability",
        solutionSummary:
          "We separate administrative workflows from sensitive records with strict per-role permissions and privacy review alongside your team.",
        outcomes: [
          "Granular access control by staff role",
          "Auditable administrative action logs",
          "Design aligned with applicable privacy regulations"
        ],
        recommendedStart: "Technical Discovery & data-flow review (2 weeks)",
        demoHref: "/en/factory/",
        demoLabel: "Explore software & security"
      },
      {
        id: "admin-triage",
        icon: "activity",
        painLabel: "Reception overloaded with hours, prep and insurance questions",
        solutionTitle: "Administrative pre-guidance with instant human handoff",
        solutionSummary:
          "Digital support for approved administrative information — strictly outside clinical advice — with immediate escalation to reception.",
        outcomes: [
          "Strict guardrails limited to administrative topics",
          "One-click escalation to live staff",
          "Demand visibility by specialty and room occupancy"
        ],
        recommendedStart: "Supervised Agentic AI Sprint (2 weeks)",
        demoHref: "/en/factory/agentic-systems/",
        demoLabel: "Explore Agentic Systems"
      }
    ]
  },
  {
    id: "commerce",
    glyph: "commerce",
    name: "B2B Commerce & Logistics",
    shortDesc: "B2B ordering portals, inventory sync and measurable digital acquisition.",
    pains: [
      {
        id: "b2b-orders",
        icon: "catalog",
        painLabel: "Repeat B2B orders handled manually over email or phone",
        solutionTitle: "B2B ordering portal with account pricing and quick reorder",
        solutionSummary:
          "Clients check stock, negotiated pricing and technical specs, place repeat orders in minutes and receive instant confirmation.",
        outcomes: [
          "Per-account price lists and commercial rules",
          "Fast search by SKU, technical spec or past orders",
          "Fewer typing errors and faster order turnaround"
        ],
        recommendedStart: "Discovery Sprint (2 weeks) + pilot for key accounts",
        demoHref: "/lab/#demos",
        demoLabel: "Try order management demo"
      },
      {
        id: "warehouse-dispatch",
        icon: "truck",
        painLabel: "Disconnect between sales, warehouse and dispatch",
        solutionTitle: "Connected inventory, fulfillment and delivery tracking",
        solutionSummary:
          "Unify order statuses from intake to delivery confirmation, integrating with your inventory system and notifying milestones automatically.",
        outcomes: [
          "Live visibility of pending, in-transit and delivered orders",
          "Clean sync with your current ERP and warehouse stock",
          "Early alerts for stockouts and delivery delays"
        ],
        recommendedStart: "Phased integration in 4 to 6 weeks",
        demoHref: "/lab/#demos",
        demoLabel: "Try multi-team demo"
      },
      {
        id: "b2b-growth",
        icon: "growth",
        painLabel: "Slow website or ad spend not tied to qualified sales",
        solutionTitle: "Technical SEO, B2B landing pages and CRM attribution",
        solutionSummary:
          "Upgrade site architecture to capture high-intent commercial searches and connect every lead cleanly into your CRM.",
        outcomes: [
          "Dedicated landing pages per product line or vertical",
          "Transparent Google and Meta Ads run from your own accounts",
          "Clean attribution for qualified inquiries in your CRM"
        ],
        recommendedStart: "Growth Diagnostic or Growth Sprint (2 weeks)",
        demoHref: "/en/growth/",
        demoLabel: "Request Growth diagnostic"
      }
    ]
  },
  {
    id: "services",
    glyph: "services",
    name: "Professional Services",
    shortDesc: "Credible web presence, client portals and streamlined internal workflows.",
    pains: [
      {
        id: "web-authority",
        icon: "briefcase",
        painLabel: "Current website doesn't reflect firm quality or generate leads",
        solutionTitle: "Editorial commercial website built for trust and conversion",
        solutionSummary:
          "Turn complex capabilities into a clear, fast, credible commercial presence with direct paths to request proposals.",
        outcomes: [
          "Bespoke design far beyond generic templates",
          "Search-ready architecture structured around buyer intent",
          "Low-friction inquiry forms and guided lead capture"
        ],
        recommendedStart: "Creative & commercial web sprint (2 to 4 weeks)",
        demoHref: "/en/factory/",
        demoLabel: "Explore web & software"
      },
      {
        id: "client-ops",
        icon: "kanban",
        painLabel: "Proposals, deliverables and approvals stuck in email threads",
        solutionTitle: "Client workspace and internal workflow automation",
        solutionSummary:
          "Organize approvals, files, project milestones and reminders between your team and clients in a lightweight system tailored to your workflow.",
        outcomes: [
          "Dedicated client space with clear deliverable history",
          "Automated reminders that cut repetitive admin work",
          "Integrations with your CRM, email and daily tools"
        ],
        recommendedStart: "Discovery Sprint (2 weeks) + modular rollout",
        demoHref: "/lab/#demos",
        demoLabel: "Try automation demo"
      },
      {
        id: "lead-triage",
        icon: "chat",
        painLabel: "Too much time spent qualifying early-stage inquiries",
        solutionTitle: "Guided commercial assistant that structures every brief",
        solutionSummary:
          "Qualify needs, gather key context and hand your team a structured summary ready for scoping.",
        outcomes: [
          "Immediate 24/7 response aligned with your brand tone",
          "Structured opportunity briefs before the first call",
          "Full governance over responses, costs and human handoff"
        ],
        recommendedStart: "Agentic AI Sprint (2 weeks)",
        demoHref: "/en/factory/agentic-systems/",
        demoLabel: "Explore Agentic Systems"
      }
    ]
  }
];

export default function IndustrialAtlas({ lang = "es" }: { lang?: "es" | "en" }) {
  const isEn = lang === "en";
  const sectors = isEn ? SECTORS_EN : SECTORS_ES;
  const [activeSectorId, setActiveSectorId] = useState(sectors[0].id);
  const [activePainIdx, setActivePainIdx] = useState(0);

  const sector = sectors.find((s) => s.id === activeSectorId) || sectors[0];
  const pain = sector.pains[activePainIdx] || sector.pains[0];

  useEffect(() => {
    const onSelectSector = (evt: Event) => {
      const detail = (evt as CustomEvent<{ sectorId?: string }>).detail;
      if (detail?.sectorId && sectors.some((s) => s.id === detail.sectorId)) {
        setActiveSectorId(detail.sectorId);
        setActivePainIdx(0);
      }
    };
    window.addEventListener("enix:select-industry", onSelectSector);
    return () => window.removeEventListener("enix:select-industry", onSelectSector);
  }, [sectors]);

  function handleRequestProposal() {
    const prefillText = isEn
      ? `Industry: ${sector.name}. Main challenge: ${pain.painLabel}. Interested in: ${pain.solutionTitle}.`
      : `Industria: ${sector.name}. Desafío principal: ${pain.painLabel}. Interés en: ${pain.solutionTitle}.`;

    window.dispatchEvent(
      new CustomEvent("enix:prefill-inquiry", {
        detail: {
          inquiryType: "project",
          notes: prefillText
        }
      })
    );
    const target = document.getElementById("consulta-industria");
    if (target) {
      target.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }

  return (
    <div style={{ display: "grid", gap: "1.75rem" }}>
      {/* Step 1: Editorial Sector Tabs with Bespoke Icons */}
      <div>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "0.5rem",
            marginBottom: "0.9rem",
            fontSize: "0.86rem",
            fontWeight: 600,
            color: "#463f3a"
          }}
        >
          <Compass size={16} color="#b92f0e" aria-hidden="true" />
          <span>{isEn ? "1. Select your industry" : "1. Elige tu sector"}</span>
        </div>

        <div
          role="tablist"
          aria-label={isEn ? "Industry sectors" : "Sectores industriales"}
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 190px), 1fr))",
            gap: "0.65rem"
          }}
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
                  setActivePainIdx(0);
                }}
                style={{
                  textAlign: "left",
                  padding: "0.85rem 1rem",
                  borderRadius: 14,
                  border: active ? "1.5px solid #131110" : "1px solid rgba(19, 17, 16, 0.14)",
                  background: active ? "#131110" : "#ffffff",
                  color: active ? "#ffffff" : "#1f1b19",
                  fontWeight: 600,
                  fontSize: "0.9rem",
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  gap: "0.65rem",
                  boxShadow: active ? "0 10px 24px rgba(19, 17, 16, 0.14)" : "none",
                  transition: "all 160ms ease"
                }}
              >
                <span style={{ color: active ? "#ffffff" : "#131110", flexShrink: 0 }}>
                  <EnixGlyph name={item.glyph} size={24} accent={active ? "#f6b88e" : "#e8451e"} />
                </span>
                <span style={{ lineHeight: 1.25 }}>{item.name}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Step 2 & 3: Interactive Pain-to-Solution Workbench (Clean Warm Editorial Surface) */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 340px), 1fr))",
          gap: "clamp(1.25rem, 3vw, 2.25rem)",
          padding: "clamp(1.35rem, 3vw, 2.25rem)",
          borderRadius: 20,
          border: "1px solid rgba(19, 17, 16, 0.12)",
          background: "#ffffff",
          boxShadow: "0 18px 44px rgba(19, 17, 16, 0.05)"
        }}
      >
        {/* Left: Choose your current bottleneck */}
        <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
          <div style={{ display: "flex", alignItems: "flex-start", gap: "0.85rem" }}>
            <div style={{ paddingTop: "0.15rem", color: "#131110" }}>
              <EnixGlyph name={sector.glyph} size={36} accent="#e8451e" />
            </div>
            <div>
              <h3
                style={{
                  fontFamily: "var(--font-display)",
                  fontSize: "clamp(1.35rem, 2.2vw, 1.75rem)",
                  margin: 0,
                  color: "#131110",
                  lineHeight: 1.15
                }}
              >
                {sector.name}
              </h3>
              <p style={{ margin: "0.4rem 0 0", color: "#544c47", fontSize: "0.94rem", lineHeight: 1.52 }}>
                {sector.shortDesc}
              </p>
            </div>
          </div>

          <div
            style={{
              paddingTop: "0.75rem",
              borderTop: "1px solid rgba(19, 17, 16, 0.1)",
              fontSize: "0.85rem",
              fontWeight: 600,
              color: "#463f3a"
            }}
          >
            {isEn ? "2. What bottleneck do you want to solve first?" : "2. ¿Qué problema quieres resolver primero?"}
          </div>

          <div style={{ display: "grid", gap: "0.65rem" }}>
            {sector.pains.map((item, idx) => {
              const isCurrent = idx === activePainIdx;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActivePainIdx(idx)}
                  style={{
                    textAlign: "left",
                    padding: "1rem 1.05rem",
                    borderRadius: 14,
                    border: isCurrent ? "1.5px solid #e8451e" : "1px solid rgba(19, 17, 16, 0.12)",
                    background: isCurrent ? "#fff7f4" : "#faf8f5",
                    color: "#131110",
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: "0.85rem",
                    transition: "border-color 150ms ease, background-color 150ms ease"
                  }}
                >
                  <div style={{ display: "flex", alignItems: "flex-start", gap: "0.75rem" }}>
                    <span
                      style={{
                        color: isCurrent ? "#b92f0e" : "#5c534d",
                        marginTop: "0.12rem",
                        flexShrink: 0
                      }}
                    >
                      <PainIcon icon={item.icon} />
                    </span>
                    <span style={{ fontSize: "0.95rem", fontWeight: isCurrent ? 600 : 500, lineHeight: 1.4 }}>
                      {item.painLabel}
                    </span>
                  </div>
                  <ArrowRight
                    size={16}
                    style={{
                      color: isCurrent ? "#b92f0e" : "rgba(19, 17, 16, 0.35)",
                      flexShrink: 0
                    }}
                    aria-hidden="true"
                  />
                </button>
              );
            })}
          </div>
        </div>

        {/* Right: Concrete Recommended Solution & Direct User Actions */}
        <div
          style={{
            borderRadius: 16,
            border: "1px solid rgba(19, 17, 16, 0.1)",
            background: "#f7f3ed",
            padding: "clamp(1.25rem, 2.5vw, 1.85rem)",
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            gap: "1.35rem"
          }}
        >
          <div>
            <div
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "0.45rem",
                fontSize: "0.8rem",
                fontWeight: 600,
                color: "#b92f0e",
                marginBottom: "0.6rem"
              }}
            >
              <Sparkles size={15} aria-hidden="true" />
              <span>{isEn ? "Recommended solution" : "Solución recomendada"}</span>
            </div>

            <h4
              style={{
                fontFamily: "var(--font-display)",
                fontSize: "clamp(1.28rem, 2vw, 1.55rem)",
                margin: 0,
                color: "#131110",
                lineHeight: 1.2
              }}
            >
              {pain.solutionTitle}
            </h4>

            <p style={{ margin: "0.75rem 0 0", color: "#3f3935", lineHeight: 1.6, fontSize: "0.96rem" }}>
              {pain.solutionSummary}
            </p>

            <ul
              style={{
                listStyle: "none",
                padding: 0,
                margin: "1.2rem 0 0",
                display: "grid",
                gap: "0.65rem"
              }}
            >
              {pain.outcomes.map((outcome) => (
                <li
                  key={outcome}
                  style={{
                    display: "flex",
                    alignItems: "flex-start",
                    gap: "0.6rem",
                    color: "#1f1b19",
                    fontSize: "0.93rem",
                    lineHeight: 1.45
                  }}
                >
                  <CheckCircle2
                    size={17}
                    color="#b92f0e"
                    style={{ marginTop: "0.14rem", flexShrink: 0 }}
                    aria-hidden="true"
                  />
                  <span>{outcome}</span>
                </li>
              ))}
            </ul>

            <div
              style={{
                marginTop: "1.25rem",
                padding: "0.8rem 0.95rem",
                borderRadius: 12,
                background: "#ffffff",
                border: "1px solid rgba(19, 17, 16, 0.1)",
                display: "flex",
                alignItems: "center",
                gap: "0.65rem",
                fontSize: "0.87rem",
                color: "#2f2926"
              }}
            >
              <Clock size={16} color="#b92f0e" style={{ flexShrink: 0 }} aria-hidden="true" />
              <span>
                <strong>{isEn ? "Suggested first step:" : "Cómo recomendamos partir:"}</strong>{" "}
                {pain.recommendedStart}
              </span>
            </div>
          </div>

          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              gap: "0.7rem",
              paddingTop: "1rem",
              borderTop: "1px solid rgba(19, 17, 16, 0.12)"
            }}
          >
            <button type="button" onClick={handleRequestProposal} className="lc-btn-vermilion">
              <span>{isEn ? "Request proposal for this case" : "Pedir propuesta para este caso"}</span>
              <ArrowRight size={16} aria-hidden="true" />
            </button>

            <a
              href={pain.demoHref}
              className="lc-btn-dark-on-bone"
              style={{ background: "#ffffff", color: "#131110", border: "1px solid rgba(19, 17, 16, 0.2)" }}
            >
              <PlayCircle size={16} aria-hidden="true" />
              <span>{pain.demoLabel}</span>
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
