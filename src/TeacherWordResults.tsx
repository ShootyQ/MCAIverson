import { studentWords, clearTeacherCache } from "./teacherData";
import { useEffect, useState } from "react";
import {
  loadWordAttempts,
  wordPracticeError,
  type SavedWordAttempt,
} from "./wordPracticeService";
export default function TeacherWordResults({
  uid,
  student = false,
}: {
  uid: string;
  student?: boolean;
}) {
  const [rows, setRows] = useState<SavedWordAttempt[]>([]),
    [loading, setLoading] = useState(true),
    [error, setError] = useState(""),
    [retry, setRetry] = useState(0);
  useEffect(() => {
    let disposed = false;
    setRows([]);
    setLoading(true);
    setError("");
    (student ? loadWordAttempts(uid) : studentWords(uid))
      .then((data) => {
        if (!disposed) setRows(data);
      })
      .catch((e) => {
        if (!disposed) setError(wordPracticeError(e));
      })
      .finally(() => {
        if (!disposed) setLoading(false);
      });
    return () => {
      disposed = true;
    };
  }, [uid, retry]);
  return (
    <section className="teacher-word-results white-panel">
      <div className="eyebrow">WORDS & MEANINGS</div>
      <h3>{student ? "Your saved word practice" : "Spelling game practice"}</h3>
      <p>
        Latest 200 completed words. Hint-assisted spelling is shown separately
        from independent spelling.
      </p>
      <button
        className="button secondary"
        onClick={() => {
          clearTeacherCache();
          setRetry((n) => n + 1);
        }}
      >
        {student ? "Refresh my word practice" : "Refresh spelling results"}
      </button>
      {loading ? (
        <p role="status">Loading spelling results…</p>
      ) : error ? (
        <p role="alert" className="auth-error">
          {error}
        </p>
      ) : !rows.length ? (
        <p>No spelling game practice saved yet.</p>
      ) : (
        <>
          <p>
            {rows.length} words practiced ·{" "}
            {rows.filter((r) => r.spellingCorrect && !r.assisted).length}{" "}
            independent spelling answers ·{" "}
            {
              rows.filter((r) => r.game === "detective" && r.meaningCorrect)
                .length
            }{" "}
            meanings matched.
          </p>
          <details>
            <summary>View practiced words</summary>
            <div className="word-result-list">
              {rows.map((r) => (
                <div key={r.id}>
                  <strong>{r.word}</strong>
                  <span>
                    {r.game === "detective"
                      ? "Word Detective"
                      : "Letter Garden"}{" "}
                    · {r.group === "blue" ? "Blue" : "Red"} Group · {r.listId}
                  </span>
                  <p>
                    {r.spellingCorrect
                      ? r.assisted
                        ? "Spelled with a hint"
                        : "Spelled independently"
                      : "Review spelling"}
                    {r.game === "detective"
                      ? ` · ${r.meaningCorrect ? "Meaning matched" : "Review meaning"}`
                      : ""}
                  </p>
                  <time dateTime={r.updatedAt ?? undefined}>
                    {r.updatedAt
                      ? new Date(r.updatedAt).toLocaleString("en-US", {
                          dateStyle: "medium",
                          timeStyle: "short",
                        })
                      : "Date unavailable"}
                  </time>
                </div>
              ))}
            </div>
          </details>
        </>
      )}
    </section>
  );
}
