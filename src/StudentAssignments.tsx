import { useEffect, useState, useRef } from "react";
import {
  loadAssignments,
  creditAssignment,
  assignmentError,
} from "./assignmentService";
import {
  activityNames,
  assignmentStatus,
  isWordGame,
  type AssignedActivity,
  type Assignment,
} from "./learningModules";
export function useAssignmentCredits(uid: string) {
  type Credit = { assignmentId: string; eventId: string };
  const [notice, setNotice] = useState(""),
    [version, setVersion] = useState(0);
  const memory = useRef<Record<string, Credit[]>>({}),
    running = useRef(new Set<string>()),
    current = useRef(uid);
  current.current = uid;
  const key = `mca-assignment-pending:${uid}`;
  function pending(): Credit[] {
    let stored: Credit[] = [];
    try {
      const data = JSON.parse(localStorage.getItem(key) || "[]");
      if (Array.isArray(data))
        stored = data.filter(
          (e) =>
            typeof e.assignmentId === "string" && typeof e.eventId === "string",
        );
    } catch {}
    return [
      ...new Map(
        [...stored, ...(memory.current[uid] ?? [])].map((e) => [e.eventId, e]),
      ).values(),
    ];
  }
  async function retry() {
    if (running.current.has(uid)) return;
    running.current.add(uid);
    const attempted = new Set<string>();
    let failure = "";
    try {
      while (true) {
        const item = pending().find((e) => !attempted.has(e.eventId));
        if (!item) break;
        attempted.add(item.eventId);
        try {
          await creditAssignment(uid, item.assignmentId, item.eventId);
          const remaining = pending().filter((e) => e.eventId !== item.eventId);
          memory.current[uid] = remaining;
          try {
            localStorage.setItem(key, JSON.stringify(remaining));
          } catch {
            failure =
              "Browser backup unavailable. Keep this page open until all credits sync.";
          }
        } catch (e) {
          failure = `Assignment progress is waiting to sync. ${assignmentError(e)}`;
        }
      }
    } finally {
      running.current.delete(uid);
      if (current.current === uid) {
        setNotice(failure);
        setVersion((n) => n + 1);
      }
    }
  }
  useEffect(() => {
    setNotice("");
    void retry();
    const online = () => void retry();
    window.addEventListener("online", online);
    return () => window.removeEventListener("online", online);
  }, [uid]);
  function record(assignmentId: string, eventId: string) {
    const items = pending();
    if (!items.some((e) => e.eventId === eventId))
      items.push({ assignmentId, eventId });
    memory.current[uid] = items;
    try {
      localStorage.setItem(key, JSON.stringify(items));
    } catch {
      setNotice(
        "This browser cannot keep an offline assignment backup. Keep this page open until practice syncs.",
      );
    }
    void retry();
  }
  return {
    record,
    version,
    feedback: notice ? (
      <div role="status" className="auth-error">
        <p>{notice}</p>
        <button className="button secondary" onClick={() => void retry()}>
          Retry assignment sync
        </button>
        <button
          className="button secondary"
          onClick={() => {
            memory.current[uid] = [];
            localStorage.removeItem(key);
            setNotice("Pending assignment credits discarded.");
          }}
        >
          Discard pending credits
        </button>
      </div>
    ) : null,
  };
}
export default function StudentAssignments({
  uid,
  kind,
  onLaunch,
  version = 0,
}: {
  uid: string;
  kind: "math" | "words";
  onLaunch: (a: Assignment, button: HTMLButtonElement) => void;
  version?: number;
}) {
  const [rows, setRows] = useState<AssignedActivity[]>([]),
    [error, setError] = useState(""),
    [loading, setLoading] = useState(true),
    [retry, setRetry] = useState(0);
  useEffect(() => {
    let disposed = false;
    setLoading(true);
    setError("");
    loadAssignments(uid)
      .then((r) => {
        if (!disposed) setRows(r);
      })
      .catch((e) => {
        if (!disposed) setError(assignmentError(e));
      })
      .finally(() => {
        if (!disposed) setLoading(false);
      });
    return () => {
      disposed = true;
    };
  }, [uid, version, retry]);
  return (
    <section className="student-assignments white-panel">
      <h2>From your teacher</h2>
      {loading ? (
        <p role="status">Loading assigned practice…</p>
      ) : error ? (
        <>
          <p role="alert">{error}</p>
          <button
            className="button secondary"
            onClick={() => setRetry((n) => n + 1)}
          >
            Retry assignments
          </button>
        </>
      ) : (
        <>
          {!rows.some(
            (r) =>
              !r.assignment.archived &&
              isWordGame(r.assignment.game) === (kind === "words"),
          ) && (
            <p>
              No assigned {kind === "words" ? "word" : "math"} practice yet. You
              can still choose your own practice.
            </p>
          )}
          <div className="assignment-card-grid">
            {rows
              .filter(
                (r) =>
                  !r.assignment.archived &&
                  isWordGame(r.assignment.game) === (kind === "words"),
              )
              .map(({ assignment: a, progress: p }) => (
                <article key={a.id}>
                  <span className="status-pill">{assignmentStatus(a, p)}</span>
                  <h3>{a.title}</h3>
                  <p>
                    {activityNames[a.game]} ·{" "}
                    {a.target
                      ? `${p.count}/${a.target} ${kind === "math" ? "facts answered" : "words practiced"}`
                      : `${p.count} practiced · No target`}
                  </p>
                  {a.instructions && <p>{a.instructions}</p>}
                  {a.dueDate && (
                    <p>Due {a.dueDate} · practice stays available</p>
                  )}
                  <button
                    className="button primary"
                    onClick={(event) => onLaunch(a, event.currentTarget)}
                  >
                    Practice assignment
                  </button>
                </article>
              ))}
          </div>
        </>
      )}
    </section>
  );
}
