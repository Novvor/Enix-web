import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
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
import {
  MAX_WEBCHAT_MESSAGE_LENGTH,
  getSharedMenssageController,
  resolveSteveProviderConfig,
  type MenssageControllerSnapshot
} from "@/lib/assistant/providers";

interface Props {
  theme: "living" | "editorial" | "studio";
  initialOpen?: boolean;
  embedded?: boolean;
  pageId: string;
  triggerLabel?: string;
  lang?: "es" | "en";
}

const EMPTY_MENSSAGE_SNAPSHOT: MenssageControllerSnapshot = {
  status: "idle",
  isLive: false,
  visitorId: null,
  lastSequence: 0,
  messages: [],
  items: [],
  isSending: false,
  error: null,
  preservedDraft: null
};

const NOOP_SUBSCRIBE = () => () => {};

const UI = {
  es: {
    starters: [
      "Quiero desarrollar software o una app a medida",
      "Necesito una web + captación de clientes (Growth)",
      "Soy agencia y busco ingeniería marca blanca (Partners)",
      "Quiero hablar directo con alguien del equipo"
    ],
    intro:
      "Cuéntame qué quieres construir, rescatar o hacer crecer y te propongo un punto de partida concreto. Si prefieres que te escriba alguien del equipo, solo dímelo y te pido tus datos aquí mismo.",
    introMenssage:
      "Cuéntame qué quieres construir, rescatar o hacer crecer. Si prefieres hablar con una persona, pídelo aquí mismo y el Equipo ENIX continuará en esta misma conversación.",
    hello: "Hola, soy",
    thinking: "Steve está pensando...",
    connecting: "Conectando con mensajería...",
    reconnecting: "Reconectando…",
    activeAi: "Asesor comercial activo",
    liveMenssage: "Conectado en vivo · Steve y Equipo ENIX",
    idleSub: "Cuéntame tu proyecto o pídeme conectarte con el equipo",
    keepChat: "Seguir en el chat",
    leaveData: "Dejar mis datos",
    requestHuman: "Pedir atención humana",
    requestHumanPrompt: "Quiero hablar con una persona del equipo de ENIX.",
    viewBrief: "Ver ficha →",
    closeAria: "Cerrar asistente Steve",
    sentTitle: "Mensaje enviado al equipo de ENIX.",
    sentFallback: (ref: string) =>
      `Recibimos tu solicitud${ref ? ` (Ref. ${ref})` : ""} junto al resumen de esta conversación.`,
    connectTitle: "Te conecto con el equipo de ENIX",
    connectSub:
      "Déjame tus datos y les envío tu mensaje junto al resumen de lo que conversamos directo a nuestro correo.",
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
    signatureEnix: "Steve · ENIX Studio · Próxima integración con NOVVOR Messaging",
    signatureLive: "Steve · Powered by NOVVOR Messaging",
    signatureConnecting: "Steve · ENIX Studio · Conectando con NOVVOR Messaging",
    architecture: "Arquitectura →",
    invalidEmail: "Ingresa un correo electrónico válido para poder escribirte.",
    sendError: "No pudimos procesar el mensaje. Intenta de nuevo o escríbenos a hello@enix.studio.",
    submitError: "No pudimos confirmar el envío en este entorno. Puedes escribirnos directamente a hello@enix.studio.",
    submitOk: (name: string, ref: string) =>
      `Listo${name ? `, ${name}` : ""}. Enviamos tu mensaje y el resumen al correo del equipo de ENIX${ref ? ` (Ref. ${ref})` : ""}.`,
    trigger: "Hablar con Steve",
    sessionLostInline: "La sesión expiró",
    startNewSession: "Iniciar nueva conversación",
    sendingBubble: "Enviando…",
    slowBubble: "Puede tardar…",
    uncertainBubble: "No pudimos confirmar el envío",
    retryAction: "Reintentar",
    memoryScopeNote: "Esta conversación se mantiene activa mientras permanezcas en esta página."
  },
  en: {
    starters: [
      "I want to build custom software or an app",
      "I need a website + client acquisition (Growth)",
      "I'm an agency looking for white-label engineering (Partners)",
      "I'd like to talk directly to someone on the team"
    ],
    intro:
      "Tell me what you want to build, rescue or grow and I'll propose a concrete starting point. If you'd rather hear from someone on the team, just say so and I'll take your details right here.",
    introMenssage:
      "Tell me what you want to build, rescue or grow. If you prefer to talk to a person, just ask right here and Equipo ENIX will join this same conversation.",
    hello: "Hi, I'm",
    thinking: "Steve is thinking...",
    connecting: "Connecting to messaging...",
    reconnecting: "Reconnecting…",
    activeAi: "Commercial advisor active",
    liveMenssage: "Connected live · Steve & Equipo ENIX",
    idleSub: "Tell me about your project or ask me to connect you with the team",
    keepChat: "Back to chat",
    leaveData: "Leave my details",
    requestHuman: "Request human support",
    requestHumanPrompt: "I'd like to talk to a person from the ENIX team.",
    viewBrief: "View brief →",
    closeAria: "Close Steve assistant",
    sentTitle: "Message sent to the ENIX team.",
    sentFallback: (ref: string) =>
      `We received your request${ref ? ` (Ref. ${ref})` : ""} along with a summary of this conversation.`,
    connectTitle: "Let me connect you with the ENIX team",
    connectSub:
      "Leave your details and I'll send your message plus a summary of our conversation straight to our inbox.",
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
    signatureEnix: "Steve · ENIX Studio · Upcoming NOVVOR Messaging integration",
    signatureLive: "Steve · Powered by NOVVOR Messaging",
    signatureConnecting: "Steve · ENIX Studio · Connecting to NOVVOR Messaging",
    architecture: "Architecture →",
    invalidEmail: "Please enter a valid email so we can reply.",
    sendError: "We couldn't process your message. Try again or email hello@enix.studio.",
    submitError: "We couldn't confirm delivery in this environment. You can email us directly at hello@enix.studio.",
    submitOk: (name: string, ref: string) =>
      `Done${name ? `, ${name}` : ""}. We sent your message and summary to the ENIX team${ref ? ` (Ref. ${ref})` : ""}.`,
    trigger: "Talk to Steve",
    sessionLostInline: "Session expired",
    startNewSession: "Start new conversation",
    sendingBubble: "Sending…",
    slowBubble: "Taking longer than expected…",
    uncertainBubble: "Couldn't confirm delivery",
    retryAction: "Retry",
    memoryScopeNote: "This conversation stays active in memory while you remain on this page."
  }
} as const;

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

  const providerConfig = resolveSteveProviderConfig();
  const isMenssageMode = providerConfig.activeKind === "novvor-messaging";

  const controller = useMemo(() => {
    if (!isMenssageMode) return null;
    return getSharedMenssageController({
      apiBaseUrl: providerConfig.novvorApiBase,
      widgetKey: providerConfig.novvorWidgetKey
    });
  }, [isMenssageMode, providerConfig.novvorApiBase, providerConfig.novvorWidgetKey]);

  const menssageSnapshot = useSyncExternalStore(
    controller ? (cb) => controller.subscribe(cb) : NOOP_SUBSCRIBE,
    controller ? () => controller.getSnapshot() : () => EMPTY_MENSSAGE_SNAPSHOT,
    () => EMPTY_MENSSAGE_SNAPSHOT
  );

  const [open, setOpen] = useState(initialOpen || embedded);
  const [input, setInput] = useState("");
  const draftRevRef = useRef(0);
  const [enixSending, setEnixSending] = useState(false);
  const [enixError, setEnixError] = useState<string | null>(null);

  // --- ENIX default provider state ---
  const [draft, setDraft] = useState<ProjectDraft | null>(null);
  const [pendingText, setPendingText] = useState<string | null>(null);
  const [mode, setMode] = useState<"ai" | "guided" | null>(null);
  const [contactName, setContactName] = useState("");
  const [contactEmail, setContactEmail] = useState("");
  const [contactNote, setContactNote] = useState("");
  const [contactSubmitting, setContactSubmitting] = useState(false);
  const [contactFeedback, setContactFeedback] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const [forceHandoff, setForceHandoff] = useState(false);

  const scrollRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const idemKeyRef = useRef<string>(makeRequestId());
  const draftRef = useRef(draft);
  draftRef.current = draft;

  // Smart scroll pinning: keep scroll position if user scrolled up to read earlier messages
  const pinnedToBottomRef = useRef(true);
  const handleTranscriptScroll = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    pinnedToBottomRef.current = distanceFromBottom < 80;
  }, []);

  // ENIX draft subscription (only when in default ENIX mode)
  useEffect(() => {
    if (isMenssageMode) return;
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
  }, [isMenssageMode]);

  // Menssage Web Chat v1 connection lifecycle via shared controller
  useEffect(() => {
    if (!controller || !open) return;
    void controller.open();
    return () => {
      controller.close();
    };
  }, [controller, open]);

  // Restore preserved draft ONLY when input is empty (never clobbers newly typed text)
  useEffect(() => {
    if (!controller || !menssageSnapshot.preservedDraft) return;
    setInput((prev) => (prev.trim() ? prev : menssageSnapshot.preservedDraft || ""));
    controller.clearPreservedDraft();
  }, [controller, menssageSnapshot.preservedDraft]);

  // Sequential ENIX send queue (preserves ENIX mode behavior)
  const enixQueueRef = useRef<string[]>([]);
  const enixProcessingRef = useRef(false);

  const drainEnixQueue = useCallback(async () => {
    if (enixProcessingRef.current) return;
    enixProcessingRef.current = true;
    setEnixSending(true);
    try {
      while (enixQueueRef.current.length > 0) {
        const text = enixQueueRef.current.shift()!;
        const currentDraft = draftRef.current || getOrInitDraft();
        setEnixError(null);
        setPendingText(text);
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
          if (
            /(hablar con (un |una )?(humano|persona|alguien|el equipo|equipo|asesor|ejecutivo)|que me contacten|dejar mis datos|quiero cotizar|quiero contratar|talk.*team|talk.*human)/i.test(
              text
            )
          ) {
            setForceHandoff(true);
          }
        } catch {
          setEnixError(ui.sendError);
        } finally {
          setPendingText(null);
        }
      }
    } finally {
      enixProcessingRef.current = false;
      setEnixSending(false);
    }
  }, [pageId, ui.sendError]);

  const sendMessage = useCallback(
    async (rawText: string, fromComposerInput = false) => {
      const text = rawText.trim();
      if (!text) return;
      pinnedToBottomRef.current = true;

      if (isMenssageMode && controller) {
        const submittedRev = fromComposerInput ? draftRevRef.current : -1;
        const result = await controller.submit({
          text,
          pageId,
          surfaceId: fromComposerInput ? `drawer-${embedded ? "embedded" : "floating"}` : undefined
        });
        // Clear composer ONLY if this exact draft revision was accepted (preserves any new typing & focus!)
        if (result.accepted && fromComposerInput && draftRevRef.current === submittedRev) {
          setInput("");
        }
        return;
      }

      if (fromComposerInput) {
        setInput("");
      }
      enixQueueRef.current.push(text);
      void drainEnixQueue();
    },
    [controller, drainEnixQueue, embedded, isMenssageMode, pageId]
  );

  const handleStartNewMenssageSession = async () => {
    if (!controller) return;
    await controller.startNewConversation();
  };

  const menssageMessages = menssageSnapshot.messages;
  const menssageStatus = menssageSnapshot.status;
  const menssageLive =
    menssageSnapshot.isLive &&
    menssageStatus !== "reconnecting" &&
    menssageStatus !== "session_lost" &&
    menssageStatus !== "error";
  const isSending = isMenssageMode ? menssageSnapshot.isSending : enixSending;
  const activeError = isMenssageMode ? menssageSnapshot.error : enixError;
  const hasUncertainBubbles = isMenssageMode && menssageSnapshot.items.some((i) => i.status === "uncertain");

  const enixMessages = draft?.messages || [];

  // Smart auto-scroll: only scroll when user is near bottom
  useEffect(() => {
    const el = scrollRef.current;
    if (el && pinnedToBottomRef.current) {
      el.scrollTop = el.scrollHeight;
    }
  }, [
    enixMessages.length,
    menssageMessages.length,
    pendingText,
    isSending,
    open,
    forceHandoff,
    contactFeedback,
    menssageStatus
  ]);

  const handleSubmit = (e: React.SyntheticEvent<HTMLFormElement>) => {
    e.preventDefault();
    void sendMessage(input, true);
  };

  const handleHandoffSubmit = async (e: React.SyntheticEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (isMenssageMode || !draft || contactSubmitting) return;
    const cleanEmail = contactEmail.trim();
    if (!isValidClientEmail(cleanEmail)) {
      setContactFeedback({ type: "err", text: ui.invalidEmail });
      return;
    }

    setContactSubmitting(true);
    setContactFeedback(null);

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

  const lastAssistant = !isMenssageMode
    ? [...enixMessages].reverse().find((m) => m.role === "assistant")
    : undefined;
  const isSubmitted = !isMenssageMode && draft?.leadCapture?.status === "submitted";
  // NEVER show the legacy email handoff form when running on Menssage Web Chat v1
  const showHandoffCard =
    !isMenssageMode &&
    !isSubmitted &&
    (forceHandoff ||
      Boolean(lastAssistant?.offerContact) ||
      draft?.leadCapture?.status === "offered" ||
      Boolean(draft?.leadCapture?.capturedEmail));

  const visibleCount = isMenssageMode ? menssageMessages.length : enixMessages.length;

  const mood: ENIXMood =
    isSending || menssageStatus === "connecting" || menssageStatus === "reconnecting"
      ? ENIX_MOOD.thinking
      : visibleCount > 0
        ? ENIX_MOOD.ready
        : ENIX_MOOD.idle;

  const isLivingDark = theme === "living";

  const palette = isLivingDark
    ? {
        bg: "rgba(17, 15, 15, 0.94)",
        surface: "rgba(255, 255, 255, 0.045)",
        humanSurface: "rgba(16, 185, 129, 0.14)",
        humanBorder: "rgba(110, 231, 183, 0.45)",
        systemSurface: "rgba(255, 255, 255, 0.06)",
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
          humanSurface: "rgba(16, 185, 129, 0.12)",
          humanBorder: "#059669",
          systemSurface: "rgba(0,0,0,0.06)",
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
          humanSurface: "rgba(16, 185, 129, 0.12)",
          humanBorder: "#059669",
          systemSurface: "rgba(0,0,0,0.06)",
          ink: "#1B1917",
          muted: "#57524B",
          border: "rgba(27, 25, 23, 0.22)",
          accent: "#C84B24",
          userBubbleBg: "#1B1917",
          userBubbleInk: "#FAF7F0",
          inputBg: "#FFFFFF",
          inputInk: "#141414"
        };

  const subtitleText = isMenssageMode
    ? menssageStatus === "connecting"
      ? ui.connecting
      : menssageStatus === "reconnecting"
        ? ui.reconnecting
        : menssageStatus === "session_lost"
          ? ui.sessionLostInline
          : menssageLive
            ? ui.liveMenssage
            : ui.idleSub
    : isSending
      ? ui.thinking
      : mode === "ai"
        ? ui.activeAi
        : ui.idleSub;

  const signatureText = isMenssageMode
    ? menssageLive
      ? ui.signatureLive
      : ui.signatureConnecting
    : ui.signatureEnix;

  // Compact live announcement text for screen readers (never re-reads whole transcript)
  const liveStatusAnnouncement = isMenssageMode
    ? menssageStatus === "reconnecting"
      ? ui.reconnecting
      : menssageStatus === "session_lost"
        ? ui.sessionLostInline
        : ""
    : "";

  const panelBody = (
    <div
      className="steve-live-panel"
      data-provider={providerConfig.activeKind}
      data-status={isMenssageMode ? menssageStatus : "enix"}
      style={{
        display: "flex",
        flexDirection: "column",
        height: embedded ? "min(560px, calc(100dvh - 2rem))" : "min(560px, calc(100dvh - 1.5rem))",
        maxHeight: "calc(100dvh - 1.5rem)",
        background: palette.bg,
        color: palette.ink,
        border: `1px solid ${palette.border}`,
        borderRadius: isLivingDark ? "18px" : "0px",
        boxShadow: embedded ? "0 32px 90px -28px rgba(0,0,0,0.68)" : "0 24px 64px -18px rgba(0,0,0,0.34)",
        overflow: "hidden"
      }}
    >
      {/* Compact Header */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "0.75rem",
          padding: "0.9rem 1.15rem",
          borderBottom: `1px solid ${palette.border}`,
          flexShrink: 0
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "0.7rem", minWidth: 0 }}>
          <div
            style={{
              width: 36,
              height: 36,
              flexShrink: 0,
              borderRadius: "50%",
              background: isLivingDark ? "rgba(232, 69, 30, 0.16)" : "transparent",
              border: isLivingDark ? "1px solid rgba(232, 69, 30, 0.42)" : "none",
              padding: isLivingDark ? 3 : 0
            }}
          >
            <EnixMascotAnimatedSvg mood={mood} />
          </div>
          <div style={{ minWidth: 0 }}>
            <strong style={{ display: "block", fontSize: "0.96rem", lineHeight: 1.15 }}>
              Steve · ENIX Studio
            </strong>
            <span
              style={{
                display: "block",
                fontSize: "0.76rem",
                color: palette.muted,
                whiteSpace: "nowrap",
                overflow: "hidden",
                textOverflow: "ellipsis"
              }}
            >
              {subtitleText}
            </span>
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "0.6rem", flexShrink: 0 }}>
          {isMenssageMode ? (
            <button
              type="button"
              disabled={menssageStatus === "session_lost"}
              onClick={() => void sendMessage(ui.requestHumanPrompt, false)}
              style={{
                border: `1px solid ${palette.border}`,
                background: "transparent",
                color: palette.ink,
                padding: "0.35rem 0.72rem",
                borderRadius: "999px",
                fontSize: "0.73rem",
                cursor: menssageStatus === "session_lost" ? "not-allowed" : "pointer",
                opacity: menssageStatus === "session_lost" ? 0.5 : 1
              }}
            >
              {ui.requestHuman}
            </button>
          ) : (
            !isSubmitted && (
              <button
                type="button"
                onClick={() => setForceHandoff((v) => !v)}
                style={{
                  border: `1px solid ${palette.border}`,
                  background: "transparent",
                  color: palette.ink,
                  padding: "0.35rem 0.72rem",
                  borderRadius: "999px",
                  fontSize: "0.73rem",
                  cursor: "pointer"
                }}
              >
                {showHandoffCard ? ui.keepChat : ui.leaveData}
              </button>
            )
          )}
          {!isMenssageMode && (
            <a
              href="/create-project/"
              style={{
                fontSize: "0.73rem",
                fontFamily: "'JetBrains Mono Variable', monospace",
                textTransform: "uppercase",
                letterSpacing: "0.06em",
                color: "#f6bf9a",
                textDecoration: "none"
              }}
            >
              {ui.viewBrief}
            </a>
          )}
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

      {/* Screen-reader live status (announces compact status updates without re-reading transcript) */}
      <div className="sr-only" role="status" aria-live="polite" aria-atomic="true">
        {liveStatusAnnouncement}
      </div>

      {/* Transcript (bounded internal scroll, smart bottom pinning) */}
      <div
        ref={scrollRef}
        onScroll={handleTranscriptScroll}
        className="steve-live-scroll"
        style={{
          flex: 1,
          minHeight: 0,
          overflowY: "auto",
          overscrollBehavior: "contain",
          padding: "1.15rem",
          display: "flex",
          flexDirection: "column",
          gap: "0.85rem"
        }}
      >
        {visibleCount === 0 && !pendingText ? (
          <div style={{ display: "flex", flexDirection: "column", gap: "0.95rem" }}>
            <p style={{ margin: 0, fontSize: "0.98rem", lineHeight: 1.56, color: palette.ink }}>
              {ui.hello} <strong>Steve</strong>. {isMenssageMode ? ui.introMenssage : ui.intro}
            </p>
            <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem" }}>
              {STARTERS.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => void sendMessage(s, false)}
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
            {isMenssageMode && (
              <p style={{ margin: 0, fontSize: "0.74rem", color: palette.muted }}>
                {ui.memoryScopeNote}
              </p>
            )}
          </div>
        ) : isMenssageMode ? (
          <>
            {menssageMessages.map((m) => {
              const isVisitor = m.sender === "customer" || m.role === "user";
              const isHuman = m.sender === "human" || m.role === "operator";
              const isSystem = m.sender === "system" || m.sender === "api" || m.role === "system";

              if (isSystem) {
                return (
                  <div
                    key={m.id}
                    data-sender={m.sender}
                    style={{
                      alignSelf: "center",
                      maxWidth: "90%",
                      padding: "0.42rem 0.8rem",
                      borderRadius: "999px",
                      fontSize: "0.78rem",
                      lineHeight: 1.4,
                      background: palette.systemSurface,
                      color: palette.muted,
                      border: `1px solid ${palette.border}`,
                      textAlign: "center"
                    }}
                  >
                    {m.text}
                  </div>
                );
              }

              const showSending = isVisitor && (m.sendState === "queued" || m.sendState === "sending");
              const showSlow = isVisitor && m.sendState === "slow";
              const showUncertain = isVisitor && m.sendState === "uncertain";

              return (
                <div
                  key={m.clientMessageId ? `${m.id}:${m.clientMessageId}` : m.id}
                  data-sender={m.sender}
                  data-send-state={m.sendState || "confirmed"}
                  style={{
                    alignSelf: isVisitor ? "flex-end" : "flex-start",
                    maxWidth: "85%",
                    display: "flex",
                    flexDirection: "column",
                    gap: "0.24rem"
                  }}
                >
                  {!isVisitor && m.senderLabel && (
                    <span
                      style={{
                        fontSize: "0.68rem",
                        fontWeight: 700,
                        letterSpacing: "0.06em",
                        textTransform: "uppercase",
                        fontFamily: "'JetBrains Mono Variable', monospace",
                        color: isHuman ? "#6ee7b7" : "#f6bf9a",
                        paddingInline: "0.2rem"
                      }}
                    >
                      {m.senderLabel}
                    </span>
                  )}
                  <div
                    style={{
                      padding: "0.72rem 0.96rem",
                      borderRadius: isLivingDark ? "14px" : "4px",
                      fontSize: "0.94rem",
                      lineHeight: 1.55,
                      whiteSpace: "pre-wrap",
                      wordBreak: "break-word",
                      background: isVisitor
                        ? palette.userBubbleBg
                        : isHuman
                          ? palette.humanSurface
                          : palette.surface,
                      color: isVisitor ? palette.userBubbleInk : palette.ink,
                      border: isVisitor
                        ? showUncertain
                          ? "1px solid rgba(255, 180, 162, 0.85)"
                          : "none"
                        : `1px solid ${isHuman ? palette.humanBorder : palette.border}`,
                      opacity: showSending || showSlow ? 0.78 : 1
                    }}
                  >
                    {m.text}
                  </div>

                  {/* Per-bubble delivery state (identifies the exact affected send, no stacked banners) */}
                  {showSending && (
                    <span style={{ alignSelf: "flex-end", fontSize: "0.7rem", color: palette.muted }}>
                      {ui.sendingBubble}
                    </span>
                  )}
                  {showSlow && (
                    <span style={{ alignSelf: "flex-end", fontSize: "0.7rem", color: "#f6bf9a" }}>
                      {ui.slowBubble}
                    </span>
                  )}
                  {showUncertain && (
                    <div
                      role="status"
                      style={{
                        alignSelf: "flex-end",
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "0.45rem",
                        fontSize: "0.74rem",
                        color: "#ff9b8a"
                      }}
                    >
                      <span>{ui.uncertainBubble}</span>
                      {m.clientMessageId && menssageStatus !== "session_lost" && controller && (
                        <>
                          <span aria-hidden="true">·</span>
                          <button
                            type="button"
                            onClick={() => void controller.retryItem(m.clientMessageId!, pageId)}
                            style={{
                              background: "transparent",
                              border: "none",
                              padding: 0,
                              color: "#ffffff",
                              textDecoration: "underline",
                              fontWeight: 600,
                              fontSize: "0.74rem",
                              cursor: "pointer"
                            }}
                          >
                            {ui.retryAction}
                          </button>
                        </>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </>
        ) : (
          <>
            {enixMessages.map((m) => (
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
                onSelectValue={(val) => void sendMessage(val, false)}
                onRequestOther={() => inputRef.current?.focus()}
              />
            )}
          </>
        )}

        {/* Confirmed Handoff Banner (ENIX mode only) */}
        {!isMenssageMode && (isSubmitted || contactFeedback?.type === "ok") && (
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
            {contactFeedback?.text || ui.sentFallback(draft?.leadCapture?.referenceId || "")}
          </div>
        )}

        {/* Legacy Email Handoff Form (ENIX mode only — removed in Menssage mode) */}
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
              <span style={{ fontSize: "0.82rem", color: palette.muted }}>{ui.connectSub}</span>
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
                  if (draft) setDraft(declineInlineContact(draft));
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
      </div>

      {/* Single compact status strip beside the composer (never stacked banners) */}
      {isMenssageMode && menssageStatus === "session_lost" ? (
        <div
          role="alert"
          style={{
            padding: "0.65rem 1rem",
            borderTop: `1px solid ${palette.border}`,
            background: "rgba(232, 69, 30, 0.14)",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "0.75rem",
            flexWrap: "wrap",
            fontSize: "0.82rem",
            flexShrink: 0
          }}
        >
          <span>{ui.sessionLostInline}</span>
          <button
            type="button"
            onClick={() => void handleStartNewMenssageSession()}
            style={{
              padding: "0.4rem 0.85rem",
              borderRadius: "999px",
              border: "none",
              background: palette.accent,
              color: "#ffffff",
              fontWeight: 600,
              fontSize: "0.78rem",
              cursor: "pointer"
            }}
          >
            {ui.startNewSession}
          </button>
        </div>
      ) : isMenssageMode && menssageStatus === "reconnecting" ? (
        <div
          role="status"
          style={{
            padding: "0.45rem 1rem",
            borderTop: `1px solid ${palette.border}`,
            background: "rgba(255, 255, 255, 0.04)",
            fontSize: "0.78rem",
            color: "#f6bf9a",
            flexShrink: 0
          }}
        >
          {ui.reconnecting}
        </div>
      ) : activeError && !hasUncertainBubbles ? (
        <div
          role="alert"
          style={{
            padding: "0.48rem 1rem",
            borderTop: `1px solid ${palette.border}`,
            fontSize: "0.8rem",
            color: "#ff9b8a",
            flexShrink: 0
          }}
        >
          {activeError}
        </div>
      ) : null}

      {/* Composer */}
      <form
        onSubmit={handleSubmit}
        style={{
          display: "flex",
          gap: "0.6rem",
          padding: "0.8rem 1rem",
          borderTop: `1px solid ${palette.border}`,
          flexShrink: 0
        }}
      >
        <input
          ref={inputRef}
          type="text"
          maxLength={MAX_WEBCHAT_MESSAGE_LENGTH}
          value={input}
          onChange={(e) => {
            draftRevRef.current += 1;
            setInput(e.target.value);
          }}
          placeholder={ui.placeholder}
          aria-label={ui.inputAria}
          style={{
            flex: 1,
            padding: "0.7rem 0.9rem",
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
          disabled={!input.trim() || (isMenssageMode && menssageStatus === "session_lost")}
          style={{
            padding: "0.7rem 1.2rem",
            borderRadius: isLivingDark ? "999px" : "2px",
            background: palette.accent,
            color: "#ffffff",
            border: "none",
            fontWeight: 600,
            fontSize: "0.88rem",
            cursor: "pointer",
            opacity: !input.trim() || (isMenssageMode && menssageStatus === "session_lost") ? 0.55 : 1
          }}
        >
          {ui.send}
        </button>
      </form>

      {/* Honest subtle architecture signature */}
      <div
        style={{
          padding: "0.4rem 1rem",
          borderTop: `1px solid ${palette.border}`,
          background: isLivingDark ? "rgba(0,0,0,0.34)" : "rgba(0,0,0,0.03)",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "0.5rem",
          fontSize: "0.68rem",
          fontFamily: "'JetBrains Mono Variable', monospace",
          color: palette.muted,
          letterSpacing: "0.02em",
          flexShrink: 0
        }}
      >
        <span>{signatureText}</span>
        <a
          href={lang === "en" ? "/en/factory/agentic-systems/" : "/factory/agentic-systems/#novvor-messaging"}
          style={{ color: "#f6bf9a", textDecoration: "none", whiteSpace: "nowrap" }}
        >
          {ui.architecture}
        </a>
      </div>
    </div>
  );

  if (embedded) return panelBody;

  return (
    <div style={{ position: "fixed", right: "1rem", bottom: "1rem", zIndex: 90 }}>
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
