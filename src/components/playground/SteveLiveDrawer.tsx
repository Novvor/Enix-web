import { useEffect, useRef, useState } from "react";
import { EnixMascotAnimatedSvg } from "@/components/mascot/EnixMascotAnimatedSvg";
import { ENIX_MOOD, type ENIXMood } from "@/components/mascot/ENIXMascot";
import QuickReplyPanel from "@/components/assistant/QuickReplyPanel";
import "@/components/assistant/assistant.css";
import {
  declineInlineContact,
  getOrInitDraft,
  isValidClientEmail,
  makeRequestId,
  sendCommercialMessage,
  submitInlineContact
} from "@/lib/project/assistant-client";
import { subscribeDraftChanges } from "@/lib/project/storage";
import type { ProjectDraft } from "@/lib/project/schema";

interface Props {
  theme: "living" | "editorial" | "studio";
  initialOpen?: boolean;
  embedded?: boolean;
  pageId: string;
  triggerLabel?: string;
  lang?: "es" | "en";
}

const UI = {
  es: {
    starters: [
      "Quiero desarrollar software o una app a medida",
      "Necesito una web + captación de clientes (Growth)",
      "Soy agencia y busco ingeniería marca blanca (Partners)",
      "Quiero hablar directo con alguien del equipo"
    ],
    intro: "Cuéntame qué quieres construir, rescatar o hacer crecer y te propongo un punto de partida concreto. Si prefieres que te escriba alguien del equipo, solo dímelo y te pido tus datos aquí mismo.",
    hello: "Hola, soy",
    thinking: "Steve está pensando...",
    activeAi: "Asesor comercial activo",
    idleSub: "Cuéntame tu proyecto o pídeme conectarte con el equipo",
    keepChat: "Seguir en el chat",
    leaveData: "Dejar mis datos",
    viewBrief: "Ver ficha →",
    closeAria: "Cerrar asistente Steve",
    sentTitle: "Mensaje enviado al equipo de ENIX.",
    sentFallback: (ref: string) => `Recibimos tu solicitud${ref ? ` (Ref. ${ref})` : ""} junto al resumen de esta conversación.`,
    connectTitle: "Te conecto con el equipo de ENIX",
    connectSub: "Déjame tus datos y les envío tu mensaje junto al resumen de lo que conversamos directo a nuestro correo.",
    name: "Tu nombre",
    email: "Tu correo electrónico *",
    emailAria: "Tu correo electrónico",
    note: "¿Algún detalle adicional o plazo? (opcional)",
    noteAria: "Detalle adicional opcional",
    sending: "Enviando...",
    sendTeam: "Enviar al equipo de ENIX →",
    keepTalking: "Seguir conversando",
    placeholder: "Escríbele a Steve tu idea o pide hablar con el equipo...",
    inputAria: "Escribe tu mensaje para Steve",
    send: "Enviar",
    signature: "Steve · ENIX Studio · Próxima integración con NOVVOR Messaging",
    architecture: "Arquitectura →",
    invalidEmail: "Ingresa un correo electrónico válido para poder escribirte.",
    sendError: "No pudimos procesar el mensaje. Intenta de nuevo o escríbenos a hello@enix.studio.",
    submitError: "No pudimos confirmar el envío en este entorno. Puedes escribirnos directamente a hello@enix.studio.",
    submitOk: (name: string, ref: string) => `Listo${name ? `, ${name}` : ""}. Enviamos tu mensaje y el resumen al correo del equipo de ENIX${ref ? ` (Ref. ${ref})` : ""}.`,
    trigger: "Hablar con Steve"
  },
  en: {
    starters: [
      "I want to build custom software or an app",
      "I need a website + client acquisition (Growth)",
      "I'm an agency looking for white-label engineering (Partners)",
      "I'd like to talk directly to someone on the team"
    ],
    intro: "Tell me what you want to build, rescue or grow and I'll propose a concrete starting point. If you'd rather hear from someone on the team, just say so and I'll take your details right here.",
    hello: "Hi, I'm",
    thinking: "Steve is thinking...",
    activeAi: "Commercial advisor active",
    idleSub: "Tell me about your project or ask me to connect you with the team",
    keepChat: "Back to chat",
    leaveData: "Leave my details",
    viewBrief: "View brief →",
    closeAria: "Close Steve assistant",
    sentTitle: "Message sent to the ENIX team.",
    sentFallback: (ref: string) => `We received your request${ref ? ` (Ref. ${ref})` : ""} along with a summary of this conversation.`,
    connectTitle: "Let me connect you with the ENIX team",
    connectSub: "Leave your details and I'll send your message plus a summary of our conversation straight to our inbox.",
    name: "Your name",
    email: "Your email *",
    emailAria: "Your email",
    note: "Any extra detail or timeline? (optional)",
    noteAria: "Optional extra detail",
    sending: "Sending...",
    sendTeam: "Send to the ENIX team →",
    keepTalking: "Keep talking",
    placeholder: "Tell Steve your idea or ask to talk to the team...",
    inputAria: "Write your message to Steve",
    send: "Send",
    signature: "Steve · ENIX Studio · Upcoming NOVVOR Messaging integration",
    architecture: "Architecture →",
    invalidEmail: "Please enter a valid email so we can reply.",
    sendError: "We couldn't process your message. Try again or email hello@enix.studio.",
    submitError: "We couldn't confirm delivery in this environment. You can email us directly at hello@enix.studio.",
    submitOk: (name: string, ref: string) => `Done${name ? `, ${name}` : ""}. We sent your message and summary to the ENIX team${ref ? ` (Ref. ${ref})` : ""}.`,
    trigger: "Talk to Steve"
  }
} as const;

