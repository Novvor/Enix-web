import { useEffect, useMemo, useRef, useState } from "react";
import { Calendar } from "lucide-react";
import { siteConfig } from "@/content/site";
import {
  MODALITY_BRANCH_CONFIG,
  advanceIntakeStep,
  createInitialIntakeState,
  getStepProgressPercent,
  jumpToEditStep,
  retreatIntakeStep,
  validateCurrentStep,
  type IntakeDraftState,
  type IntakeStepId
} from "@/lib/partners/intake-machine";
import type { PartnerModality } from "@/lib/partners/schema";

interface Props {
  lang?: "es" | "en";
  sourcePage?: string;
}

const MODALITY_CARDS: Record<
  "es" | "en",
  Array<{ id: PartnerModality; label: string; desc: string }>
> = {
  es: [
    {
      id: "agency",
      label: "Agency Partner",
      desc: "Desarrollo marca blanca e ingeniería bajo demanda para tus clientes."
    },
    {
      id: "technology",
      label: "Technology Partner",
      desc: "Integración de APIs, MCP, software, IA y soluciones complementarias."
    },
    {
      id: "solution",
      label: "Solution Partner",
      desc: "Comercialización e implementación conjunta de soluciones empresariales."
    },
    {
      id: "referral",
      label: "Referral Partner",
      desc: "Identificación y derivación de oportunidades comerciales de tu red."
    }
  ],
  en: [
    {
      id: "agency",
      label: "Agency Partner",
      desc: "White-label engineering and on-demand delivery for your clients."
    },
    {
      id: "technology",
      label: "Technology Partner",
      desc: "API/MCP integrations, software, AI and complementary solutions."
    },
    {
      id: "solution",
      label: "Solution Partner",
      desc: "Joint positioning and implementation of enterprise solutions."
    },
    {
      id: "referral",
      label: "Referral Partner",
      desc: "Identifying and introducing commercial opportunities from your network."
    }
  ]
};

