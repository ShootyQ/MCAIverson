import { Link } from "react-router-dom";
import { useEffect, useState } from "react";
import {
  createPlayer,
  listPlayers,
  setPlayerActive,
  arcadeError,
} from "./arcadeService";
import type { Player } from "./arcadeModel";
import rules from "../firestore.rules?raw";
export default function StudentRoster({
  initialPlayers,
}: { initialPlayers?: Player[] } = {}) {
  const [players, setPlayers] = useState<Player[]>(initialPlayers ?? []),
    [username, setUsername] = useState(""),
    [password, setPassword] = useState(""),
    [busy, setBusy] = useState(false),
    [message, setMessage] = useState(""),
    [error, setError] = useState("");
  const load = () =>
    listPlayers()
      .then(setPlayers)
      .catch((e) => setError(arcadeError(e)));
  useEffect(() => {
    if (!initialPlayers) void load();
  }, []);
  return (
    <section id="student-accounts" className="student-roster white-panel">
      <h2>Student arcade profiles</h2>
      <p>
        Create a unique classroom username and give the password to that
        student. No student email inbox is needed. Use nicknames rather than
        full names; usernames appear on the class scoreboard.
      </p>
      {error && (
        <p className="auth-error" role="alert">
          {error}
        </p>
      )}
      <details className="rules-setup">
        <summary>Database setup: publish classroom access rules</summary>
        <p>
          Open{" "}
          <a
            href="https://console.firebase.google.com/project/mcaiverson/firestore/rules"
            target="_blank"
            rel="noreferrer"
          >
            Firebase → Firestore → Rules
          </a>
          , replace the existing rules with these, and click Publish. These
          rules restrict student records to their owner and keep scoreboards
          class-only.
        </p>
        <textarea
          aria-label="Classroom Firestore rules"
          readOnly
          value={rules}
          rows={12}
        />
        <button
          className="button secondary"
          onClick={() =>
            navigator.clipboard
              .writeText(rules)
              .then(() =>
                setMessage(
                  "Rules copied. Paste them into the Firebase Rules editor.",
                ),
              )
              .catch(() =>
                setError("Select the rules text and copy it manually."),
              )
          }
        >
          Copy rules
        </button>
      </details>
      <form
        className="account-form"
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          setError("");
          setMessage("");
          try {
            const player = await createPlayer(username, password);
            setUsername("");
            setPassword("");
            setMessage(
              `Created ${player.username}. Give this student the password you chose.`,
            );
            await load();
            window.dispatchEvent(new Event("classroom-roster-updated"));
          } catch (error) {
            setError(arcadeError(error));
          } finally {
            setBusy(false);
          }
        }}
      >
        <label>
          New student username
          <input
            autoComplete="off"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            required
            minLength={3}
            maxLength={24}
            pattern="[a-zA-Z][a-zA-Z0-9_-]{2,23}"
          />
        </label>
        <label>
          Student password
          <input
            type="password"
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            minLength={8}
          />
        </label>
        <button className="button primary" disabled={busy}>
          {busy ? "Creating profile…" : "Create student profile"}
        </button>
      </form>
      <p role="status">{message}</p>
      <button
        className="button secondary"
        disabled={busy}
        onClick={() => {
          setError("");
          void load();
        }}
      >
        Refresh profiles
      </button>
      <ul className="roster-list">
        {players.map((p) => (
          <li key={p.uid}>
            <Link
              className="text-link"
              to={`/teacher/students/${encodeURIComponent(p.uid)}`}
            >
              <strong>{p.username}</strong> · View results
            </Link>
            <span>{p.active ? "Active" : "Inactive"}</span>
            <button
              className="button secondary"
              disabled={busy}
              onClick={async () => {
                setBusy(true);
                setError("");
                try {
                  await setPlayerActive(p.uid, !p.active);
                  await load();
                  window.dispatchEvent(new Event("classroom-roster-updated"));
                } catch (e) {
                  setError(arcadeError(e));
                } finally {
                  setBusy(false);
                }
              }}
            >
              {p.active ? "Deactivate" : "Reactivate"}
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
