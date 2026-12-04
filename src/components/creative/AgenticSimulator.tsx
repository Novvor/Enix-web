import { useEffect, useState } from "react";

interface ExecutionStep {
  code: string;
  stage: string;
  actor: string;
  summary: string;
  output: string;
  gate: "automated" | "governed" | "human";
}

interface AgentScenario {
  id: string;
  label: string;
  channel: string;
  incomingPrompt: string;
  steps: ExecutionStep[];
}

const SCENARIOS_ES: AgentScenario[] = [
  {
    id: "commercial",
    label: "Agente Comercial B2B",
    channel: "Web + CRM",
    incomingPrompt:
      "«Necesitamos cotizar 40 licencias de portal de clientes con integración a nuestro ERP y fecha objetivo para el próximo trimestre.»",
    steps: [
      {
        code: "01",
        stage: "Solicitud recibida",
        actor: "Canal de entrada",
        summary: "El mensaje entra con identificador de sesión, metadatos de página y control de tasa validado.",
        output: "event_id: sim-com-01 · channel: web_chat · verified: true",
        gate: "automated"
      },
      {
        code: "02",
        stage: "Comprensión de intención",
        actor: "Agente Orquestador",
        summary: "Clasifica la consulta como oportunidad comercial B2B con requerimiento de integración ERP y plazo explícito.",
        output: "intent: b2b_enterprise_quote · priority: high · integration_needed: ERP",
        gate: "automated"
      },
      {
        code: "03",
        stage: "Consulta de conocimiento (RAG)",
        actor: "Índice documental aprobado",
        summary: "Recupera exclusivamente fichas vigentes de alcance, tiempos típicos de integración y criterios de pre-calificación.",
        output: "sources: [catalog_b2b_v3.md, erp_prerequisites.md] · unverified_claims: 0",
        gate: "automated"
      },
      {
        code: "04",
        stage: "Selección de herramienta",
        actor: "Registro de Tools tipadas",
        summary: "Selecciona herramientas permitidas para consultar disponibilidad de agenda comercial y crear borrador de oportunidad.",
        output: "tools: [crm.create_draft_opportunity, calendar.list_discovery_slots]",
        gate: "governed"
      },
      {
        code: "05",
        stage: "Asignación de tarea",
        actor: "Planificador operativo",
        summary: "Divide el flujo en dos subtareas paralelas: estructurar ficha técnica preliminar y preparar propuesta de horarios.",
        output: "subtasks: 2 · timeout_ms: 8000 · idempotency_key: attached",
        gate: "automated"
      },
      {
        code: "06",
        stage: "Coordinación de especialistas",
        actor: "Agente Preventa + Agente Integraciones",
        summary: "El especialista de integraciones lista las 3 preguntas mínimas sobre el ERP (versión, API, volumen) para no perder tiempo en la reunión.",
        output: "checklist: [erp_vendor, auth_method, sync_frequency]",
        gate: "automated"
      },
      {
        code: "07",
        stage: "Gobernanza y permisos",
        actor: "Policy Guard",
        summary: "Bloquea cualquier promesa de precio cerrado o fecha garantizada; autoriza solo borrador interno y oferta de llamada técnica.",
        output: "policy_check: PASS · pricing_blocked: true · external_send: draft_only",
        gate: "governed"
      },
      {
        code: "08",
        stage: "Aprobación humana (HITL)",
        actor: "Ejecutivo comercial ENIX",
        summary: "Cuando la solicitud exige condiciones especiales o propuesta económica formal, el ejecutivo revisa el borrador antes de enviarlo.",
        output: "approval_state: queued_for_human_review · SLA_alert: active",
        gate: "human"
      },
      {
        code: "09",
        stage: "Resultado operativo",
        actor: "Respuesta al visitante + CRM",
        summary: "El visitante recibe una respuesta clara con requisitos técnicos iniciales y el equipo comercial recibe el brief listo para trabajar.",
        output: "crm_draft_id: SIM-OPP-402 · visitor_replied: true",
        gate: "automated"
      },
      {
        code: "10",
        stage: "Registro de auditoría",
        actor: "Ledger de trazabilidad",
        summary: "Quedan registrados documentos consultados, herramientas invocadas, costo consumido y actor responsable de cada transición.",
        output: "audit_log: persisted · replayable: true · pii_redacted: true",
        gate: "governed"
      }
    ]
  },
  {
    id: "support",
    label: "Agente de Soporte Operacional",
    channel: "Portal + Mesa de Ayuda",
    incomingPrompt:
      "«Dos supervisores en planta norte no pueden cerrar la orden #8841 porque el ERP devolvió error de validación de lote.»",
    steps: [
      {
        code: "01",
        stage: "Solicitud recibida",
        actor: "Portal de Clientes",
        summary: "Recepciona incidente autenticado vinculado a cuenta corporativa y número de orden.",
        output: "ticket_ref: SIM-INC-8841 · severity: operational_blocker",
        gate: "automated"
      },
      {
        code: "02",
        stage: "Comprensión de intención",
        actor: "Agente Triage",
        summary: "Identifica bloqueo operativo en cierre de orden por discrepancia de lote con ERP externo.",
        output: "category: erp_sync_validation · entity: order_8841",
        gate: "automated"
      },
      {
        code: "03",
        stage: "Consulta de conocimiento (RAG)",
        actor: "Runbooks aprobados",
        summary: "Ubica el procedimiento oficial para errores de validación de lote y verifica códigos de error documentados.",
        output: "runbook: RB-ERP-LOT-04 · confidence: verified",
        gate: "automated"
      },
      {
        code: "04",
        stage: "Selección de herramienta",
        actor: "Tools de solo lectura",
        summary: "Invoca lectura de estado del payload fallido y consulta de lotes activos (sin permiso de escritura directa).",
        output: "tools: [orders.inspect_sync_error, erp.read_active_lots] · mode: read_only",
        gate: "governed"
      },
      {
        code: "05",
        stage: "Asignación de tarea",
        actor: "Orquestador",
        summary: "Compara el código de lote registrado en terreno contra el catálogo vigente del ERP.",
        output: "mismatch_detected: LOT-24B -> expected LOT-24B-N",
        gate: "automated"
      },
      {
        code: "06",
        stage: "Coordinación de especialistas",
        actor: "Agente Diagnóstico + Agente Mesa",
        summary: "Prepara el diagnóstico exacto con el comando de re-sincronización sugerido para el operador de soporte.",
        output: "remediation_patch: prepared · affected_orders: 1",
        gate: "automated"
      },
      {
        code: "07",
        stage: "Gobernanza y permisos",
        actor: "Policy Guard",
        summary: "Impide modificar registros contables/ERP automáticamente; exige confirmación de soporte nivel 2.",
        output: "write_erp_auto: DENIED_BY_POLICY · requires: L2_operator",
        gate: "governed"
      },
      {
        code: "08",
        stage: "Aprobación humana (HITL)",
        actor: "Ingeniero de Soporte L2",
        summary: "El operador revisa la diferencia de lote en un clic y autoriza la corrección y reenvío idempotente.",
        output: "approved_by: operator_l2 · action: retry_sync_with_corrected_lot",
        gate: "human"
      },
      {
        code: "09",
        stage: "Resultado operativo",
        actor: "Sincronización + Notificación",
        summary: "La orden #8841 se sincroniza sin duplicados y ambos supervisores reciben confirmación inmediata.",
        output: "order_8841: CLOSED_SYNCED · downtime_avoided: documented",
        gate: "automated"
      },
      {
        code: "10",
        stage: "Registro de auditoría",
        actor: "Audit Trail",
        summary: "Archiva causa raíz, aprobación humana y evidencia para prevenir recurrencia en la validación de entrada.",
        output: "postmortem_tag: lot_format_validation · logged: true",
        gate: "governed"
      }
    ]
  },
  {
    id: "operations",
    label: "Agente de Operaciones Internas",
    channel: "Flujo Interno + Aprobaciones",
    incomingPrompt:
      "«Consolidar solicitudes de reposición de 3 bodegas regionales, validar stock mínimo y emitir órdenes borrador para gerencia.»",
    steps: [
      {
        code: "01",
        stage: "Solicitud recibida",
        actor: "Disparador programado / Operación",
        summary: "Recibe consolidado de 3 bodegas con corte horario validado y esquema normalizado.",
        output: "batch_id: SIM-OPS-19 · warehouses: [Norte, Centro, Sur]",
        gate: "automated"
      },
      {
        code: "02",
        stage: "Comprensión de intención",
        actor: "Agente Planificador",
        summary: "Determina SKUs bajo stock de seguridad y separa compras urgentes de reposiciones regulares.",
        output: "urgent_skus: 4 · standard_skus: 11",
        gate: "automated"
      },
      {
        code: "03",
        stage: "Consulta de conocimiento (RAG)",
        actor: "Políticas de Compras",
        summary: "Verifica reglas vigentes de proveedores aprobados, topes por orden y plazos mínimos de entrega.",
        output: "policy: procurement_limits_2026.md · vendors_checked: 6",
        gate: "automated"
      },
      {
        code: "04",
        stage: "Selección de herramienta",
        actor: "Registro de Integraciones",
        summary: "Conecta consultas de inventario actual, órdenes en tránsito y precios contractuales vigentes.",
        output: "tools: [inventory.snapshot, po.open_in_transit, contracts.rates]",
        gate: "governed"
      },
      {
        code: "05",
        stage: "Asignación de tarea",
        actor: "Orquestador",
        summary: "Evita sobrecompra descontando mercancía ya en tránsito y agrupa pedidos por proveedor.",
        output: "draft_orders: 3 · duplicate_orders_prevented: 2",
        gate: "automated"
      },
      {
        code: "06",
        stage: "Coordinación de especialistas",
        actor: "Agente Compras + Agente Finanzas",
        summary: "Valida que cada orden borrador respete el presupuesto mensual del centro de costo correspondiente.",
        output: "budget_check: 2_within_limit, 1_requires_exception",
        gate: "automated"
      },
      {
        code: "07",
        stage: "Gobernanza y permisos",
        actor: "Policy Guard",
        summary: "Ninguna orden de compra sale al proveedor sin firma humana; marca explícitamente la excepción presupuestaria.",
        output: "auto_issue_po: DISABLED · exception_flagged: true",
        gate: "governed"
      },
      {
        code: "08",
        stage: "Aprobación humana (HITL)",
        actor: "Gerencia de Operaciones",
        summary: "Revisa resumen ejecutivo de 3 borradores, aprueba 2 y ajusta cantidades en la orden con excepción.",
        output: "human_decision: 2_approved, 1_adjusted",
        gate: "human"
      },
      {
        code: "09",
        stage: "Resultado operativo",
        actor: "Emisión controlada",
        summary: "Las órdenes aprobadas se registran en el sistema administrativo y se notifica a cada bodega la fecha estimada.",
        output: "po_issued: 3 · warehouse_notified: true",
        gate: "automated"
      },
      {
        code: "10",
        stage: "Registro de auditoría",
        actor: "Bitácora de Cumplimiento",
        summary: "Guarda snapshot de stock, reglas aplicadas y firma de aprobación para auditoría interna.",
        output: "compliance_record: SIM-AUD-903 · immutable: true",
        gate: "governed"
      }
    ]
  }
];