function makeIdempotencyKey(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `partner_${crypto.randomUUID()}`;
  }
  return `partner_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

export default function StevePartnerIntake({ lang = "es", sourcePage = "/partners/" }: Props) {
  const [state, setState] = useState<IntakeDraftState>(() => createInitialIntakeState());
  const [stepError, setStepError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [honeypot, setHoneypot] = useState("");
  const idempotencyKeyRef = useRef<string>(makeIdempotencyKey());

  // Listen for modality selection from PartnerModalityExplorer above
  useEffect(() => {
    const onSelectModality = (evt: Event) => {
      const detail = (evt as CustomEvent<{ modality?: PartnerModality }>).detail;
      if (!detail?.modality) return;
      setState((prev) => {
        if (prev.step === "submitted") return prev;
        return {
          ...prev,
          modality: detail.modality!,
          step: prev.step === "modality" ? "identity" : prev.step
        };
      });
      setStepError(null);
    };
    window.addEventListener("enix:partner-select-modality", onSelectModality);
    return () => window.removeEventListener("enix:partner-select-modality", onSelectModality);
  }, []);

  const progress = getStepProgressPercent(state.step);
  const branch = state.modality ? MODALITY_BRANCH_CONFIG[state.modality] : MODALITY_BRANCH_CONFIG.agency;
  const modalityLabel = useMemo(() => {
    const found = MODALITY_CARDS[lang].find((c) => c.id === state.modality);
    return found ? found.label : "";
  }, [lang, state.modality]);

  const handleNext = () => {
    const err = validateCurrentStep(state, lang);
    if (err) {
      setStepError(err);
      return;
    }
    setStepError(null);
    setState((prev) => advanceIntakeStep(prev));
  };

  const handleBack = () => {
    setStepError(null);
    setSubmitError(null);
    setState((prev) => retreatIntakeStep(prev));
  };

  const handleJump = (target: IntakeStepId) => {
    setStepError(null);
    setSubmitError(null);
    setState((prev) => jumpToEditStep(prev, target));
  };

  const toggleCapability = (cap: string) => {
    setStepError(null);
    setState((prev) => {
      const exists = prev.capabilities.includes(cap);
      return {
        ...prev,
        capabilities: exists
          ? prev.capabilities.filter((c) => c !== cap)
          : [...prev.capabilities, cap]
      };
    });
  };

  const handleSubmitApplication = async () => {
    const err = validateCurrentStep(state, lang);
    if (err) {
      setStepError(err);
      return;
    }
    if (submitting) return;
    setStepError(null);
    setSubmitError(null);
    setSubmitting(true);

    try {
      const res = await fetch("/api/partner-apply/", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json"
        },
        body: JSON.stringify({
          modality: state.modality,
          contactName: state.contactName,
          company: state.company,
          email: state.email,
          phone: state.phone || undefined,
          website: state.website || undefined,
          country: state.country,
          specialization: state.specialization,
          capabilities: state.capabilities,
          collaborationType: state.collaborationType,
          currentOpportunities: state.currentOpportunities || undefined,
          additionalNotes: state.additionalNotes || undefined,
          consent: state.consent,
          sourcePage,
          lang,
          honeypot,
          idempotencyKey: idempotencyKeyRef.current
        })
      });

      const data = (await res.json().catch(() => null)) as {
        ok?: boolean;
        referenceId?: string;
        message?: string;
      } | null;

      if (!res.ok || !data?.ok || !data.referenceId) {
        setSubmitError(
          data?.message ||
            (lang === "en"
              ? "We could not confirm receipt right now. Your answers are preserved so you can retry safely."
              : "No pudimos confirmar la recepción en este momento. Tus respuestas siguen intactas para reintentar.")
        );
        return;
      }

      setState((prev) => ({
        ...prev,
        step: "submitted",
        referenceId: data.referenceId || null
      }));
    } catch {
      setSubmitError(
        lang === "en"
          ? "Connection issue while submitting. Your answers are preserved — please retry."
          : "Hubo un problema de conexión al enviar. Tus respuestas se conservan para reintentar."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const promptByStep: Record<IntakeStepId, string> = {
    modality:
      lang === "en"
        ? "Hi, I'm Steve. Let's structure your partner application in a few quick steps. Which collaboration modality fits you best?"
        : "Hola, soy Steve. Estructuremos tu solicitud de partnership en pocos pasos. ¿Qué modalidad de colaboración encaja mejor contigo?",
    identity:
      lang === "en"
        ? `Great — ${modalityLabel}. Who will be our primary contact, which company or practice do you represent, and where are you based?`
        : `Perfecto — ${modalityLabel}. ¿Quién será el contacto principal, qué empresa o práctica representas y desde qué país operan?`,
    contact:
      lang === "en"
        ? "How should our partnerships team reach you? Phone and website are optional."
        : "¿Cómo te contacta nuestro equipo de alianzas? El teléfono y el sitio web son opcionales.",
    specialization: branch.specializationPrompt[lang],
    capabilities: branch.capabilitiesPrompt[lang],
    collaborationType: branch.collaborationPrompt[lang],
    context:
      lang === "en"
        ? "Do you already have an active opportunity or anything else we should know? Both fields are optional."
        : "¿Tienes ya alguna oportunidad en curso o algún comentario adicional que debamos considerar? Ambos campos son opcionales.",
    review:
      lang === "en"
        ? "Review your application summary below. You can edit any section before submitting."
        : "Revisa el resumen de tu solicitud antes de enviarla. Puedes editar cualquier paso si deseas ajustar algo.",
    submitted:
      lang === "en"
        ? "Application received. Our team will evaluate your profile and reach out directly."
        : "Solicitud recibida. Nuestro equipo evaluará tu perfil y te contactará directamente."
  };

  const rawSummaryRows: Array<{ step: IntakeStepId; label: string; value: string }> = [
    {
      step: "modality",
      label: lang === "en" ? "Modality" : "Modalidad",
      value: modalityLabel
    },
    {
      step: "identity",
      label: lang === "en" ? "Contact & Company" : "Contacto y empresa",
      value: [state.contactName, state.company, state.country].filter(Boolean).join(" · ")
    },
    {
      step: "contact",
      label: lang === "en" ? "Email / Web" : "Correo / Web",
      value: [state.email, state.phone, state.website].filter(Boolean).join(" · ")
    },
    {
      step: "specialization",
      label: lang === "en" ? "Specialization" : "Especialización",
      value: state.specialization
    },
    {
      step: "capabilities",
      label: lang === "en" ? "Capabilities" : "Capacidades",
      value: state.capabilities.join(", ")
    },
    {
      step: "collaborationType",
      label: lang === "en" ? "Collaboration" : "Colaboración",
      value: state.collaborationType
    },
    {
      step: "context",
      label: lang === "en" ? "Opportunities / Notes" : "Oportunidades / Notas",
      value: [state.currentOpportunities, state.additionalNotes].filter(Boolean).join(" — ")
    }
  ];
  const summaryRows = rawSummaryRows.filter((r) => Boolean(r.value));

  const inputStyle: React.CSSProperties = {
    width: "100%",
    padding: "0.9rem 0.25rem",
    borderRadius: "0px",
    border: "none",
    borderBottom: "1px solid rgba(255, 255, 255, 0.22)",
    background: "transparent",
    color: "#FFFFFF",
    fontSize: "1rem",
    outline: "none",
    boxSizing: "border-box"
  };

  return (
    <div
      style={{
        display: "grid",
        gridTemplateColumns: "minmax(0, 1.35fr) minmax(0, 0.65fr)",
        gap: "clamp(2rem, 4.5vw, 4rem)",
        alignItems: "start",
        borderTop: "1px solid rgba(255, 255, 255, 0.14)",
        paddingTop: "2.25rem"
      }}
      className="pt-intake-grid"
    >
      {/* Main Conversational Onboarding Stage */}
      <div style={{ display: "grid", gap: "1.75rem" }}>
        {/* Understated Editorial Header + Hairline Progress */}
        <div style={{ display: "grid", gap: "0.75rem" }}>
          <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", gap: "1rem" }}>
            <strong style={{ fontFamily: "var(--font-display)", fontSize: "1.12rem", fontWeight: 500, color: "#fff", letterSpacing: "-0.015em" }}>
              Steve
            </strong>
            <span style={{ fontSize: "0.76rem", color: "rgba(255,255,255,0.5)", letterSpacing: "0.08em", textTransform: "uppercase" }}>
              {progress}%
            </span>
          </div>
          <div
            role="progressbar"
            aria-valuenow={progress}
            aria-valuemin={0}
            aria-valuemax={100}
            style={{ height: 2, background: "rgba(255,255,255,0.1)", width: "100%" }}
          >
            <div
              style={{
                height: "100%",
                width: `${progress}%`,
                background: "#e8451e",
                transition: "width 240ms ease"
              }}
            />
          </div>
        </div>

        {/* Body */}
        <div style={{ display: "grid", gap: "1.5rem" }}>
          {/* Hidden anti-spam honeypot */}
          <input
            type="text"
            tabIndex={-1}
            autoComplete="off"
            aria-hidden="true"
            value={honeypot}
            onChange={(e) => setHoneypot(e.target.value)}
            style={{ position: "absolute", left: "-9999px", width: 1, height: 1, opacity: 0 }}
          />

          {/* Steve Editorial Prompt */}
          <p
            style={{
              margin: 0,
              fontFamily: "var(--font-display)",
              fontSize: "clamp(1.25rem, 2.2vw, 1.65rem)",
              lineHeight: 1.35,
              letterSpacing: "-0.02em",
              color: "#ffffff",
              fontWeight: 400
            }}
          >
            {promptByStep[state.step]}
          </p>

          {/* STEP 1: Modality */}
          {state.step === "modality" && (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 220px), 1fr))", gap: "0.75rem" }}>
              {MODALITY_CARDS[lang].map((card) => {
                const selected = state.modality === card.id;
                return (
                  <button
                    key={card.id}
                    type="button"
                    onClick={() => {
                      setStepError(null);
                      setState((prev) => ({
                        ...prev,
                        modality: card.id,
                        step: prev.returnToReviewAfterEdit ? "review" : "identity",
                        returnToReviewAfterEdit: false
                      }));
                    }}
                    style={{
                      textAlign: "left",
                      padding: "1rem 1.1rem",
                      borderRadius: "12px",
                      border: selected ? "1px solid #e8451e" : "1px solid rgba(255,255,255,0.14)",
                      background: selected ? "rgba(232, 69, 30, 0.18)" : "rgba(255,255,255,0.03)",
                      color: "#fff",
                      cursor: "pointer"
                    }}
                  >
                    <strong style={{ display: "block", fontSize: "0.98rem", marginBottom: "0.28rem" }}>
                      {card.label}
                    </strong>
                    <span style={{ fontSize: "0.82rem", color: "rgba(255,255,255,0.7)", lineHeight: 1.45 }}>
                      {card.desc}
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          {/* STEP 2: Identity */}
          {state.step === "identity" && (
            <div style={{ display: "grid", gap: "0.85rem" }}>
              <label style={{ display: "grid", gap: "0.35rem", fontSize: "0.84rem", color: "rgba(255,255,255,0.78)" }}>
                <span>{lang === "en" ? "Contact name *" : "Nombre del contacto *"}</span>
                <input
                  type="text"
                  value={state.contactName}
                  onChange={(e) => setState((prev) => ({ ...prev, contactName: e.target.value }))}
                  placeholder={lang === "en" ? "Your full name" : "Tu nombre y apellido"}
                  style={inputStyle}
                />
              </label>
              <label style={{ display: "grid", gap: "0.35rem", fontSize: "0.84rem", color: "rgba(255,255,255,0.78)" }}>
                <span>{lang === "en" ? "Company / Agency / Practice *" : "Empresa / Agencia / Práctica *"}</span>
                <input
                  type="text"
                  value={state.company}
                  onChange={(e) => setState((prev) => ({ ...prev, company: e.target.value }))}
                  placeholder={lang === "en" ? "Company or independent practice" : "Nombre de tu empresa o práctica"}
                  style={inputStyle}
                />
              </label>
              <label style={{ display: "grid", gap: "0.35rem", fontSize: "0.84rem", color: "rgba(255,255,255,0.78)" }}>
                <span>{lang === "en" ? "Country *" : "País *"}</span>
                <input
                  type="text"
                  value={state.country}
                  onChange={(e) => setState((prev) => ({ ...prev, country: e.target.value }))}
                  placeholder={lang === "en" ? "e.g. United States, Spain, Mexico, Chile" : "Ej: Chile, México, España, Estados Unidos"}
                  style={inputStyle}
                />
              </label>
            </div>
          )}

          {/* STEP 3: Contact */}
          {state.step === "contact" && (
            <div style={{ display: "grid", gap: "0.85rem" }}>
              <label style={{ display: "grid", gap: "0.35rem", fontSize: "0.84rem", color: "rgba(255,255,255,0.78)" }}>
                <span>{lang === "en" ? "Professional email *" : "Correo profesional *"}</span>
                <input
                  type="email"
                  value={state.email}
                  onChange={(e) => setState((prev) => ({ ...prev, email: e.target.value }))}
                  placeholder="nombre@empresa.com"
                  style={inputStyle}
                />
              </label>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 200px), 1fr))", gap: "0.85rem" }}>
                <label style={{ display: "grid", gap: "0.35rem", fontSize: "0.84rem", color: "rgba(255,255,255,0.78)" }}>
                  <span>{lang === "en" ? "Phone (optional)" : "Teléfono (opcional)"}</span>
                  <input
                    type="tel"
                    value={state.phone}
                    onChange={(e) => setState((prev) => ({ ...prev, phone: e.target.value }))}
                    placeholder="+1 / +34 / +56..."
                    style={inputStyle}
                  />
                </label>
                <label style={{ display: "grid", gap: "0.35rem", fontSize: "0.84rem", color: "rgba(255,255,255,0.78)" }}>
                  <span>{lang === "en" ? "Website (optional)" : "Sitio web (opcional)"}</span>
                  <input
                    type="text"
                    value={state.website}
                    onChange={(e) => setState((prev) => ({ ...prev, website: e.target.value }))}
                    placeholder="https://empresa.com"
                    style={inputStyle}
                  />
                </label>
              </div>
            </div>
          )}

          {/* STEP 4: Specialization (adaptive per modality) */}
          {state.step === "specialization" && (
            <div style={{ display: "grid", gap: "0.95rem" }}>
              <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem" }}>
                {branch.specializationOptions[lang].map((opt) => {
                  const selected = state.specialization === opt;
                  return (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => {
                        setStepError(null);
                        setState((prev) => ({ ...prev, specialization: opt }));
                      }}
                      style={{
                        padding: "0.55rem 0.9rem",
                        borderRadius: "999px",
                        border: selected ? "1px solid #e8451e" : "1px solid rgba(255,255,255,0.16)",
                        background: selected ? "rgba(232, 69, 30, 0.22)" : "rgba(255,255,255,0.03)",
                        color: "#fff",
                        fontSize: "0.84rem",
                        cursor: "pointer"
                      }}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>
              <input
                type="text"
                value={state.specialization}
                onChange={(e) => setState((prev) => ({ ...prev, specialization: e.target.value }))}
                placeholder={lang === "en" ? "Or write your specialization..." : "O escribe tu especialización..."}
                style={inputStyle}
              />
            </div>
          )}

          {/* STEP 5: Capabilities (multi-select adapted to modality) */}
          {state.step === "capabilities" && (
            <div style={{ display: "flex", flexWrap: "wrap", gap: "0.55rem" }}>
              {branch.recommendedCapabilities.map((cap) => {
                const selected = state.capabilities.includes(cap);
                return (
                  <button
                    key={cap}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => toggleCapability(cap)}
                    style={{
                      padding: "0.6rem 0.95rem",
                      borderRadius: "999px",
                      border: selected ? "1px solid #e8451e" : "1px solid rgba(255,255,255,0.16)",
                      background: selected ? "rgba(232, 69, 30, 0.24)" : "rgba(255,255,255,0.03)",
                      color: "#fff",
                      fontSize: "0.85rem",
                      fontWeight: selected ? 600 : 400,
                      cursor: "pointer"
                    }}
                  >
                    {selected ? "✓ " : "+ "}
                    {cap}
                  </button>
                );
              })}
            </div>
          )}

          {/* STEP 6: Collaboration Type (adaptive per modality) */}
          {state.step === "collaborationType" && (
            <div style={{ display: "grid", gap: "0.95rem" }}>
              <div style={{ display: "grid", gap: "0.55rem" }}>
                {branch.collaborationOptions[lang].map((opt) => {
                  const selected = state.collaborationType === opt;
                  return (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => {
                        setStepError(null);
                        setState((prev) => ({ ...prev, collaborationType: opt }));
                      }}
                      style={{
                        textAlign: "left",
                        padding: "0.78rem 1rem",
                        borderRadius: "10px",
                        border: selected ? "1px solid #e8451e" : "1px solid rgba(255,255,255,0.14)",
                        background: selected ? "rgba(232, 69, 30, 0.2)" : "rgba(255,255,255,0.03)",
                        color: "#fff",
                        fontSize: "0.9rem",
                        cursor: "pointer"
                      }}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>
              <input
                type="text"
                value={state.collaborationType}
                onChange={(e) => setState((prev) => ({ ...prev, collaborationType: e.target.value }))}
                placeholder={lang === "en" ? "Or specify another format..." : "O especifica otro formato de colaboración..."}
                style={inputStyle}
              />
            </div>
          )}

          {/* STEP 7: Optional Opportunities & Notes */}
          {state.step === "context" && (
            <div style={{ display: "grid", gap: "0.9rem" }}>
              <label style={{ display: "grid", gap: "0.35rem", fontSize: "0.84rem", color: "rgba(255,255,255,0.78)" }}>
                <span>{lang === "en" ? "Current opportunities (optional)" : "Oportunidades actuales (opcional)"}</span>
                <textarea
                  rows={3}
                  value={state.currentOpportunities}
                  onChange={(e) => setState((prev) => ({ ...prev, currentOpportunities: e.target.value }))}
                  placeholder={branch.opportunitiesHint[lang]}
                  style={{ ...inputStyle, resize: "vertical" }}
                />
              </label>
              <label style={{ display: "grid", gap: "0.35rem", fontSize: "0.84rem", color: "rgba(255,255,255,0.78)" }}>
                <span>{lang === "en" ? "Additional comments (optional)" : "Comentarios adicionales (opcional)"}</span>
                <textarea
                  rows={2}
                  value={state.additionalNotes}
                  onChange={(e) => setState((prev) => ({ ...prev, additionalNotes: e.target.value }))}
                  placeholder={lang === "en" ? "Timeline, regions, preferred stack or questions..." : "Plazos, mercados, stack o preguntas clave..."}
                  style={{ ...inputStyle, resize: "vertical" }}
                />
              </label>
            </div>
          )}

          {/* STEP 8: Final Review + Consent */}
          {state.step === "review" && (
            <div style={{ display: "grid", gap: "1rem" }}>
              <div
                style={{
                  borderRadius: "12px",
                  border: "1px solid rgba(255,255,255,0.12)",
                  background: "rgba(255,255,255,0.025)",
                  padding: "1rem 1.15rem",
                  display: "grid",
                  gap: "0.7rem"
                }}
              >
                {summaryRows.map((row) => (
                  <div
                    key={row.step}
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "flex-start",
                      gap: "1rem",
                      paddingBottom: "0.55rem",
                      borderBottom: "1px solid rgba(255,255,255,0.07)"
                    }}
                  >
                    <div>
                      <span style={{ display: "block", fontSize: "0.72rem", color: "rgba(255,255,255,0.54)", textTransform: "uppercase", letterSpacing: "0.06em" }}>
                        {row.label}
                      </span>
                      <span style={{ fontSize: "0.9rem", color: "#fff" }}>{row.value}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleJump(row.step)}
                      style={{
                        background: "transparent",
                        border: "none",
                        color: "#f6bf9a",
                        fontSize: "0.78rem",
                        textDecoration: "underline",
                        cursor: "pointer",
                        flexShrink: 0
                      }}
                    >
                      {lang === "en" ? "Edit" : "Editar"}
                    </button>
                  </div>
                ))}
              </div>

              <label
                style={{
                  display: "flex",
                  alignItems: "flex-start",
                  gap: "0.65rem",
                  fontSize: "0.84rem",
                  color: "rgba(255,255,255,0.82)",
                  lineHeight: 1.5,
                  cursor: "pointer"
                }}
              >
                <input
                  type="checkbox"
                  checked={state.consent}
                  onChange={(e) => {
                    setStepError(null);
                    setState((prev) => ({ ...prev, consent: e.target.checked }));
                  }}
                  style={{ marginTop: "0.2rem", accentColor: "#e8451e" }}
                />
                <span>
                  {lang === "en"
                    ? "I consent to ENIX processing this application to evaluate a potential collaboration. Submitting this request does not imply automatic approval."
                    : "Autorizo a ENIX a tratar esta solicitud para evaluar una posible colaboración. Enviar esta solicitud no implica aprobación automática ni exclusividad."}
                </span>
              </label>
            </div>
          )}

          {/* STEP 9: Confirmed Submission */}
          {state.step === "submitted" && (
            <div
              role="status"
              style={{
                padding: "1.25rem",
                borderRadius: "14px",
                background: "rgba(16, 185, 129, 0.14)",
                border: "1px solid rgba(110, 231, 183, 0.45)",
                color: "#ecfdf5",
                display: "grid",
                gap: "0.55rem"
              }}
            >
              <strong style={{ fontSize: "1.05rem" }}>
                {lang === "en" ? "Partner application received" : "Solicitud de colaboración recibida"}
              </strong>
              <p style={{ margin: 0, fontSize: "0.92rem", lineHeight: 1.55 }}>
                {lang === "en"
                  ? `Reference ${state.referenceId}. Our team will review your profile (${modalityLabel}) and respond to ${state.email}.`
                  : `Referencia ${state.referenceId}. Nuestro equipo revisará tu perfil (${modalityLabel}) y te responderá a ${state.email}.`}
              </p>
              <div style={{ marginTop: "0.45rem" }}>
                <a
                  href={siteConfig.bookingUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="lc-btn-vermilion"
                  style={{ textDecoration: "none" }}
                >
                  <Calendar size={15} aria-hidden="true" />
                  <span>{lang === "en" ? "Book 30-min intro call →" : "Agendar llamada de 30 min →"}</span>
                </a>
              </div>
            </div>
          )}

          {/* Validation / Submission Error */}
          {(stepError || submitError) && (
            <p role="alert" style={{ margin: 0, fontSize: "0.86rem", color: "#ff9b8a", lineHeight: 1.45 }}>
              {stepError || submitError}
            </p>
          )}

          {/* Navigation Footer */}
          {state.step !== "submitted" && (
            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                alignItems: "center",
                justifyContent: "space-between",
                gap: "0.75rem",
                paddingTop: "0.85rem",
                borderTop: "1px solid rgba(255,255,255,0.1)"
              }}
            >
              {state.step !== "modality" ? (
                <button
                  type="button"
                  onClick={handleBack}
                  style={{
                    padding: "0.62rem 1.05rem",
                    borderRadius: "999px",
                    border: "1px solid rgba(255,255,255,0.2)",
                    background: "transparent",
                    color: "#fff",
                    fontSize: "0.86rem",
                    cursor: "pointer"
                  }}
                >
                  ← {lang === "en" ? "Back" : "Atrás"}
                </button>
              ) : (
                <span style={{ fontSize: "0.78rem", color: "rgba(255,255,255,0.52)" }}>
                  {lang === "en" ? "Guided deterministic onboarding" : "Guía estructurada de incorporación"}
                </span>
              )}

              {state.step === "review" ? (
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => void handleSubmitApplication()}
                  className="lc-btn-vermilion"
                  style={{ opacity: submitting ? 0.65 : 1 }}
                >
                  {submitting
                    ? lang === "en"
                      ? "Sending application..."
                      : "Enviando solicitud..."
                    : lang === "en"
                      ? "Submit partner application →"
                      : "Solicitar colaboración →"}
                </button>
              ) : state.step !== "modality" ? (
                <button type="button" onClick={handleNext} className="lc-btn-vermilion">
                  {state.returnToReviewAfterEdit
                    ? lang === "en"
                      ? "Save & return to review →"
                      : "Guardar y volver al resumen →"
                    : lang === "en"
                      ? "Continue →"
                      : "Continuar →"}
                </button>
              ) : null}
            </div>
          )}
        </div>
      </div>

      {/* Quiet Editorial Summary Column */}
      <aside
        aria-label={lang === "en" ? "Application summary" : "Resumen de solicitud"}
        style={{
          borderLeft: "1px solid rgba(255,255,255,0.12)",
          paddingLeft: "clamp(1.25rem, 2.5vw, 2rem)",
          display: "grid",
          gap: "1rem"
        }}
      >
        <div>
          <span className="lc-mono-tag" style={{ fontSize: "0.68rem" }}>
            {lang === "en" ? "APPLICATION PROFILE" : "FICHA DE PARTNERSHIP"}
          </span>
          <h3 style={{ fontFamily: "var(--font-display)", fontSize: "1.2rem", margin: "0.4rem 0 0", color: "#fff" }}>
            {lang === "en" ? "Your collaboration summary" : "Resumen de tu solicitud"}
          </h3>
        </div>

        {summaryRows.length === 0 ? (
          <p style={{ margin: 0, fontSize: "0.86rem", color: "rgba(255,255,255,0.58)", lineHeight: 1.55 }}>
            {lang === "en"
              ? "Select a collaboration modality to start building your partner profile. You can go back or edit any answer at any time."
              : "Selecciona una modalidad para empezar a completar tu perfil de partner. Puedes volver atrás o editar cualquier respuesta en cualquier momento."}
          </p>
        ) : (
          <div style={{ display: "grid", gap: "0.7rem" }}>
            {summaryRows.map((row) => (
              <div
                key={row.step}
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  gap: "0.75rem",
                  paddingBottom: "0.6rem",
                  borderBottom: "1px solid rgba(255,255,255,0.08)"
                }}
              >
                <div style={{ minWidth: 0 }}>
                  <span style={{ display: "block", fontSize: "0.7rem", color: "rgba(255,255,255,0.5)", textTransform: "uppercase" }}>
                    {row.label}
                  </span>
                  <span style={{ fontSize: "0.86rem", color: "rgba(255,255,255,0.9)", wordBreak: "break-word" }}>
                    {row.value}
                  </span>
                </div>
                {state.step !== "submitted" && (
                  <button
                    type="button"
                    onClick={() => handleJump(row.step)}
                    style={{
                      background: "transparent",
                      border: "none",
                      color: "#f6bf9a",
                      fontSize: "0.74rem",
                      cursor: "pointer",
                      flexShrink: 0
                    }}
                  >
                    {lang === "en" ? "Edit" : "Editar"}
                  </button>
                )}
              </div>
            ))}
          </div>
        )}

        <p style={{ margin: 0, fontSize: "0.76rem", color: "rgba(255,255,255,0.5)", lineHeight: 1.5 }}>
          {lang === "en"
            ? "Your details stay in memory while completing this flow and are only transmitted when you confirm submission."
            : "Tus datos se mantienen solo en memoria durante este recorrido y se envían únicamente al confirmar la solicitud."}
        </p>
      </aside>
    </div>
  );
}
