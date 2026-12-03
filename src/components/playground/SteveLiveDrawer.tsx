import { useEffect, useRef, useState } from "react";
import { EnixMascotAnimatedSvg } from "@/components/mascot/EnixMascotAnimatedSvg";
import { ENIX_MOOD, type ENIXMood } from "@/components/mascot/ENIXMascot";
import QuickReplyPanel from "@/components/assistant/QuickReplyPanel";
import InlineContactCard from "@/components/assistant/InlineContactCard";
import "@/components/assistant/assistant.css";
import {
  getOrInitDraft,
  makeRequestId,
  sendCommercialMessage
} from "@/lib/project/assistant-client";
import { subscribeDraftChanges } from "@/lib/project/storage";
import type { ProjectDraft } from "@/lib/project/schema";

interface Props {
  theme: "living" | "editorial" | "studio";
  initialOpen?: boolean;
  embedded?: boolean;
  pageId: string;
  triggerLabel?: string;
}

const STARTERS = [
  "Quiero digitalizar mi operación industrial",
  "Busco equipo de ingeniería marca blanca (Partners)",
  "Necesito una web + captación de clientes"
];

/**
 * Steve — Persistent, recognizable, real commercial companion inside Creative Playground.
 * Wired to the REAL recovered draft store, guided engine, /api/project-assistant/, and /api/project-submit/.
 * Never blocks direct human contact.
 */
