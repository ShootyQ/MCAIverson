import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  observePlayerAuth,
  studentSignIn,
  studentSignOut,
  loadPlayer,
  loadArcade,
  saveArcade,
  saveScore,
  loadScores,
  arcadeError,
} from "./arcadeService";
import {
  games,
  validState,
  validScore,
  rankedScores,
  isBetter,
  type Player,
  type Score,
  type GameId,
  type ArcadeState,
} from "./arcadeModel";
const allTables = Array.from({ length: 12 }, (_, i) => i + 1).join("-");
export default function Arcade() {
  const [player, setPlayer] = useState<Player | null>(null),
    [signedIn, setSignedIn] = useState(false),
    [loading, setLoading] = useState(true),
    [username, setUsername] = useState(""),
    [password, setPassword] = useState(""),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [retry, setRetry] = useState(0);
  useEffect(() => {
    let generation = 0;
    const stop = observePlayerAuth(
      async (user) => {
        const current = ++generation;
        setPlayer(null);
        setError("");
        setSignedIn(!!user);
        setLoading(true);
        try {
          if (user) {
            const profile = await loadPlayer(user.uid);
            if (current === generation) {
              if (profile?.active) setPlayer(profile);
              else
                setError(
                  "This account does not have an active student arcade profile. Teachers can create profiles in the Teacher area.",
                );
            }
          }
        } catch (e) {
          if (current === generation) setError(arcadeError(e));
        } finally {
          if (current === generation) setLoading(false);
        }
      },
      (e) => {
        setError(arcadeError(e));
        setLoading(false);
      },
    );
    return () => {
      generation++;
      stop();
    };
  }, [retry]);
  return (
    <>
      <section className="page-title">
        <div className="eyebrow">YOUR MULTIPLICATION ADVENTURE</div>
        <h1>Multiply Arcade</h1>
        <p>
          Four games. Your own farm. A little more confidence with every fact.
        </p>
      </section>
      {loading ? (
        <p role="status">Opening your classroom profile…</p>
      ) : (
        <>
          {error && (
            <p className="auth-error" role="alert">
              {error}
            </p>
          )}
          {!signedIn ? (
            <form
              className="white-panel account-form student-login"
              onSubmit={async (e) => {
                e.preventDefault();
                setBusy(true);
                setError("");
                try {
                  await studentSignIn(username, password);
                  setPassword("");
                } catch (e) {
                  setError(arcadeError(e));
                } finally {
                  setBusy(false);
                }
              }}
            >
              <h2>Student sign-in</h2>
              <p>Use the username and password your teacher gave you.</p>
              <label>
                Username
                <input
                  autoCapitalize="none"
                  autoComplete="username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  required
                />
              </label>
              <label>
                Password
                <input
                  type="password"
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
              </label>
              <button className="button primary" disabled={busy}>
                {busy ? "Signing in…" : "Sign in to play"}
              </button>
              <p>
                Need a password or profile? Ask your teacher.{" "}
                <Link to="/teacher">Teacher sign-in</Link>
              </p>
            </form>
          ) : (
            <>
              <div className="teacher-session">
                <div>
                  <strong>{player?.username ?? "Signed-in account"}</strong>
                  <span>Student arcade · private class scoreboard</span>
                </div>
                <button
                  className="button secondary"
                  disabled={busy}
                  onClick={async () => {
                    setBusy(true);
                    try {
                      await studentSignOut();
                    } catch (e) {
                      setError(arcadeError(e));
                    } finally {
                      setBusy(false);
                    }
                  }}
                >
                  Sign out
                </button>
                {!player && (
                  <button
                    className="button secondary"
                    onClick={() => setRetry((v) => v + 1)}
                  >
                    Retry profile
                  </button>
                )}
              </div>
              {player && <PlayerArcade key={player.uid} player={player} />}
            </>
          )}
        </>
      )}
    </>
  );
}
function PlayerArcade({ player }: { player: Player }) {
  const frame = useRef<HTMLIFrameElement>(null),
    revision = useRef(0),
    initial = useRef<ArcadeState>({}),
    latest = useRef<ArcadeState | null>(null),
    running = useRef(false),
    timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined),
    mounted = useRef(true);
  const [ready, setReady] = useState(false),
    [error, setError] = useState(""),
    [status, setStatus] = useState("Loading your saved games…"),
    [scoreNotice, setScoreNotice] = useState(""),
    [scoreVersion, setScoreVersion] = useState(0),
    [loadRetry, setLoadRetry] = useState(0);
  const pendingKey = `mca-arcade-pending:${player.uid}`;
  const scoreKey = `mca-arcade-results:${player.uid}`;
  const scoreQueue = useRef<
    Record<string, { game: GameId; value: number; board: string }>
  >({});
  const savingScores = useRef(false);
  function keepScores() {
    try {
      localStorage.setItem(scoreKey, JSON.stringify(scoreQueue.current));
    } catch {
      if (mounted.current)
        setScoreNotice(
          "This browser cannot keep an offline score backup. Keep this tab open until scores sync.",
        );
    }
  }
  async function flushScores() {
    if (savingScores.current) return;
    savingScores.current = true;
    try {
      while (Object.keys(scoreQueue.current).length) {
        const [key, result] = Object.entries(scoreQueue.current)[0];
        await saveScore(player, result.game, result.value, result.board);
        if (scoreQueue.current[key] === result) delete scoreQueue.current[key];
        keepScores();
        if (mounted.current) setScoreVersion((v) => v + 1);
      }
      if (mounted.current)
        setScoreNotice("Your personal bests are up to date.");
    } catch (e) {
      if (mounted.current)
        setScoreNotice(`Scores are waiting to sync: ${arcadeError(e)}`);
    } finally {
      savingScores.current = false;
    }
  }
  async function flush() {
    if (running.current || !latest.current) return;
    running.current = true;
    try {
      while (latest.current) {
        const snapshot = latest.current;
        latest.current = null;
        try {
          revision.current = await saveArcade(
            player.uid,
            snapshot,
            revision.current,
          );
          if (latest.current) {
            try {
              localStorage.setItem(
                pendingKey,
                JSON.stringify({
                  state: latest.current,
                  revision: revision.current,
                }),
              );
            } catch {}
          }
          if (!latest.current) {
            try {
              localStorage.removeItem(pendingKey);
            } catch {}
            if (mounted.current) setStatus("Saved to your profile.");
          }
        } catch (e) {
          latest.current = latest.current ?? snapshot;
          throw e;
        }
      }
    } catch (e) {
      if (mounted.current) {
        setError(arcadeError(e));
        setStatus(
          "Game changes are waiting to sync. Keep this tab open or retry before switching devices.",
        );
      }
    } finally {
      running.current = false;
    }
  }
  useEffect(() => {
    mounted.current = true;
    let cancelled = false;
    setReady(false);
    setError("");
    loadArcade(player.uid)
      .then((saved) => {
        if (cancelled) return;
        revision.current = saved.revision;
        initial.current = saved.state;
        try {
          const pending = JSON.parse(
            localStorage.getItem(pendingKey) || "null",
          );
          if (pending && validState(pending.state)) {
            if (pending.revision === saved.revision) {
              initial.current = pending.state;
              latest.current = pending.state;
              void flush();
            } else {
              localStorage.setItem(
                `${pendingKey}:conflict:${Date.now()}`,
                JSON.stringify(pending),
              );
              localStorage.removeItem(pendingKey);
              setError(
                "Unsynced changes from another session are saved on this browser. The cloud version is loaded; ask your teacher before clearing browser data.",
              );
            }
          }
        } catch {
          /* cloud state is still available */
        }
        try {
          const savedResults = JSON.parse(
            localStorage.getItem(scoreKey) || "{}",
          );
          if (savedResults && typeof savedResults === "object")
            for (const result of Object.values(savedResults) as {
              game: GameId;
              value: number;
              board: string;
            }[]) {
              if (result && validScore(result.game, result.value, result.board))
                scoreQueue.current[`${result.game}_${result.board}`] = result;
            }
          if (Object.keys(scoreQueue.current).length) void flushScores();
        } catch {}
        setReady(true);
        setStatus(
          latest.current
            ? "Recovered changes are waiting to sync."
            : "Your saved games are ready.",
        );
      })
      .catch((e) => {
        if (!cancelled) {
          setError(arcadeError(e));
          setStatus(
            "Games have not opened because your profile could not load.",
          );
        }
      });
    return () => {
      cancelled = true;
      mounted.current = false;
      clearTimeout(timer.current);
      void flush();
    };
  }, [player.uid, loadRetry]);
  useEffect(() => {
    function receive(event: MessageEvent) {
      if (
        event.origin !== location.origin ||
        event.source !== frame.current?.contentWindow ||
        event.data?.source !== "classroom-arcade"
      )
        return;
      const data = event.data;
      if (data.type === "ready") {
        frame.current?.contentWindow?.postMessage(
          { type: "classroom-init", state: initial.current },
          location.origin,
        );
      }
      if (data.type === "state" && validState(data.state)) {
        latest.current = data.state;
        setStatus("Saving your game…");
        try {
          localStorage.setItem(
            pendingKey,
            JSON.stringify({ state: data.state, revision: revision.current }),
          );
        } catch {
          setError(
            "This browser cannot keep an offline backup. Keep the tab open until your game is saved.",
          );
        }
        clearTimeout(timer.current);
        timer.current = setTimeout(() => void flush(), 800);
      }
      if (
        data.type === "result" &&
        validScore(data.game, data.value, data.board)
      ) {
        const key = `${data.game}_${data.board}`;
        const previous = scoreQueue.current[key];
        if (isBetter(data.game, data.value, previous?.value))
          scoreQueue.current[key] = {
            game: data.game,
            value: data.value,
            board: data.board,
          };
        keepScores();
        void flushScores();
      }
      if (data.type === "error")
        setError("A game file could not load. Reload the arcade to try again.");
    }
    window.addEventListener("message", receive);
    return () => window.removeEventListener("message", receive);
  }, [player.uid]);
  return (
    <>
      <div className="arcade-save">
        <p role="status">{status}</p>
        {error && (
          <p className="auth-error" role="alert">
            {error}
          </p>
        )}
        {error && (
          <button
            className="button secondary"
            onClick={() => {
              setError("");
              if (ready) void flush();
              else setLoadRetry((v) => v + 1);
            }}
          >
            {ready ? "Retry save" : "Retry loading games"}
          </button>
        )}
      </div>
      {ready && (
        <iframe
          key={loadRetry}
          ref={frame}
          className="arcade-frame"
          src={`${import.meta.env.BASE_URL}arcade/index.html`}
          title={`${player.username}’s multiplication games`}
          allow="fullscreen"
        />
      )}
      <p role="status" className="fine-print">
        {scoreNotice}
      </p>
      {scoreNotice.startsWith("Scores are waiting") && (
        <button className="button secondary" onClick={() => void flushScores()}>
          Retry score sync
        </button>
      )}
      <Scoreboard uid={player.uid} version={scoreVersion} />
    </>
  );
}
export function Scoreboard({ uid, version }: { uid: string; version: number }) {
  const [game, setGame] = useState<GameId>("earth"),
    [board, setBoard] = useState(allTables),
    [scores, setScores] = useState<Score[]>([]),
    [error, setError] = useState(""),
    [loading, setLoading] = useState(true),
    [refresh, setRefresh] = useState(0);
  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setScores([]);
    setError("");
    loadScores(game, board)
      .then((rows) => {
        if (!cancelled) setScores(rankedScores(rows, game));
      })
      .catch((e) => {
        if (!cancelled) setError(arcadeError(e));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [game, board, version, refresh]);
  return (
    <section className="scoreboard white-panel">
      <div className="eyebrow">OUR CLASSROOM PERSONAL BESTS</div>
      <h2>Class scoreboard</h2>
      <p>
        Visible to the signed-in class. Usernames only. Each game and table
        selection has its own board.
      </p>
      <div className="score-filters">
        <label>
          Game
          <select
            aria-label="Game"
            value={game}
            onChange={(e) => {
              const g = e.target.value as GameId;
              setGame(g);
              setBoard(g === "farm" ? "all" : g === "trials" ? "1" : allTables);
            }}
          >
            {Object.entries(games).map(([id, g]) => (
              <option key={id} value={id}>
                {g.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          Times tables
          <select
            aria-label="Times tables"
            value={board}
            onChange={(e) => setBoard(e.target.value)}
          >
            {game === "farm" ? (
              <option value="all">All farm facts</option>
            ) : (
              <>
                <option value={game === "trials" ? "mixed" : allTables}>
                  All 1–12 tables
                </option>
                {Array.from({ length: 12 }, (_, i) => (
                  <option key={i} value={String(i + 1)}>
                    {i + 1} times table
                  </option>
                ))}
                {![
                  "mixed",
                  allTables,
                  ...Array.from({ length: 12 }, (_, i) => String(i + 1)),
                ].includes(board) && (
                  <option value={board}>
                    {board.split("-").join(", ")} tables
                  </option>
                )}
              </>
            )}
          </select>
        </label>
        <button
          className="button secondary"
          onClick={() => setRefresh((v) => v + 1)}
        >
          Refresh scores
        </button>
      </div>
      {game !== "farm" && game !== "trials" && (
        <details className="score-table-options">
          <summary>Choose a set of times tables</summary>
          <p>Match the tables you selected in your game.</p>
          <div className="score-table-picker">
            {Array.from({ length: 12 }, (_, i) => i + 1).map((table) => {
              const selected = board.split("-").map(Number);
              const checked = selected.includes(table);
              return (
                <label key={table}>
                  <input
                    type="checkbox"
                    checked={checked}
                    disabled={checked && selected.length === 1}
                    onChange={() => {
                      const next = checked
                        ? selected.filter((n) => n !== table)
                        : [...selected, table];
                      setBoard(next.sort((a, b) => a - b).join("-"));
                    }}
                  />
                  {table}s
                </label>
              );
            })}
          </div>
        </details>
      )}
      {loading ? (
        <p role="status">Loading scores…</p>
      ) : error ? (
        <p className="auth-error" role="alert">
          {error}
        </p>
      ) : scores.length ? (
        <ol className="score-list">
          {scores.map((s, index) => (
            <li key={s.uid} className={s.uid === uid ? "your-score" : ""}>
              <span>
                #
                {index > 0 && scores[index - 1].value === s.value
                  ? scores.findIndex((row) => row.value === s.value) + 1
                  : index + 1}
              </span>
              <strong>
                {s.username}
                {s.uid === uid ? " (you)" : ""}
              </strong>
              <span>
                {game === "trials"
                  ? `${(s.value / 1000).toFixed(2)}s`
                  : s.value.toLocaleString()}
              </span>
            </li>
          ))}
        </ol>
      ) : (
        <p>
          No scores on this board yet. Finish a game to add your personal best.
        </p>
      )}
      <p className="fine-print">
        {games[game].metric}. Your best result stays on the board. Farm resets
        do not erase earlier personal bests.
      </p>
    </section>
  );
}
