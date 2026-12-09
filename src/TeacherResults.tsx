import { studentMath, clearTeacherCache } from "./teacherData";
import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { arcadeError } from "./arcadeService";
import { games, type Player, type GameId } from "./arcadeModel";
import {
  summarizeMath,
  sortStudentScores,
  scoreLabel,
  tableLabel,
  type StudentGameResults,
} from "./studentResults";
function dateLabel(value: string | null) {
  return value
    ? new Date(value).toLocaleString("en-US", {
        dateStyle: "medium",
        timeStyle: "short",
      })
    : "No saved date yet";
}
export function StudentReport({ player }: { player: Player }) {
  const [params, setParams] = useSearchParams();
  const initialTable = Number(params.get("table"));
  const [data, setData] = useState<StudentGameResults | null>(null),
    [loading, setLoading] = useState(true),
    [error, setError] = useState(""),
    [refresh, setRefresh] = useState(0),
    [table, setTableState] = useState(
      initialTable >= 1 && initialTable <= 12 ? initialTable : 1,
    ),
    [game, setGameState] = useState(params.get("game") || "all");
  function setTable(value: number) {
    setTableState(value);
    const next = new URLSearchParams(params);
    next.set("table", String(value));
    setParams(next, { replace: true });
  }
  function setGame(value: string) {
    setGameState(value);
    const next = new URLSearchParams(params);
    next.set("game", value);
    setParams(next, { replace: true });
  }
  useEffect(() => {
    let cancelled = false;
    setData(null);
    setError("");
    setLoading(true);
    studentMath(player.uid)
      .then((result) => {
        if (!cancelled) setData(result);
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
  }, [player.uid, refresh]);
  const math = data ? summarizeMath(data.state) : null;
  return (
    <article
      className="individual-results"
      aria-label={`${player.username} results`}
    >
      <div className="individual-heading">
        <div>
          <h3>{player.username}’s learning</h3>
          <p>
            {player.active
              ? "Active student"
              : "Inactive student · saved results retained"}
          </p>
        </div>
        <button
          className="button secondary"
          onClick={() => {
            clearTeacherCache();
            setRefresh((v) => v + 1);
          }}
        >
          Refresh this student
        </button>
      </div>
      {loading ? (
        <p role="status">Loading saved math results…</p>
      ) : error ? (
        <p className="auth-error" role="alert">
          {error}
        </p>
      ) : data && math ? (
        <>
          <section
            className="practice-module"
            aria-labelledby="math-results-title"
          >
            <div className="eyebrow">MATH · MULTIPLICATION</div>
            <h3 id="math-results-title">Math games progress</h3>
            <p className="fine-print">
              Game save updated: {dateLabel(data.savedAt)}. This is a save date,
              not a measure of time spent playing.
            </p>
            {!math.hasData && (
              <p className="empty-results">
                No saved math practice yet. Results will appear after this
                student plays and their game syncs.
              </p>
            )}
            {math.malformed && (
              <p role="status">
                Part of this game save could not be read. The readable progress
                is shown below.
              </p>
            )}
            <div className="result-stats">
              <div>
                <strong>{math.farmMastered}/144</strong>
                <span>Farm facts mastered</span>
              </div>
              <div>
                <strong>{math.arcadeGoals}/144</strong>
                <span>Arcade practice goals met</span>
              </div>
              <div>
                <strong>{math.animalsEarned}</strong>
                <span>Farm animals earned</span>
              </div>
              <div>
                <strong>{data.scores.length}</strong>
                <span>Recorded personal bests</span>
              </div>
            </div>
            <details className="mastery-explanation">
              <summary>What these progress measures mean</summary>
              <p>
                Farm mastery requires five unaided correct answers under five
                seconds for each fact. Earth Defense and Fact Racers share an
                arcade practice goal of two independent successful answers per
                fact. These are separate goals.
              </p>
              <p>
                The current games save progress and personal bests, rather than
                a complete attempt history. Accuracy percentages and total play
                time aren’t available.
              </p>
            </details>
            <h4>Times-table overview</h4>
            <div className="table-overview">
              {math.tables.map((t) => (
                <button
                  key={t.table}
                  aria-pressed={table === t.table}
                  className={table === t.table ? "selected" : ""}
                  onClick={() => setTable(t.table)}
                >
                  <strong>{t.table}s</strong>
                  <span>Farm {t.farmMastered}/12 mastered</span>
                  <span>{t.farmGrowing} farm facts growing</span>
                  <span>Arcade {t.arcadeGoals}/12 goals met</span>
                </button>
              ))}
            </div>
            <section
              className="fact-details"
              aria-label={`${table} times table details`}
            >
              <h4>{table} times table · fact details</h4>
              <div className="fact-results">
                {math.tables[table - 1].facts.map((f) => (
                  <div key={f.key}>
                    <strong>
                      {f.a} × {f.b} = {f.a * f.b}
                    </strong>
                    <span>Farm: {f.farmFast}/5 fast answers</span>
                    <span>
                      Arcade: {Math.min(f.independent, 2)}/2 independent answers
                    </span>
                    <small>
                      {f.farmFast >= 5
                        ? "Farm mastered"
                        : f.farmFast > 0
                          ? "Farm growing"
                          : "Farm not practiced yet"}
                    </small>
                  </div>
                ))}
              </div>
            </section>
            <section className="personal-results">
              <div className="section-heading">
                <h4>Game personal bests</h4>
                <label>
                  Filter game
                  <select
                    value={game}
                    onChange={(e) => setGame(e.target.value)}
                  >
                    <option value="all">All games</option>
                    {Object.entries(games).map(([id, g]) => (
                      <option value={id} key={id}>
                        {g.name}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
              {data.scores.filter((s) => game === "all" || s.game === game)
                .length ? (
                <ul className="student-best-list">
                  {sortStudentScores(
                    data.scores.filter(
                      (s) => game === "all" || s.game === game,
                    ),
                  ).map((s) => (
                    <li key={`${s.game}_${s.board}`}>
                      <div>
                        <strong>{games[s.game as GameId].name}</strong>
                        <span>{tableLabel(s.board)}</span>
                        <small>Best updated: {dateLabel(s.updatedAt)}</small>
                      </div>
                      <div>
                        <strong>{scoreLabel(s)}</strong>
                        <span>{games[s.game as GameId].metric}</span>
                      </div>
                    </li>
                  ))}
                </ul>
              ) : (
                <p>
                  No completed-game personal bests for this selection yet. A
                  student can have saved practice before finishing a scored
                  game.
                </p>
              )}
            </section>
          </section>
        </>
      ) : null}
    </article>
  );
}
