import { useLayoutEffect, useRef, type RefObject } from "react";
import { createPortal } from "react-dom";
import { ArrowLeft, Leaf } from "lucide-react";
export default function ClassroomGameStage({
  active,
  title,
  username,
  frame,
  src,
  loaded,
  error,
  status,
  closing,
  onBack,
  onRetry,
  returnFocus,
}: {
  active: boolean;
  title: string;
  username: string;
  frame: RefObject<HTMLIFrameElement | null>;
  src: string;
  loaded: boolean;
  error: string;
  status: string;
  closing: boolean;
  onBack: () => void;
  onRetry: () => void;
  returnFocus: RefObject<HTMLButtonElement | null>;
}) {
  const back = useRef<HTMLButtonElement>(null);
  useLayoutEffect(() => {
    if (!active) return;
    const root = document.getElementById("root");
    const previous = {
      body: document.body.style.overflow,
      html: document.documentElement.style.overflow,
      inert: root?.inert,
      aria: root?.getAttribute("aria-hidden"),
    };
    back.current?.focus();
    document.body.style.overflow = "hidden";
    document.documentElement.style.overflow = "hidden";
    if (root) {
      root.inert = true;
      root.setAttribute("aria-hidden", "true");
    }
    const focusBack = (event: MessageEvent) => {
      if (
        event.origin === location.origin &&
        event.source === frame.current?.contentWindow &&
        event.data?.source === "classroom-arcade" &&
        event.data?.type === "focus-back"
      )
        back.current?.focus();
    };
    window.addEventListener("message", focusBack);
    return () => {
      document.body.style.overflow = previous.body;
      document.documentElement.style.overflow = previous.html;
      if (root) {
        root.inert = previous.inert ?? false;
        if (previous.aria === null || previous.aria === undefined)
          root.removeAttribute("aria-hidden");
        else root.setAttribute("aria-hidden", previous.aria);
      }
      window.removeEventListener("message", focusBack);
      if (returnFocus.current?.isConnected) returnFocus.current.focus();
    };
  }, [active]);
  return createPortal(
    <div
      className="classroom-game-stage"
      hidden={!active}
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onKeyDown={(event) => {
        if (event.key === "Escape") {
          event.preventDefault();
          onBack();
        }
        if (
          event.key === "Tab" &&
          event.shiftKey &&
          event.target === back.current
        ) {
          event.preventDefault();
          frame.current?.contentWindow?.postMessage(
            { type: "classroom-focus-last" },
            location.origin,
          );
        }
      }}
    >
      <header className="classroom-play-header">
        <button
          ref={back}
          className="button secondary"
          onClick={onBack}
          disabled={closing}
        >
          <ArrowLeft size={17} />
          {closing ? "Returning…" : "Back to games"}
        </button>
        <div className="classroom-play-title">
          <span>
            <Leaf size={12} /> MRS. IVERSON’S CLASSROOM
          </span>
          <h2>{title}</h2>
        </div>
        <div className="classroom-play-account">
          <strong>{username}</strong>
          <span role="status">
            {status.includes("waiting")
              ? "Save pending"
              : status.startsWith("Saving")
                ? "Saving…"
                : "Your progress is saved"}
          </span>
        </div>
      </header>
      <div className="classroom-play-surface">
        <iframe
          ref={frame}
          className="classroom-engine"
          src={src}
          title={`${title} play area`}
          scrolling="no"
        />
        {(!loaded || error) && (
          <div className="classroom-game-loading">
            <p role={error ? "alert" : "status"}>
              {error || "Getting your game ready…"}
            </p>
            {error && (
              <button className="button secondary" onClick={onRetry}>
                Reload game
              </button>
            )}
          </div>
        )}
      </div>
    </div>,
    document.body,
  );
}