/**
 * Steve — Predominant, unified commercial assistant.
 * Guides the visitor naturally AND seamlessly collects name, email, and message
 * right inside the chat whenever the visitor asks to speak with the team or wants a quote.
 */
export default function SteveLiveDrawer({
  theme,
  initialOpen = false,
  embedded = false,
  pageId,
  triggerLabel,
  lang = "es"
}: Props) {
  const ui = UI[lang];
  const STARTERS = ui.starters;
  const [open, setOpen] = useState(initialOpen || embedded);
  const [draft, setDraft] = useState<ProjectDraft | null>(null);
  const [input, setInput] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [pendingText, setPendingText] = useState<string | null>(null);
  const [mode, setMode] = useState<"ai" | "guided" | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Seamless in-chat handoff fields (when Steve offers to send data to ENIX email)
  const [contactName, setContactName] = useState("");
  const [contactEmail, setContactEmail] = useState("");
  const [contactNote, setContactNote] = useState("");
  const [contactSubmitting, setContactSubmitting] = useState(false);
  const [contactFeedback, setContactFeedback] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const [forceHandoff, setForceHandoff] = useState(false);

  const scrollRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const idemKeyRef = useRef<string>(makeRequestId());

  useEffect(() => {
    const initial = getOrInitDraft();
    setDraft(initial);
    if (initial.leadCapture?.capturedEmail) {
      setContactEmail(initial.leadCapture.capturedEmail);
    }
    return subscribeDraftChanges((next) => {
      const updated = next || getOrInitDraft();
      setDraft(updated);
      if (updated.leadCapture?.capturedEmail) {
        setContactEmail((prev) => prev || updated.leadCapture?.capturedEmail || "");
      }
    });
  }, []);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [draft?.messages.length, pendingText, isSending, open, forceHandoff, contactFeedback]);

  const sendMessage = async (rawText: string) => {
    const text = rawText.trim();
    if (!text || isSending) return;
    const currentDraft = draft || getOrInitDraft();
    setError(null);
    setInput("");
    setPendingText(text);
    setIsSending(true);
    try {
      const res = await sendCommercialMessage({
        text,
        pageId,
        currentDraft,
        requestId: makeRequestId()
      });
      setDraft(res.draft);
      const lastMode = res.draft.messages[res.draft.messages.length - 1]?.mode;
      setMode(lastMode === "ai" ? "ai" : "guided");
      if (/(hablar con (un |una )?(humano|persona|alguien|el equipo|equipo|asesor|ejecutivo)|que me contacten|dejar mis datos|quiero cotizar|quiero contratar)/i.test(text)) {
        setForceHandoff(true);
      }
    } catch {
      setError(ui.sendError);
    } finally {
      setPendingText(null);
      setIsSending(false);
    }
  };

  const handleSubmit = (e: React.SyntheticEvent<HTMLFormElement>) => {
    e.preventDefault();
    void sendMessage(input);
  };

  const handleHandoffSubmit = async (e: React.SyntheticEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!draft || contactSubmitting) return;
    const cleanEmail = contactEmail.trim();
    if (!isValidClientEmail(cleanEmail)) {
      setContactFeedback({ type: "err", text: ui.invalidEmail });
      return;
    }

    setContactSubmitting(true);
    setContactFeedback(null);

    // Enrich brief cleanly with optional name/note before calling verified submitInlineContact
    const enrichedDraft: ProjectDraft = {
      ...draft,
      brief: {
        ...draft.brief,
        idea: contactNote.trim()
          ? [draft.brief.idea, `Nota para el equipo: ${contactNote.trim()}`].filter(Boolean).join("\n")
          : draft.brief.idea,
        title: contactName.trim()
          ? `${draft.brief.title || "Consulta ENIX"} — ${contactName.trim()}`
          : draft.brief.title
      }
    };

    const result = await submitInlineContact({
      draft: enrichedDraft,
      email: cleanEmail,
      sourcePage: pageId,
      idempotencyKey: idemKeyRef.current
    });

    setContactSubmitting(false);
    if (result.ok) {
      setDraft(result.draft);
      setForceHandoff(false);
      setContactFeedback({
        type: "ok",
        text: ui.submitOk(contactName.trim(), result.referenceId || "")
      });
    } else {
      setContactFeedback({
        type: "err",
        text: (lang === "en" ? "" : result.message) || ui.submitError
      });
    }
  };

  const mood: ENIXMood = isSending
    ? ENIX_MOOD.thinking
    : draft?.messages.length
      ? ENIX_MOOD.ready
      : ENIX_MOOD.idle;

  const messages = draft?.messages || [];
  const lastAssistant = [...messages].reverse().find((m) => m.role === "assistant");
  const isSubmitted = draft?.leadCapture?.status === "submitted";
  const showHandoffCard =
    !isSubmitted &&
    (forceHandoff ||
      Boolean(lastAssistant?.offerContact) ||
      draft?.leadCapture?.status === "offered" ||
      Boolean(draft?.leadCapture?.capturedEmail));

  const isLivingDark = theme === "living";

  const palette = isLivingDark
    ? {
        bg: "rgba(17, 15, 15, 0.94)",
        surface: "rgba(255, 255, 255, 0.045)",
        ink: "#FFFFFF",
        muted: "rgba(255, 255, 255, 0.68)",
        border: "rgba(255, 255, 255, 0.16)",
        accent: "#E8451E",
        userBubbleBg: "#E8451E",
        userBubbleInk: "#FFFFFF",
        inputBg: "#0C0B0B",
        inputInk: "#FFFFFF"
      }
    : theme === "editorial"
      ? {
          bg: "#F6F2E9",
          surface: "rgba(0,0,0,0.045)",
          ink: "#141414",
          muted: "#4F4A42",
          border: "#141414",
          accent: "#1B3BFF",
          userBubbleBg: "#141414",
          userBubbleInk: "#E8FF47",
          inputBg: "#FFFFFF",
          inputInk: "#141414"
        }
      : {
          bg: "#FAF7F0",
          surface: "rgba(0,0,0,0.045)",
          ink: "#1B1917",
          muted: "#57524B",
          border: "rgba(27, 25, 23, 0.22)",
          accent: "#C84B24",
          userBubbleBg: "#1B1917",
          userBubbleInk: "#FAF7F0",
          inputBg: "#FFFFFF",
          inputInk: "#141414"
        };

  const panelBody = (
    <div
      className="steve-live-panel"
      style={{
        display: "flex",
        flexDirection: "column",
        height: embedded ? "min(560px, 72dvh)" : "min(560px, 74dvh)",
        maxHeight: "74dvh",
        background: palette.bg,
        color: palette.ink,
        border: `1px solid ${palette.border}`,
        borderRadius: isLivingDark ? "18px" : "0px",
        boxShadow: embedded ? "0 32px 90px -28px rgba(0,0,0,0.68)" : "0 24px 64px -18px rgba(0,0,0,0.34)",
        overflow: "hidden"
      }}
    >
      {/* Header */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "0.75rem",
          padding: "1rem 1.25rem",
          borderBottom: `1px solid ${palette.border}`
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
          <div
            style={{
              width: 38,
              height: 38,
              flexShrink: 0,
              borderRadius: "50%",
              background: isLivingDark ? "rgba(232, 69, 30, 0.16)" : "transparent",
              border: isLivingDark ? "1px solid rgba(232, 69, 30, 0.42)" : "none",
              padding: isLivingDark ? 3 : 0
            }}
          >
            <EnixMascotAnimatedSvg mood={mood} />
          </div>
          <div>
            <strong style={{ display: "block", fontSize: "0.98rem", lineHeight: 1.15 }}>
              Steve · ENIX Studio
            </strong>
            <span style={{ fontSize: "0.78rem", color: palette.muted }}>
              {isSending
                ? ui.thinking
                : mode === "ai"
                  ? ui.activeAi
                  : ui.idleSub}
            </span>
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
          {!isSubmitted && (
            <button
              type="button"
              onClick={() => setForceHandoff((v) => !v)}
              style={{
                border: `1px solid ${palette.border}`,
                background: "transparent",
                color: palette.ink,
                padding: "0.35rem 0.75rem",
                borderRadius: "999px",
                fontSize: "0.74rem",
                cursor: "pointer"
              }}
            >
              {showHandoffCard ? ui.keepChat : ui.leaveData}
            </button>
          )}
          <a
            href="/create-project/"
            style={{
              fontSize: "0.74rem",
              fontFamily: "'JetBrains Mono Variable', monospace",
              textTransform: "uppercase",
              letterSpacing: "0.06em",
              color: "#f6bf9a",
              textDecoration: "none"
            }}
          >
            {ui.viewBrief}
          </a>
          {!embedded && (
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label={ui.closeAria}
              style={{
                border: `1px solid ${palette.border}`,
                background: "transparent",
                color: palette.ink,
                width: 30,
                height: 30,
                cursor: "pointer"
              }}
            >
              ×
            </button>
          )}
        </div>
      </div>

      {/* Messages (strict bounded internal scroll — never expands or deforms the page) */}
      <div
        ref={scrollRef}
        className="steve-live-scroll"
        style={{
          flex: 1,
          minHeight: 0,
          overflowY: "auto",
          overscrollBehavior: "contain",
          padding: "1.25rem",
          display: "flex",
          flexDirection: "column",
          gap: "0.9rem"
        }}
      >
        {messages.length === 0 && !pendingText ? (
          <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
            <p style={{ margin: 0, fontSize: "1rem", lineHeight: 1.58, color: palette.ink }}>
              {ui.hello} <strong>Steve</strong>. {ui.intro}
            </p>
            <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem" }}>
              {STARTERS.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => void sendMessage(s)}
                  style={{
                    textAlign: "left",
                    padding: "0.55rem 0.85rem",
                    borderRadius: isLivingDark ? "999px" : "2px",
                    fontSize: "0.84rem",
                    background: palette.surface,
                    color: palette.ink,
                    border: `1px solid ${palette.border}`,
                    cursor: "pointer"
                  }}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <>
            {messages.map((m) => (
              <div
                key={m.id}
                style={{
                  alignSelf: m.role === "user" ? "flex-end" : "flex-start",
                  maxWidth: "85%",
                  padding: "0.75rem 1rem",
                  borderRadius: isLivingDark ? "14px" : "4px",
                  fontSize: "0.94rem",
                  lineHeight: 1.55,
                  background: m.role === "user" ? palette.userBubbleBg : palette.surface,
                  color: m.role === "user" ? palette.userBubbleInk : palette.ink,
                  border: m.role === "assistant" ? `1px solid ${palette.border}` : "none"
                }}
              >
                {m.text}
              </div>
            ))}
            {pendingText && (
              <div
                style={{
                  alignSelf: "flex-end",
                  maxWidth: "85%",
                  padding: "0.75rem 1rem",
                  borderRadius: isLivingDark ? "14px" : "4px",
                  fontSize: "0.94rem",
                  background: palette.userBubbleBg,
                  color: palette.userBubbleInk,
                  opacity: 0.75
                }}
              >
                {pendingText}
              </div>
            )}
            {isSending && (
              <div style={{ fontSize: "0.84rem", color: palette.muted, fontStyle: "italic" }}>
                {ui.thinking}
              </div>
            )}
            {lastAssistant?.options && lastAssistant.options.length > 0 && !isSending && (
              <QuickReplyPanel
                messageId={lastAssistant.id}
                options={lastAssistant.options}
                selectionMode={lastAssistant.selectionMode === "multi" ? "multi" : "single"}
                disabled={isSending}
                onSelectValue={(val) => void sendMessage(val)}
                onRequestOther={() => inputRef.current?.focus()}
              />
            )}
          </>
        )}

        {/* Confirmed Handoff Banner */}
        {(isSubmitted || contactFeedback?.type === "ok") && (
          <div
            role="status"
            style={{
              padding: "0.95rem 1.1rem",
              borderRadius: "12px",
              border: "1px solid rgba(134, 239, 172, 0.45)",
              background: "rgba(22, 101, 52, 0.25)",
              color: "#dcfce7",
              fontSize: "0.9rem",
              lineHeight: 1.5
            }}
          >
            <strong>{ui.sentTitle}</strong>{" "}
            {contactFeedback?.text ||
              ui.sentFallback(draft?.leadCapture?.referenceId || "")}
          </div>
        )}

        {/* Seamless In-Chat Handoff Form (Steve collects data to send directly to ENIX email) */}
        {showHandoffCard && (
          <form
            onSubmit={handleHandoffSubmit}
            style={{
              padding: "1.1rem",
              borderRadius: "14px",
              border: `1px solid ${isLivingDark ? "rgba(232, 69, 30, 0.45)" : palette.border}`,
              background: isLivingDark ? "rgba(232, 69, 30, 0.08)" : "#FFFFFF",
              display: "flex",
              flexDirection: "column",
              gap: "0.75rem"
            }}
          >
            <div>
              <strong style={{ display: "block", fontSize: "0.94rem", marginBottom: "0.2rem" }}>
                {ui.connectTitle}
              </strong>
              <span style={{ fontSize: "0.82rem", color: palette.muted }}>
                {ui.connectSub}
              </span>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))", gap: "0.65rem" }}>
              <input
                type="text"
                value={contactName}
                onChange={(e) => setContactName(e.target.value)}
                placeholder={ui.name}
                aria-label={ui.name}
                style={{
                  padding: "0.65rem 0.85rem",
                  borderRadius: "8px",
                  border: `1px solid ${palette.border}`,
                  background: palette.inputBg,
                  color: palette.inputInk,
                  fontSize: "0.88rem"
                }}
              />
              <input
                type="email"
                required
                value={contactEmail}
                onChange={(e) => setContactEmail(e.target.value)}
                placeholder={ui.email}
                aria-label={ui.emailAria}
                style={{
                  padding: "0.65rem 0.85rem",
                  borderRadius: "8px",
                  border: `1px solid ${palette.border}`,
                  background: palette.inputBg,
                  color: palette.inputInk,
                  fontSize: "0.88rem"
                }}
              />
            </div>

            <input
              type="text"
              value={contactNote}
              onChange={(e) => setContactNote(e.target.value)}
              placeholder={ui.note}
              aria-label={ui.noteAria}
              style={{
                padding: "0.65rem 0.85rem",
                borderRadius: "8px",
                border: `1px solid ${palette.border}`,
                background: palette.inputBg,
                color: palette.inputInk,
                fontSize: "0.88rem"
              }}
            />

            {contactFeedback?.type === "err" && (
              <p role="alert" style={{ margin: 0, fontSize: "0.82rem", color: "#ff9b8a" }}>
                {contactFeedback.text}
              </p>
            )}

            <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "0.65rem" }}>
              <button
                type="submit"
                disabled={contactSubmitting}
                style={{
                  padding: "0.62rem 1.2rem",
                  borderRadius: "999px",
                  border: "none",
                  background: palette.accent,
                  color: "#FFFFFF",
                  fontWeight: 600,
                  fontSize: "0.86rem",
                  cursor: "pointer"
                }}
              >
                {contactSubmitting ? ui.sending : ui.sendTeam}
              </button>
              <button
                type="button"
                onClick={() => {
                  setForceHandoff(false);
                  if (draft) {
                    setDraft(declineInlineContact(draft));
                  }
                  inputRef.current?.focus();
                }}
                style={{
                  padding: "0.55rem 0.9rem",
                  borderRadius: "999px",
                  border: `1px solid ${palette.border}`,
                  background: "transparent",
                  color: palette.muted,
                  fontSize: "0.8rem",
                  cursor: "pointer"
                }}
              >
                {ui.keepTalking}
              </button>
            </div>
          </form>
        )}

        {error && (
          <p role="alert" style={{ margin: 0, fontSize: "0.84rem", color: "#ff9b8a" }}>
            {error}
          </p>
        )}
      </div>

      {/* Input */}
      <form
        onSubmit={handleSubmit}
        style={{
          display: "flex",
          gap: "0.6rem",
          padding: "0.85rem 1rem",
          borderTop: `1px solid ${palette.border}`
        }}
      >
        <input
          ref={inputRef}
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={ui.placeholder}
          aria-label={ui.inputAria}
          style={{
            flex: 1,
            padding: "0.72rem 0.9rem",
            borderRadius: isLivingDark ? "999px" : "2px",
            border: `1px solid ${palette.border}`,
            background: palette.inputBg,
            color: palette.inputInk,
            fontSize: "0.92rem",
            minWidth: 0
          }}
        />
        <button
          type="submit"
          disabled={isSending || !input.trim()}
          style={{
            padding: "0.72rem 1.25rem",
            borderRadius: isLivingDark ? "999px" : "2px",
            background: palette.accent,
            color: "#ffffff",
            border: "none",
            fontWeight: 600,
            fontSize: "0.88rem",
            cursor: "pointer",
            opacity: isSending || !input.trim() ? 0.55 : 1
          }}
        >
          {ui.send}
        </button>
      </form>

      {/* Honest subtle architecture signature (Annex 36: never claim "Powered by" until live verified) */}
      <div
        style={{
          padding: "0.42rem 1rem",
          borderTop: `1px solid ${palette.border}`,
          background: isLivingDark ? "rgba(0,0,0,0.34)" : "rgba(0,0,0,0.03)",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "0.5rem",
          fontSize: "0.68rem",
          fontFamily: "'JetBrains Mono Variable', monospace",
          color: palette.muted,
          letterSpacing: "0.02em"
        }}
      >
        <span>{ui.signature}</span>
        <a href={lang === "en" ? "/en/factory/agentic-systems/" : "/factory/agentic-systems/#novvor-messaging"} style={{ color: "#f6bf9a", textDecoration: "none", whiteSpace: "nowrap" }}>
          {ui.architecture}
        </a>
      </div>
    </div>
  );

  if (embedded) return panelBody;

  return (
    <div style={{ position: "fixed", right: "1.25rem", bottom: "1.25rem", zIndex: 90 }}>
      {open ? (
        <div style={{ width: "min(410px, calc(100vw - 2rem))" }}>{panelBody}</div>
      ) : (
        <button
          type="button"
          onClick={() => setOpen(true)}
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: "0.65rem",
            padding: "0.55rem 1.05rem 0.55rem 0.6rem",
            background: "#161412",
            color: "#F8F5EF",
            border: `1.5px solid ${palette.border}`,
            borderRadius: "999px",
            cursor: "pointer",
            boxShadow: "0 14px 36px -12px rgba(0,0,0,0.38)",
            fontWeight: 600,
            fontSize: "0.88rem"
          }}
        >
          <span style={{ width: 30, height: 30, display: "inline-flex" }}>
            <EnixMascotAnimatedSvg mood={ENIX_MOOD.idle} />
          </span>
          <span>{triggerLabel || ui.trigger}</span>
        </button>
      )}
    </div>
  );
}
