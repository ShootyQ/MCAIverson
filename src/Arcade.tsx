import StudentAssignments, { useAssignmentCredits } from "./StudentAssignments";
import type { Assignment } from "./learningModules";
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Rocket, Flag, Leaf, Orbit, ArrowRight } from "lucide-react";
import ClassroomGameStage from "./ClassroomGameStage";
import { mathAdventures, type GameRoute } from "./mathAdventures";
import { summarizeMath } from "./studentResults";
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
        <h1>Math adventures</h1>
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
              <div className="teacher-session arcade-student-session">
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
    [loadRetry, setLoadRetry] = useState(0),
    [activeGame, setActiveGame] = useState<GameRoute | null>(null),
    [hasLaunched, setHasLaunched] = useState(false),
    [engineLoaded, setEngineLoaded] = useState(false),
    [engineError, setEngineError] = useState(""),
    [engineKey, setEngineKey] = useState(0),
    [closing, setClosing] = useState(false),
    [snapshot, setSnapshot] = useState<ArcadeState>({});
  const [assignment, setAssignment] = useState<Assignment | null>(null);
  const assignmentRef = useRef<Assignment | null>(null);
  const credits = useAssignmentCredits(player.uid);
  const gameRef = useRef<GameRoute>("play");
  const loadedRef = useRef(false);
  const launcher = useRef<HTMLButtonElement | null>(null);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | undefined>(
    undefined,
  );
  const currentGame = mathAdventures.find(
    (game) => game.route === (activeGame ?? gameRef.current),
  )!;
  const report = summarizeMath(snapshot);
  function launch(
    game: GameRoute,
    button: HTMLButtonElement,
    assigned: Assignment | null = null,
  ) {
    if (assigned || assignmentRef.current) {
      loadedRef.current = false;
      setEngineLoaded(false);
      setEngineKey((v) => v + 1);
    }
    assignmentRef.current = assigned;
    setAssignment(assigned);
    launcher.current = button;
    gameRef.current = game;
    setClosing(false);
    if (engineError) {
      setEngineKey((v) => v + 1);
      setEngineLoaded(false);
      loadedRef.current = false;
    }
    setEngineError("");
    setHasLaunched(true);
    setActiveGame(game);
    if (loadedRef.current)
      frame.current?.contentWindow?.postMessage(
        { type: "classroom-play", game },
        location.origin,
      );
  }
  function backToGames() {
    if (!loadedRef.current) {
      setHasLaunched(false);
      setActiveGame(null);
      setClosing(false);
      return;
    }
    setClosing(true);
    frame.current?.contentWindow?.postMessage(
      { type: "classroom-close" },
      location.origin,
    );
    closeTimer.current = setTimeout(() => {
      setHasLaunched(false);
      setActiveGame(null);
      setEngineLoaded(false);
      loadedRef.current = false;
      setClosing(false);
    }, 2500);
  }
  function queueState(state: ArcadeState) {
    initial.current = state;
    setSnapshot(state);
    latest.current = state;
    setStatus("Saving your game…");
    try {
      localStorage.setItem(
        pendingKey,
        JSON.stringify({ state, revision: revision.current }),
      );
    } catch {
      setError(
        "This browser cannot keep an offline backup. Keep the tab open until your game is saved.",
      );
    }
    clearTimeout(timer.current);
    timer.current = setTimeout(() => void flush(), 800);
  }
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
        setSnapshot(initial.current);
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
      clearTimeout(closeTimer.current);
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
          {
            type: "classroom-init",
            state: initial.current,
            game: gameRef.current,
            assignment: assignmentRef.current
              ? { tables: assignmentRef.current.tables }
              : null,
          },
          location.origin,
        );
      }
      if (
        data.type === "attempt" &&
        !frame.current?.closest("[hidden]") &&
        assignmentRef.current &&
        data.game ===
          mathAdventures.find((g) => g.route === gameRef.current)?.id &&
        typeof data.eventId === "string" &&
        /^[a-zA-Z0-9_-]{1,80}$/.test(data.eventId)
      )
        credits.record(assignmentRef.current.id, data.eventId);
      if (data.type === "loaded") {
        loadedRef.current = true;
        setEngineLoaded(true);
        setEngineError("");
      }
      if (data.type === "state" && validState(data.state))
        queueState(data.state);
      if (data.type === "leave" && validState(data.state)) {
        clearTimeout(closeTimer.current);
        if (JSON.stringify(data.state) !== JSON.stringify(initial.current))
          queueState(data.state);
        void flush();
        setActiveGame(null);
        setClosing(false);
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
        setEngineError(
          "This game could not load. Reload it, or return to choose another adventure.",
        );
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
        <>
          {credits.feedback}
          <StudentAssignments
            uid={player.uid}
            kind="math"
            version={credits.version}
            onLaunch={(a, button) => {
              const route = mathAdventures.find((g) => g.id === a.game)?.route;
              if (route && button) launch(route, button, a);
            }}
          />
          <section
            className="math-adventures"
            aria-labelledby="math-adventures-title"
          >
            <div className="section-heading">
              <div>
                <div className="eyebrow">
                  A LITTLE PRACTICE, A LOT OF POSSIBILITY
                </div>
                <h2 id="math-adventures-title">Choose your math adventure.</h2>
                <p>
                  Practice the 1–12 times tables in a way that feels like you.
                </p>
              </div>
              <span className="math-adventure-note">Learn. Play. Grow.</span>
            </div>
            <div className="math-game-grid">
              {mathAdventures.map((game) => {
                const Icon = {
                  rocket: Rocket,
                  flag: Flag,
                  leaf: Leaf,
                  orbit: Orbit,
                }[game.icon];
                return (
                  <article
                    className={`math-game-card tone-${game.tone}`}
                    key={game.route}
                  >
                    <span className="math-game-icon">
                      <Icon size={30} />
                    </span>
                    <span className="eyebrow">{game.tag}</span>
                    <h3>{game.title}</h3>
                    <p>{game.description}</p>
                    <button
                      className="button primary"
                      onClick={(event) =>
                        launch(game.route, event.currentTarget)
                      }
                    >
                      Play {game.title}
                      <ArrowRight size={16} />
                    </button>
                  </article>
                );
              })}
            </div>
          </section>
          <details className="native-math-progress">
            <summary>Your math progress</summary>
            <div className="result-stats">
              <div>
                <strong>{report.farmMastered}/144</strong>
                <span>Farm facts mastered</span>
              </div>
              <div>
                <strong>{report.arcadeGoals}/144</strong>
                <span>Arcade practice goals met</span>
              </div>
              <div>
                <strong>{report.animalsEarned}</strong>
                <span>Farm animals earned</span>
              </div>
            </div>
            <p>
              Farm facts grow through five fast, unaided correct answers. Earth
              Defense and Fact Racers share a goal of two independent answers
              for each fact.
            </p>
            <div className="native-table-progress">
              {report.tables.map((table) => (
                <div key={table.table}>
                  <strong>{table.table}s</strong>
                  <span>Farm: {table.farmMastered}/12 mastered</span>
                  <span>Arcade: {table.arcadeGoals}/12 goals met</span>
                </div>
              ))}
            </div>
          </details>
        </>
      )}
      {hasLaunched && (
        <ClassroomGameStage
          key={engineKey}
          active={activeGame !== null}
          title={
            assignment
              ? `${currentGame.title} · ${assignment.title}`
              : currentGame.title
          }
          username={player.username}
          frame={frame}
          src={`${import.meta.env.BASE_URL}arcade/index.html?classroom=1`}
          loaded={engineLoaded}
          error={engineError}
          status={status}
          closing={closing}
          onBack={backToGames}
          onRetry={() => {
            loadedRef.current = false;
            setEngineLoaded(false);
            setEngineError("");
            setEngineKey((v) => v + 1);
          }}
          returnFocus={launcher}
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
