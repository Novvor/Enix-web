import { useEffect, useState, type SyntheticEvent } from "react";
import { Calendar } from "lucide-react";
import { siteConfig } from "@/content/site";
import { trackProjectEvent } from "@/lib/analytics/events";

function readUtmAttribution(): Record<string, string> {
  if (typeof window === "undefined") return {};
  try {
    const params = new URLSearchParams(window.location.search);
    const out: Record<string, string> = {};
    for (const key of ["utm_source", "utm_medium", "utm_campaign"] as const) {
      const val = params.get(key)?.trim();
      if (val) out[key] = val.slice(0, 100);
    }
    return out;
  } catch {
    return {};
  }
}

export type InquiryType = "project" | "partner" | "rescue" | "sprint" | "opportunity-scan";

interface LivingInquiryFormProps {
  inquiryType?: InquiryType;
  allowTypeSelect?: boolean;
  sourcePage: string;
  lang?: "es" | "en";
  tone?: "dark" | "bone";
  submitLabel?: string;
  notesPlaceholder?: string;
}

const LABELS = {
  es: {
    typeLabel: "Tipo de solicitud",
    types: {
      project: "Proyecto a medida (Web, App, Software o Growth)",
      partner: "Alianza White-Label / Partner para Agencia",
      rescue: "Software Rescue / Estabilización de sistema",
      sprint: "Sprint acotado (Discovery, AI, Creative, Engineering...)",
      "opportunity-scan": "Opportunity Scan / Diagnóstico asistido"
    },
    name: "Nombre completo",
    email: "Correo corporativo o de contacto",
    company: "Empresa, agencia u organización",
    role: "Cargo (opcional)",
    notes: "Cuéntanos brevemente el contexto, objetivo o urgencia",
    submit: "Enviar solicitud al equipo",
    sending: "Enviando solicitud...",
    requiredError: "Ingresa tu nombre y un correo electrónico válido.",
    networkError: "No pudimos conectar con el servidor de envío. Puedes escribirnos directamente a hello@enix.studio."
  },
  en: {
    typeLabel: "Inquiry type",
    types: {
      project: "Custom project (Web, App, Software or Growth)",
      partner: "White-Label / Agency Partnership",
      rescue: "Software Rescue / Legacy Stabilization",
      sprint: "Scoped Sprint (Discovery, AI, Creative, Engineering...)",
      "opportunity-scan": "Opportunity Scan / Assisted Diagnostic"
    },
    name: "Full name",
    email: "Work email",
    company: "Company, agency or organization",
    role: "Role (optional)",
    notes: "Briefly share your context, goals or timeline",
    submit: "Send inquiry to the team",
    sending: "Sending inquiry...",
    requiredError: "Please enter your name and a valid email address.",
    networkError: "Could not reach the submission service. You can email us directly at hello@enix.studio."
  }
} as const;