const SCENARIOS_EN: AgentScenario[] = [
  {
    id: "commercial",
    label: "B2B Commercial Agent",
    channel: "Web + CRM",
    incomingPrompt:
      "\"We need to scope a 40-seat client portal integrated with our ERP targeting next quarter.\"",
    steps: [
      { code: "01", stage: "Request received", actor: "Entry Channel", summary: "Message enters with session context, page origin and validated rate limits.", output: "event_id: sim-com-01 · verified: true", gate: "automated" },
      { code: "02", stage: "Intent understanding", actor: "Orchestrator", summary: "Classifies request as B2B enterprise opportunity with ERP integration requirements.", output: "intent: b2b_quote · integration: ERP", gate: "automated" },
      { code: "03", stage: "Verified knowledge (RAG)", actor: "Approved Index", summary: "Retrieves only approved capability specs and ERP pre-qualification prerequisites.", output: "sources: [b2b_spec.md] · hallucinations: 0", gate: "automated" },
      { code: "04", stage: "Tool selection", actor: "Typed Tool Registry", summary: "Selects schema-validated CRM draft and discovery scheduling tools.", output: "tools: [crm.draft, calendar.slots]", gate: "governed" },
      { code: "05", stage: "Task assignment", actor: "Planner", summary: "Splits workflow into technical intake checklist and scheduling options.", output: "subtasks: 2 · idempotent: true", gate: "automated" },
      { code: "06", stage: "Specialist coordination", actor: "Solutions + Integrations", summary: "Prepares the 3 essential ERP questions (vendor, auth, sync cadence) ahead of the call.", output: "checklist: [vendor, auth, cadence]", gate: "automated" },
      { code: "07", stage: "Permission governance", actor: "Policy Guard", summary: "Blocks unauthorized price commitments; allows internal CRM draft only.", output: "policy: PASS · pricing_blocked: true", gate: "governed" },
      { code: "08", stage: "Human approval (HITL)", actor: "Account Lead", summary: "Executive reviews formal scope proposals before anything binding is sent.", output: "state: human_review_ready", gate: "human" },
      { code: "09", stage: "Operational outcome", actor: "Visitor + CRM", summary: "Visitor gets clear technical next steps; team receives structured opportunity brief.", output: "crm_draft: SIM-OPP-402", gate: "automated" },
      { code: "10", stage: "Audit & activity log", actor: "Trace Ledger", summary: "Persists sources, tools invoked, cost and approval history for full auditability.", output: "audit_log: persisted", gate: "governed" }
    ]
  },
  {
    id: "support",
    label: "Operational Support Agent",
    channel: "Client Portal + Helpdesk",
    incomingPrompt:
      "\"Two plant supervisors cannot close work order #8841 due to an ERP batch validation error.\"",
    steps: [
      { code: "01", stage: "Request received", actor: "Support Portal", summary: "Authenticated incident received with order reference and account context.", output: "ticket: SIM-INC-8841 · severity: high", gate: "automated" },
      { code: "02", stage: "Intent understanding", actor: "Triage Agent", summary: "Identifies ERP lot validation blocker preventing order closure.", output: "category: erp_sync_error", gate: "automated" },
      { code: "03", stage: "Verified knowledge (RAG)", actor: "Approved Runbooks", summary: "Matches documented ERP lot-format error procedure.", output: "runbook: RB-ERP-LOT-04", gate: "automated" },
      { code: "04", stage: "Tool selection", actor: "Read-Only Tools", summary: "Inspects failed payload and active ERP lots with read-only permissions.", output: "mode: read_only · verified: true", gate: "governed" },
      { code: "05", stage: "Task assignment", actor: "Orchestrator", summary: "Diffs field lot code against active ERP catalog.", output: "mismatch: LOT-24B vs LOT-24B-N", gate: "automated" },
      { code: "06", stage: "Specialist coordination", actor: "Diagnostics Agent", summary: "Prepares exact remediation payload for L2 support review.", output: "patch: ready · affected: 1", gate: "automated" },
      { code: "07", stage: "Permission governance", actor: "Policy Guard", summary: "Denies unattended ERP mutation; requires L2 engineer authorization.", output: "auto_write: DENIED_BY_POLICY", gate: "governed" },
      { code: "08", stage: "Human approval (HITL)", actor: "L2 Support Engineer", summary: "Approves corrected payload and idempotent retry in one click.", output: "approved_by: operator_l2", gate: "human" },
      { code: "09", stage: "Operational outcome", actor: "ERP Sync", summary: "Order #8841 closes cleanly without duplicates and notifies supervisors.", output: "status: CLOSED_SYNCED", gate: "automated" },
      { code: "10", stage: "Audit & activity log", actor: "Audit Trail", summary: "Stores root cause and operator approval for preventive validation.", output: "logged: true", gate: "governed" }
    ]
  },
  {
    id: "operations",
    label: "Internal Operations Agent",
    channel: "Internal Flow + Approvals",
    incomingPrompt:
      "\"Consolidate restock requests from 3 regional warehouses, validate minimum stock and issue draft orders for management.\"",
    steps: [
      { code: "01", stage: "Request received", actor: "Scheduled trigger / Ops", summary: "Receives the consolidated batch from 3 warehouses with a validated cut-off time and normalized schema.", output: "batch_id: SIM-OPS-19 · warehouses: [North, Central, South]", gate: "automated" },
      { code: "02", stage: "Intent understanding", actor: "Planner Agent", summary: "Determines SKUs below safety stock and separates urgent purchases from regular restocks.", output: "urgent_skus: 4 · standard_skus: 11", gate: "automated" },
      { code: "03", stage: "Verified knowledge (RAG)", actor: "Procurement Policies", summary: "Checks current rules for approved vendors, per-order caps and minimum lead times.", output: "policy: procurement_limits_2026.md · vendors_checked: 6", gate: "automated" },
      { code: "04", stage: "Tool selection", actor: "Integration Registry", summary: "Connects current inventory, in-transit orders and contracted prices.", output: "tools: [inventory.snapshot, po.open_in_transit, contracts.rates]", gate: "governed" },
      { code: "05", stage: "Task assignment", actor: "Orchestrator", summary: "Prevents overbuying by discounting goods in transit and groups orders by vendor.", output: "draft_orders: 3 · duplicate_orders_prevented: 2", gate: "automated" },
      { code: "06", stage: "Specialist coordination", actor: "Procurement + Finance Agents", summary: "Validates each draft order against the monthly budget of its cost center.", output: "budget_check: 2_within_limit, 1_requires_exception", gate: "automated" },
      { code: "07", stage: "Permission governance", actor: "Policy Guard", summary: "No purchase order reaches a vendor without human sign-off; the budget exception is explicitly flagged.", output: "auto_issue_po: DISABLED · exception_flagged: true", gate: "governed" },
      { code: "08", stage: "Human approval (HITL)", actor: "Operations Management", summary: "Reviews an executive summary of 3 drafts, approves 2 and adjusts quantities on the exception order.", output: "human_decision: 2_approved, 1_adjusted", gate: "human" },
      { code: "09", stage: "Operational outcome", actor: "Controlled issuance", summary: "Approved orders are recorded in the back-office system and each warehouse is notified of the estimated date.", output: "po_issued: 3 · warehouse_notified: true", gate: "automated" },
      { code: "10", stage: "Audit & activity log", actor: "Compliance Log", summary: "Stores the stock snapshot, applied rules and approval signature for internal audit.", output: "compliance_record: SIM-AUD-903 · immutable: true", gate: "governed" }
    ]
  }
];