export default function SteveLiveDrawer({
  theme,
  initialOpen = false,
  embedded = false,
  pageId,
  triggerLabel = "Hablar con Steve"
}: Props) {
  const [open, setOpen] = useState(initialOpen || embedded);
  const [draft, setDraft] = useState<ProjectDraft | null>(null);
  const [input, setInput] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [pendingText, setPendingText] = useState<string | null>(null);
  const [mode, setMode] = useState<"ai" | "guided" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setDraft(getOrInitDraft());
    return subscribeDraftChanges((next) => setDraft(next || getOrInitDraft()));
  }, []);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [draft?.messages.length, pendingText, isSending, open]);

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
    } catch {
      setError("No pudimos procesar el mensaje. Intenta de nuevo o escríbenos a hello@enix.studio.");
    } finally {
      setPendingText(null);
      setIsSending(false);
    }
  };

  const handleSubmit = (e: React.SyntheticEvent<HTMLFormElement>) => {
    e.preventDefault();
    void sendMessage(input);
  };

  const mood: ENIXMood = isSending
    ? ENIX_MOOD.thinking
    : draft?.messages.length
      ? ENIX_MOOD.ready
      : ENIX_MOOD.idle;

  const messages = draft?.messages || [];
  const lastAssistant = [...messages].reverse().find((m) => m.role === "assistant");
  const showContactCard =
    Boolean(lastAssistant?.offerContact) ||
    draft?.leadCapture?.status === "offered" ||
    draft?.leadCapture?.status === "submitted" ||
    Boolean(draft?.leadCapture?.capturedEmail);

  const palette =
    theme === "living"
      ? {
          bg: "rgba(248, 245, 239, 0.96)",
          ink: "#161412",
          muted: "#59534c",
          border: "rgba(22, 20, 18, 0.16)",
          accent: "#D9381E",
          pillBg: "#161412",
          pillInk: "#F8F5EF"
        }
      : theme === "editorial"
        ? {
            bg: "#F6F2E9",
            ink: "#141414",
            muted: "#4F4A42",
            border: "#141414",
            accent: "#1B3BFF",
            pillBg: "#141414",
            pillInk: "#E8FF47"
          }
        : {
            bg: "#FAF7F0",
            ink: "#1B1917",
            muted: "#57524B",
            border: "rgba(27, 25, 23, 0.22)",
            accent: "#C84B24",
            pillBg: "#1B1917",
            pillInk: "#FAF7F0"
          };

  const panelBody = (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        height: embedded ? "100%" : "min(560px, 76dvh)",
        background: palette.bg,
        color: palette.ink,
        border: `1.5px solid ${palette.border}`,
        boxShadow: embedded ? "none" : "0 24px 64px -18px rgba(0,0,0,0.28)",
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
          padding: "0.85rem 1rem",
          borderBottom: `1px solid ${palette.border}`
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "0.65rem" }}>
          <div style={{ width: 34, height: 34, flexShrink: 0 }}>
            <EnixMascotAnimatedSvg mood={mood} />
          </div>
          <div>
            <strong style={{ display: "block", fontSize: "0.94rem", lineHeight: 1.1 }}>
              Steve · ENIX
            </strong>
            <span style={{ fontSize: "0.74rem", color: palette.muted }}>
              {isSending
                ? "Steve está pensando..."
                : mode === "ai"
                  ? "Asesor comercial IA activo"
                  : "Asesor comercial interactivo"}
            </span>
          </div>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
          <a
            href="/create-project/"
            style={{
              fontSize: "0.72rem",
              fontFamily: "'JetBrains Mono Variable', monospace",
              textTransform: "uppercase",
              letterSpacing: "0.06em",
              color: palette.accent,
              textDecoration: "none",
              borderBottom: `1px solid ${palette.accent}`
            }}
          >
            Ver ficha →
          </a>
          {!embedded && (
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Cerrar asistente Steve"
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

      {/* Messages */}
      <div
        ref={scrollRef}
        style={{
          flex: 1,
          overflowY: "auto",
          padding: "1rem",
          display: "flex",
          flexDirection: "column",
          gap: "0.75rem"
        }}
      >
        {messages.length === 0 && !pendingText ? (
          <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
            <p style={{ margin: 0, fontSize: "0.92rem", lineHeight: 1.5 }}>
              Hola, soy <strong>Steve</strong>. Cuéntame qué quieres construir, rescatar o hacer crecer y te propongo un punto de partida concreto — sin formularios largos.
            </p>
            <div style={{ display: "flex", flexWrap: "wrap", gap: "0.45rem" }}>
              {STARTERS.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => void sendMessage(s)}
                  style={{
                    textAlign: "left",
                    padding: "0.5rem 0.7rem",
                    fontSize: "0.8rem",
                    background: "transparent",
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
                  maxWidth: "88%",
                  padding: "0.65rem 0.85rem",
                  fontSize: "0.88rem",
                  lineHeight: 1.5,
                  background: m.role === "user" ? palette.pillBg : "rgba(0,0,0,0.045)",
                  color: m.role === "user" ? palette.pillInk : palette.ink,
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
                  maxWidth: "88%",
                  padding: "0.65rem 0.85rem",
                  fontSize: "0.88rem",
                  background: palette.pillBg,
                  color: palette.pillInk,
                  opacity: 0.75
                }}
              >
                {pendingText}
              </div>
            )}
            {isSending && (
              <div style={{ fontSize: "0.8rem", color: palette.muted, fontStyle: "italic" }}>
                Steve está pensando...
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
            {showContactCard && draft && (
              <InlineContactCard
                draft={draft}
                sourcePage={pageId}
                onDraftUpdated={(updated) => setDraft(updated)}
                onContinueChat={() => inputRef.current?.focus()}
              />
            )}
          </>
        )}
        {error && (
          <p role="alert" style={{ margin: 0, fontSize: "0.82rem", color: "#b91c1c" }}>
            {error}
          </p>
        )}
      </div>

      {/* Input */}
      <form
        onSubmit={handleSubmit}
        style={{
          display: "flex",
          gap: "0.5rem",
          padding: "0.75rem",
          borderTop: `1px solid ${palette.border}`
        }}
      >
        <input
          ref={inputRef}
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Cuéntale a Steve qué necesitas..."
          aria-label="Escribe tu mensaje para Steve"
          style={{
            flex: 1,
            padding: "0.6rem 0.75rem",
            border: `1px solid ${palette.border}`,
            background: "#ffffff",
            color: "#141414",
            fontSize: "0.88rem",
            minWidth: 0
          }}
        />
        <button
          type="submit"
          disabled={isSending || !input.trim()}
          style={{
            padding: "0.6rem 1rem",
            background: palette.accent,
            color: "#ffffff",
            border: "none",
            fontWeight: 600,
            fontSize: "0.84rem",
            cursor: "pointer",
            opacity: isSending || !input.trim() ? 0.55 : 1
          }}
        >
          Enviar
        </button>
      </form>
    </div>
  );

  if (embedded) return panelBody;

  return (
    <div style={{ position: "fixed", right: "1.25rem", bottom: "1.25rem", zIndex: 90 }}>
      {open ? (
        <div style={{ width: "min(390px, calc(100vw - 2rem))" }}>{panelBody}</div>
      ) : (
        <button
          type="button"
          onClick={() => setOpen(true)}
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: "0.65rem",
            padding: "0.55rem 1.05rem 0.55rem 0.6rem",
            background: palette.pillBg,
            color: palette.pillInk,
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
          <span>{triggerLabel}</span>
        </button>
      )}
    </div>
  );
}