export default function LivingInquiryForm({
  inquiryType = "project",
  allowTypeSelect = false,
  sourcePage,
  lang = "es",
  tone = "dark",
  submitLabel,
  notesPlaceholder
}: LivingInquiryFormProps) {
  const copy = LABELS[lang];
  const [selectedType, setSelectedType] = useState<InquiryType>(inquiryType);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [company, setCompany] = useState("");
  const [role, setRole] = useState("");
  const [notes, setNotes] = useState("");
  const [honeypot, setHoneypot] = useState("");
  const [status, setStatus] = useState<"idle" | "submitting" | "success" | "error">("idle");
  const [feedback, setFeedback] = useState("");
  const [referenceId, setReferenceId] = useState<string | null>(null);
  const [idempotencyKey] = useState(
    () => `inq-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`
  );

  // Allow page-local interactive selectors (like Sprint Finder) to prefill interest cleanly
  useEffect(() => {
    const onPrefill = (evt: Event) => {
      const detail = (evt as CustomEvent<{ notes?: string; inquiryType?: InquiryType }>).detail;
      if (detail?.inquiryType) {
        setSelectedType(detail.inquiryType);
      }
      if (detail?.notes) {
        setNotes(detail.notes);
      }
    };
    window.addEventListener("enix:prefill-inquiry", onPrefill);
    return () => window.removeEventListener("enix:prefill-inquiry", onPrefill);
  }, []);

  const isBone = tone === "bone";
  const inputStyle: React.CSSProperties = isBone
    ? {
        width: "100%",
        background: "#ffffff",
        border: "1px solid rgba(19, 17, 16, 0.2)",
        borderRadius: 10,
        color: "#131110",
        padding: "0.78rem 0.95rem",
        fontSize: "0.95rem"
      }
    : {
        width: "100%",
        background: "#0d0c0c",
        border: "1px solid rgba(255, 255, 255, 0.24)",
        borderRadius: 10,
        color: "#ffffff",
        padding: "0.78rem 0.95rem",
        fontSize: "0.95rem"
      };

  const labelStyle: React.CSSProperties = {
    display: "block",
    fontSize: "0.8rem",
    fontWeight: 600,
    marginBottom: "0.35rem",
    color: isBone ? "#3c3531" : "rgba(255, 255, 255, 0.8)"
  };

  async function handleSubmit(e: SyntheticEvent<HTMLFormElement>) {
    e.preventDefault();
    const cleanName = name.trim();
    const cleanEmail = email.trim();
    if (cleanName.length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(cleanEmail)) {
      setStatus("error");
      setFeedback(copy.requiredError);
      return;
    }

    setStatus("submitting");
    setFeedback("");

    const tagPrefix = `[${selectedType.toUpperCase()}]`;
    const composedNotes = `${tagPrefix} ${notes.trim() || "(Sin detalle adicional)"}`;

    try {
      const res = await fetch("/api/project-submit/", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: cleanName,
          email: cleanEmail,
          company: company.trim(),
          role: role.trim(),
          notes: composedNotes,
          honeypot,
          idempotencyKey,
          sourcePage,
          attribution: readUtmAttribution()
        })
      });
      const data = (await res.json().catch(() => null)) as {
        ok?: boolean;
        referenceId?: string;
        message?: string;
      } | null;

      if (res.ok && data?.ok) {
        setStatus("success");
        setReferenceId(data.referenceId || null);
        trackProjectEvent("enix_project_submit_confirmed", { category: selectedType });
        setFeedback(
          data.message ||
            (lang === "en"
              ? "Your inquiry has been received by the ENIX Studio team."
              : "Tu solicitud fue recibida por el equipo de ENIX Studio.")
        );
      } else {
        setStatus("error");
        setFeedback(data?.message || copy.networkError);
      }
    } catch {
      setStatus("error");
      setFeedback(copy.networkError);
    }
  }

  if (status === "success") {
    return (
      <div
        role="status"
        style={{
          padding: "1.65rem",
          borderRadius: 14,
          border: isBone ? "1px solid rgba(19, 17, 16, 0.16)" : "1px solid rgba(110, 231, 183, 0.35)",
          background: isBone ? "#ffffff" : "rgba(16, 36, 28, 0.55)",
          color: isBone ? "#131110" : "#ecfdf5"
        }}
      >
        <span className="lc-mono-tag" style={{ color: isBone ? "#b92f0e" : "#6ee7b7" }}>
          {lang === "en" ? "INQUIRY RECEIVED" : "SOLICITUD REGISTRADA"}
          {referenceId ? ` · ${referenceId}` : ""}
        </span>
        <p style={{ marginTop: "0.75rem", fontSize: "1rem", lineHeight: 1.55 }}>{feedback}</p>

        <div
          style={{
            marginTop: "1.15rem",
            paddingTop: "1rem",
            borderTop: isBone ? "1px solid rgba(19, 17, 16, 0.12)" : "1px solid rgba(255, 255, 255, 0.14)",
            display: "grid",
            gap: "0.75rem",
            justifyItems: "start"
          }}
        >
          <p style={{ margin: 0, fontSize: "0.9rem", lineHeight: 1.5, opacity: 0.9 }}>
            {lang === "en"
              ? "Want to move faster? Book a 30-minute call directly on our calendar."
              : "¿Quieres adelantar? Agenda directamente una llamada de 30 minutos con el equipo."}
          </p>
          <a
            href={siteConfig.bookingUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="lc-btn-vermilion"
            style={{ textDecoration: "none" }}
          >
            <Calendar size={15} aria-hidden="true" />
            <span>{lang === "en" ? "Book 30-min call →" : "Agendar 30 minutos →"}</span>
          </a>
        </div>

        <p style={{ marginTop: "0.85rem", fontSize: "0.84rem", opacity: 0.76 }}>
          {lang === "en"
            ? "Direct channel: hello@enix.studio"
            : "Canal directo de respaldo: hello@enix.studio"}
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} noValidate style={{ display: "grid", gap: "1rem" }}>
      {/* Honeypot anti-spam */}
      <div style={{ position: "absolute", left: "-9999px", width: 1, height: 1, overflow: "hidden" }} aria-hidden="true">
        <label htmlFor={`hp-${sourcePage}`}>Website</label>
        <input
          id={`hp-${sourcePage}`}
          type="text"
          tabIndex={-1}
          autoComplete="off"
          value={honeypot}
          onChange={(e) => setHoneypot(e.target.value)}
        />
      </div>

      {allowTypeSelect && (
        <div>
          <label htmlFor={`inq-type-${sourcePage}`} style={labelStyle}>
            {copy.typeLabel}
          </label>
          <select
            id={`inq-type-${sourcePage}`}
            value={selectedType}
            onChange={(e) => setSelectedType(e.target.value as InquiryType)}
            style={inputStyle}
          >
            {(Object.keys(copy.types) as InquiryType[]).map((key) => (
              <option key={key} value={key} style={{ background: isBone ? "#fff" : "#121010", color: isBone ? "#131110" : "#fff" }}>
                {copy.types[key]}
              </option>
            ))}
          </select>
        </div>
      )}

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))", gap: "0.95rem" }}>
        <div>
          <label htmlFor={`inq-name-${sourcePage}`} style={labelStyle}>
            {copy.name} *
          </label>
          <input
            id={`inq-name-${sourcePage}`}
            type="text"
            required
            autoComplete="name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={lang === "en" ? "Alex Rivera" : "Camila Rojas"}
            style={inputStyle}
          />
        </div>
        <div>
          <label htmlFor={`inq-email-${sourcePage}`} style={labelStyle}>
            {copy.email} *
          </label>
          <input
            id={`inq-email-${sourcePage}`}
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="nombre@empresa.com"
            style={inputStyle}
          />
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))", gap: "0.95rem" }}>
        <div>
          <label htmlFor={`inq-company-${sourcePage}`} style={labelStyle}>
            {copy.company}
          </label>
          <input
            id={`inq-company-${sourcePage}`}
            type="text"
            autoComplete="organization"
            value={company}
            onChange={(e) => setCompany(e.target.value)}
            placeholder={lang === "en" ? "Organization name" : "Nombre de empresa o agencia"}
            style={inputStyle}
          />
        </div>
        <div>
          <label htmlFor={`inq-role-${sourcePage}`} style={labelStyle}>
            {copy.role}
          </label>
          <input
            id={`inq-role-${sourcePage}`}
            type="text"
            value={role}
            onChange={(e) => setRole(e.target.value)}
            placeholder={lang === "en" ? "CTO / Founder / Operations" : "Gerencia / Operaciones / Dirección"}
            style={inputStyle}
          />
        </div>
      </div>

      <div>
        <label htmlFor={`inq-notes-${sourcePage}`} style={labelStyle}>
          {copy.notes}
        </label>
        <textarea
          id={`inq-notes-${sourcePage}`}
          rows={4}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder={
            notesPlaceholder ||
            (lang === "en"
              ? "What system, product, rescue or growth challenge do you want to tackle?"
              : "Qué sistema, producto, rescate o desafío de crecimiento quieres resolver.")
          }
          style={{ ...inputStyle, resize: "vertical", minHeight: 110 }}
        />
      </div>

      {status === "error" && (
        <p
          role="alert"
          style={{
            margin: 0,
            padding: "0.75rem 0.95rem",
            borderRadius: 10,
            background: isBone ? "#fef2f2" : "rgba(232, 69, 30, 0.16)",
            border: "1px solid rgba(232, 69, 30, 0.45)",
            color: isBone ? "#991b1b" : "#fecaca",
            fontSize: "0.88rem"
          }}
        >
          {feedback}
        </p>
      )}

      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: "0.85rem" }}>
        <button
          type="submit"
          disabled={status === "submitting"}
          className={isBone ? "lc-btn-dark-on-bone" : "lc-btn-vermilion"}
          style={{ opacity: status === "submitting" ? 0.72 : 1 }}
        >
          {status === "submitting" ? copy.sending : submitLabel || copy.submit}
        </button>
        <span style={{ fontSize: "0.78rem", color: isBone ? "#574f4a" : "rgba(255,255,255,0.62)" }}>
          {lang === "en" ? "Or write directly to " : "O escribe directo a "}
          <a href="mailto:hello@enix.studio" style={{ color: isBone ? "#b92f0e" : "#f6bf9a", textDecoration: "underline" }}>
            hello@enix.studio
          </a>
        </span>
      </div>
    </form>
  );
}