export default function AgenticSimulator({ lang = "es" }: { lang?: "es" | "en" }) {
  const scenarios = lang === "en" ? SCENARIOS_EN : SCENARIOS_ES;
  const [scenarioId, setScenarioId] = useState(scenarios[0].id);
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);

  const scenario = scenarios.find((s) => s.id === scenarioId) || scenarios[0];
  const step = scenario.steps[activeIndex] || scenario.steps[0];

  useEffect(() => {
    if (!isPlaying) return;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => {
        if (prev >= scenario.steps.length - 1) {
          setIsPlaying(false);
          return prev;
        }
        return prev + 1;
      });
    }, 1850);
    return () => window.clearInterval(timer);
  }, [isPlaying, scenario.steps.length]);

  const gateColors = {
    automated: { bg: "rgba(255,255,255,0.08)", border: "rgba(255,255,255,0.22)", text: "#f8f6f2", labelEs: "EJECUCIÓN VALIDADA", labelEn: "VALIDATED STEP" },
    governed: { bg: "rgba(232,69,30,0.16)", border: "rgba(232,69,30,0.5)", text: "#ffb499", labelEs: "GOBERNANZA / POLÍTICA", labelEn: "POLICY GATE" },
    human: { bg: "rgba(16,185,129,0.16)", border: "rgba(16,185,129,0.48)", text: "#6ee7b7", labelEs: "APROBACIÓN HUMANA (HITL)", labelEn: "HUMAN APPROVAL (HITL)" }
  } as const;

  const badge = gateColors[step.gate];

  return (
    <div style={{ display: "grid", gap: "1.35rem" }}>
      {/* Honest simulation disclosure + scenario switcher */}
      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: "0.9rem" }}>
        <div style={{ display: "flex", flexWrap: "wrap", gap: "0.55rem" }}>
          {scenarios.map((item) => {
            const active = item.id === scenario.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setScenarioId(item.id);
                  setActiveIndex(0);
                  setIsPlaying(false);
                }}
                style={{
                  padding: "0.62rem 1.05rem",
                  borderRadius: 999,
                  border: active ? "1px solid #e8451e" : "1px solid rgba(255,255,255,0.18)",
                  background: active ? "#e8451e" : "rgba(255,255,255,0.05)",
                  color: "#ffffff",
                  fontWeight: 600,
                  fontSize: "0.84rem",
                  cursor: "pointer"
                }}
              >
                {item.label}
              </button>
            );
          })}
        </div>

        <span className="lc-sim-banner">
          {lang === "en"
            ? "INTERACTIVE ARCHITECTURE SIMULATION · FICTIONAL DATA"
            : "SIMULACIÓN INTERACTIVA DE ARQUITECTURA · DATOS FICTICIOS"}
        </span>
      </div>

      {/* Incoming prompt capsule */}
      <div
        style={{
          padding: "1.1rem 1.35rem",
          borderRadius: 14,
          border: "1px solid rgba(255,255,255,0.14)",
          background: "rgba(20, 17, 17, 0.85)",
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "1rem"
        }}
      >
        <div style={{ flex: "1 1 320px" }}>
          <span className="lc-mono-tag" style={{ fontSize: "0.68rem" }}>
            {scenario.channel} · {lang === "en" ? "TRIGGER INPUT" : "SOLICITUD DE ENTRADA"}
          </span>
          <p style={{ margin: "0.45rem 0 0", color: "#ffffff", fontSize: "0.98rem", lineHeight: 1.5 }}>
            {scenario.incomingPrompt}
          </p>
        </div>

        <div style={{ display: "flex", flexWrap: "wrap", gap: "0.55rem" }}>
          <button
            type="button"
            className="lc-btn-vermilion"
            onClick={() => {
              if (activeIndex >= scenario.steps.length - 1) setActiveIndex(0);
              setIsPlaying((prev) => !prev);
            }}
          >
            {isPlaying
              ? lang === "en" ? "Pause flow" : "Pausar flujo"
              : lang === "en" ? "Simulate 10 steps" : "Simular 10 pasos"}
          </button>
          <button
            type="button"
            className="lc-btn-ghost"
            onClick={() => {
              setIsPlaying(false);
              setActiveIndex((prev) => (prev + 1) % scenario.steps.length);
            }}
          >
            {lang === "en" ? "Next step →" : "Paso siguiente →"}
          </button>
          <button
            type="button"
            className="lc-btn-ghost"
            onClick={() => {
              setIsPlaying(false);
              setActiveIndex(0);
            }}
          >
            {lang === "en" ? "Reset" : "Reiniciar"}
          </button>
        </div>
      </div>

      {/* 10-node orchestration matrix + active telemetry inspector */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 340px), 1fr))",
          gap: "1.35rem",
          alignItems: "start"
        }}
      >
        {/* 10 clickable states */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill, minmax(175px, 1fr))",
            gap: "0.55rem"
          }}
        >
          {scenario.steps.map((node, idx) => {
            const isCurrent = idx === activeIndex;
            const isPast = idx < activeIndex;
            return (
              <button
                key={node.code}
                type="button"
                onClick={() => {
                  setIsPlaying(false);
                  setActiveIndex(idx);
                }}
                style={{
                  textAlign: "left",
                  padding: "0.8rem 0.9rem",
                  borderRadius: 12,
                  border: isCurrent
                    ? "1px solid #e8451e"
                    : isPast
                      ? "1px solid rgba(110, 231, 183, 0.32)"
                      : "1px solid rgba(255,255,255,0.12)",
                  background: isCurrent
                    ? "rgba(232, 69, 30, 0.2)"
                    : isPast
                      ? "rgba(16, 185, 129, 0.08)"
                      : "rgba(16, 14, 14, 0.72)",
                  color: "#ffffff",
                  cursor: "pointer",
                  transition: "all 150ms ease"
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "0.5rem" }}>
                  <strong style={{ fontSize: "0.86rem", lineHeight: 1.3 }}>
                    {node.stage}
                  </strong>
                  <span style={{ fontFamily: "var(--font-mono)", fontSize: "0.72rem", flexShrink: 0, color: isCurrent ? "#f6bf9a" : isPast ? "#6ee7b7" : "rgba(255,255,255,0.48)" }}>
                    {isPast ? "✓" : isCurrent ? "●" : "○"}
                  </span>
                </div>
              </button>
            );
          })}
        </div>

        {/* Active Step Inspector */}
        <div
          style={{
            borderRadius: 16,
            border: "1px solid rgba(255,255,255,0.16)",
            background: "linear-gradient(160deg, #171414 0%, #0a0909 100%)",
            padding: "clamp(1.35rem, 2.8vw, 2rem)",
            display: "grid",
            gap: "1.1rem"
          }}
        >
          <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: "0.65rem" }}>
            <span className="lc-mono-tag">
              {step.actor}
            </span>
            <span
              style={{
                padding: "0.3rem 0.7rem",
                borderRadius: 999,
                fontFamily: "var(--font-mono)",
                fontSize: "0.68rem",
                background: badge.bg,
                border: `1px solid ${badge.border}`,
                color: badge.text
              }}
            >
              {lang === "en" ? badge.labelEn : badge.labelEs}
            </span>
          </div>

          <h3 style={{ fontFamily: "var(--font-display)", fontSize: "clamp(1.4rem, 2.4vw, 1.9rem)", margin: 0, color: "#fff" }}>
            {step.stage}
          </h3>

          <p style={{ margin: 0, color: "rgba(255,255,255,0.86)", fontSize: "0.98rem", lineHeight: 1.6 }}>
            {step.summary}
          </p>

          <div
            style={{
              padding: "0.95rem 1.05rem",
              borderRadius: 10,
              background: "#070606",
              border: "1px solid rgba(255,255,255,0.12)",
              fontFamily: "var(--font-mono)",
              fontSize: "0.78rem",
              color: "#f6bf9a",
              overflowX: "auto"
            }}
          >
            <div style={{ fontSize: "0.72rem", color: "rgba(255,255,255,0.5)", marginBottom: "0.35rem" }}>
              {lang === "en" ? "Sample execution output" : "Ejemplo de salida ejecutada"}
            </div>
            <code>{step.output}</code>
          </div>

          {/* Progress meter */}
          <div>
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.74rem", fontFamily: "var(--font-mono)", color: "rgba(255,255,255,0.62)", marginBottom: "0.4rem" }}>
              <span>{lang === "en" ? "EXECUTION PROGRESS" : "PROGRESO DEL FLUJO"}</span>
              <span>{Math.round(((activeIndex + 1) / scenario.steps.length) * 100)}%</span>
            </div>
            <div style={{ height: 5, borderRadius: 999, background: "rgba(255,255,255,0.12)", overflow: "hidden" }}>
              <div
                style={{
                  width: `${((activeIndex + 1) / scenario.steps.length) * 100}%`,
                  height: "100%",
                  background: "linear-gradient(90deg, #e8451e 0%, #f6bf9a 100%)",
                  transition: "width 240ms ease"
                }}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
