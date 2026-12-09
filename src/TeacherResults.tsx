import TeacherWordResults from "./TeacherWordResults";
import { useEffect, useState } from "react";
import { Link, useMatch } from "react-router-dom";
import { listPlayers, loadStudentResults, arcadeError } from "./arcadeService";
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
export default function TeacherResults() {
  const match = useMatch("/teacher/students/:uid");
  const [players, setPlayers] = useState<Player[]>([]),
    [loading, setLoading] = useState(true),
    [error, setError] = useState(""),
    [filter, setFilter] = useState(""),
    [refresh, setRefresh] = useState(0);
  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError("");
    listPlayers()
      .then((rows) => {
        if (!cancelled) setPlayers(rows);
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
  }, [refresh]);
  useEffect(() => {
    const update = () => setRefresh((v) => v + 1);
    window.addEventListener("classroom-roster-updated", update);
    return () => window.removeEventListener("classroom-roster-updated", update);
  }, []);
  const selected = match?.params.uid
    ? players.find((p) => p.uid === match.params.uid)
    : players[0];
  return (
    <section
      className="teacher-results"
      aria-labelledby="student-results-title"
    >
      <div className="section-heading">
        <div>
          <div className="eyebrow">ONE STUDENT, THEIR OWN LEARNING PATH</div>
          <h2 id="student-results-title">Student results</h2>
          <p>See saved math practice, spelling games, and personal bests.</p>
        </div>
        <button
          className="button secondary"
          onClick={() => setRefresh((v) => v + 1)}
        >
          Refresh student results
        </button>
      </div>
      {loading ? (
        <p role="status">Loading your students…</p>
      ) : error ? (
        <div className="auth-error" role="alert">
          {error}
        </div>
      ) : players.length === 0 ? (
        <div className="white-panel">
          <h3>Your class starts here.</h3>
          <p>
            No student profiles yet. Create a username in Student arcade
            profiles below; their math results will appear here after they play
            and save.
          </p>
          <a className="text-link" href="#student-accounts">
            Create student profiles
          </a>
        </div>
      ) : (
        <>
          <p className="fine-print">
            {players.filter((p) => p.active).length} active ·{" "}
            {players.filter((p) => !p.active).length} inactive profiles
          </p>
          <div className="student-results-layout">
            <aside className="student-results-list" aria-label="Students">
              <label>
                Find a student
                <input
                  type="search"
                  value={filter}
                  onChange={(e) => setFilter(e.target.value)}
                  placeholder="Search usernames"
                />
              </label>
              <nav aria-label="Student results navigation">
                {players
                  .filter((p) =>
                    p.username.includes(filter.trim().toLowerCase()),
                  )
                  .map((p) => (
                    <Link
                      key={p.uid}
                      className={selected?.uid === p.uid ? "chosen" : ""}
                      aria-current={
                        selected?.uid === p.uid ? "page" : undefined
                      }
                      to={`/teacher/students/${encodeURIComponent(p.uid)}`}
                    >
                      <strong>{p.username}</strong>
                      <span>{p.active ? "Active" : "Inactive"}</span>
                    </Link>
                  ))}
              </nav>
              {!players.some((p) =>
                p.username.includes(filter.trim().toLowerCase()),
              ) && <p>No matching students.</p>}
            </aside>
            {selected ? (
              <div className="student-learning-reports">
                <StudentReport
                  key={`${selected.uid}:${refresh}`}
                  player={selected}
                />
                <TeacherWordResults
                  key={`words:${selected.uid}:${refresh}`}
                  uid={selected.uid}
                />
              </div>
            ) : (
              <div className="white-panel">
                <h3>Student profile not found</h3>
                <p>Select a student from your roster to see their results.</p>
                <Link to="/teacher">Back to your class</Link>
              </div>
            )}
          </div>
        </>
      )}
    </section>
  );
}
function StudentReport({ player }: { player: Player }) {
  const [data, setData] = useState<StudentGameResults | null>(null),
    [loading, setLoading] = useState(true),
    [error, setError] = useState(""),
    [refresh, setRefresh] = useState(0),
    [table, setTable] = useState(1),
    [game, setGame] = useState("all");
  useEffect(() => {
    let cancelled = false;
    setData(null);
    setError("");
    setLoading(true);
    loadStudentResults(player.uid)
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
          onClick={() => setRefresh((v) => v + 1)}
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
