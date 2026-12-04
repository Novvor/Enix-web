import { Suspense, lazy, useState } from "react";
import { MessageSquare } from "lucide-react";

const LazySteveLiveDrawer = lazy(() => import("./SteveLiveDrawer"));

interface Props {
  pageId: string;
  lang?: "es" | "en";
}

/**
 * Ultra-lightweight deferred launcher for Steve.
 * Avoids eagerly hydrating SteveLiveDrawer, assistant-client, and assistant.css
 * on pages where the visitor hasn't opened Steve yet.
 */
export default function SteveLauncher({ pageId, lang = "es" }: Props) {
  const [activated, setActivated] = useState(false);

  if (activated) {
    return (
      <Suspense fallback={null}>
        <LazySteveLiveDrawer
          theme="living"
          initialOpen={true}
          pageId={pageId}
          lang={lang}
        />
      </Suspense>
    );
  }

  return (
    <div
      style={{
        position: "fixed",
        right: "1rem",
        bottom: "1rem",
        zIndex: 80
      }}
    >
      <button
        type="button"
        onClick={() => setActivated(true)}
        aria-label={lang === "en" ? "Open Steve commercial assistant" : "Abrir asistente comercial Steve"}
        style={{
          display: "inline-flex",
          alignItems: "center",
          gap: "0.55rem",
          padding: "0.62rem 1.05rem",
          background: "#161414",
          color: "#F8F5EF",
          border: "1px solid rgba(255, 255, 255, 0.18)",
          borderRadius: "999px",
          cursor: "pointer",
          boxShadow: "0 12px 32px -10px rgba(0, 0, 0, 0.45)",
          fontWeight: 600,
          fontSize: "0.86rem",
          letterSpacing: "-0.01em"
        }}
      >
        <MessageSquare size={16} strokeWidth={1.8} style={{ color: "#E8451E" }} />
        <span>{lang === "en" ? "Talk to Steve" : "Hablar con Steve"}</span>
      </button>
    </div>
  );
}
