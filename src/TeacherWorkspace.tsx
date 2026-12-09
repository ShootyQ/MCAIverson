import { useEffect, useState } from "react";
import {
  Link,
  useLocation,
  useNavigate,
  useParams,
  useSearchParams,
} from "react-router-dom";
import { listPlayers, arcadeError } from "./arcadeService";
import type { Player } from "./arcadeModel";
import {
  studentMath,
  studentWords,
  studentChoices,
  clearTeacherCache,
} from "./teacherData";
import { summarizeMath } from "./studentResults";
import { weeks } from "./data";
import {
  learningModules,
  assignmentStatus,
  type AssignedActivity,
} from "./learningModules";
import { loadAssignments, assignmentError } from "./assignmentService";
import TeacherAssignments, {
  TeacherAssignmentList,
  type RecipientAssignments,
} from "./TeacherAssignments";
import { StudentReport } from "./TeacherResults";
import TeacherWordResults from "./TeacherWordResults";
import StudentRoster from "./StudentRoster";
import { Scoreboard } from "./Arcade";
import type { ChoiceRecord } from "./unhomeworkService";
const actualWeeks = weeks.filter((w) => !w.sample);
function StudentChoices({ uid, weekId }: { uid: string; weekId: string }) {
  const [record, setRecord] = useState<ChoiceRecord | null>(null),
    [error, setError] = useState("");
  useEffect(() => {
    let disposed = false;
    setRecord(null);
    setError("");
    studentChoices(uid, weekId)
      .then((r) => {
        if (!disposed) setRecord(r);
      })
      .catch((e) => {
        if (!disposed) setError(arcadeError(e));
      });
    return () => {
      disposed = true;
    };
  }, [uid, weekId]);
  const week = actualWeeks.find((w) => w.id === weekId);
  return (
    <section className="white-panel">
      <h3>Un-homework choices</h3>
      <p>Optional choices · not marked does not mean overdue.</p>
      {error ? (
        <p role="alert">{error}</p>
      ) : !record ? (
        <p role="status">Loading saved choices…</p>
      ) : (
        <ul className="student-choice-list">
          {week?.activities.map((a) => (
            <li key={a.id}>
              <strong>{a.title}</strong>
              <span>
                {record.completed.includes(a.id) ? "Done" : "Not marked"}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
type ReportContext = { player: Player; weekId: string };
const moduleReports: Record<
  import("./learningModules").ModuleId,
  (context: ReportContext) => React.ReactNode
> = {
  math: ({ player }) => <StudentReport player={player} />,
  words: ({ player }) => <TeacherWordResults uid={player.uid} />,
  unhomework: ({ player, weekId }) => (
    <StudentChoices uid={player.uid} weekId={weekId} />
  ),
};
interface Summary {
  uid: string;
  math?: ReturnType<typeof summarizeMath>;
  words?: Awaited<ReturnType<typeof studentWords>>;
  choices?: ChoiceRecord;
  latest: string | null;
  errors: string[];
}
export default function TeacherWorkspace() {
  const location = useLocation(),
    navigate = useNavigate(),
    [params, setParams] = useSearchParams();
  const parts = location.pathname.split("/").filter(Boolean),
    section = parts[1] || "overview",
    uid = parts[2],
    tab = parts[3] || (uid ? "math" : "overview");
  const [players, setPlayers] = useState<Player[]>([]),
    [loading, setLoading] = useState(true),
    [error, setError] = useState(""),
    [revision, setRevision] = useState(0),
    [search, setSearch] = useState(""),
    [summaries, setSummaries] = useState<Summary[]>([]),
    [summariesLoading, setSummariesLoading] = useState(false),
    [assignments, setAssignments] = useState<RecipientAssignments[]>([]);
  const weekId = actualWeeks.some((w) => w.id === params.get("week"))
    ? params.get("week")!
    : (actualWeeks[0]?.id ?? "");
  function refresh() {
    clearTeacherCache();
    setRevision((n) => n + 1);
  }
  useEffect(() => {
    window.addEventListener("classroom-roster-updated", refresh);
    return () =>
      window.removeEventListener("classroom-roster-updated", refresh);
  }, []);
  useEffect(() => {
    let disposed = false;
    setLoading(revision === 0);
    setError("");
    listPlayers()
      .then((p) => {
        if (!disposed) setPlayers(p);
      })
      .catch((e) => {
        if (!disposed) setError(arcadeError(e));
      })
      .finally(() => {
        if (!disposed) setLoading(false);
      });
    return () => {
      disposed = true;
    };
  }, [revision]);
  useEffect(() => {
    let disposed = false;
    setSummaries([]);
    setAssignments([]);
    if (loading || error) return;
    setSummariesLoading(true);
    let next = 0;
    const completed: Summary[] = [],
      assigned: RecipientAssignments[] = [];
    async function worker() {
      while (next < players.length) {
        const player = players[next++];
        const [m, w, c, a] = await Promise.allSettled([
          studentMath(player.uid),
          studentWords(player.uid),
          studentChoices(player.uid, weekId),
          loadAssignments(player.uid),
        ]);
        if (disposed) return;
        const dates = [
          m.status === "fulfilled" ? m.value.savedAt : null,
          w.status === "fulfilled" ? w.value[0]?.updatedAt : null,
          c.status === "fulfilled" ? c.value.updatedAt : null,
        ]
          .filter((d): d is string => !!d)
          .sort();
        completed.push({
          uid: player.uid,
          math:
            m.status === "fulfilled" ? summarizeMath(m.value.state) : undefined,
          words: w.status === "fulfilled" ? w.value : undefined,
          choices: c.status === "fulfilled" ? c.value : undefined,
          latest: dates.at(-1) ?? null,
          errors: [m, w, c].flatMap((r, i) =>
            r.status === "rejected"
              ? [`${["Math", "Word Work", "Un-homework"][i]} unavailable`]
              : [],
          ),
        });
        assigned.push({
          player,
          rows: a.status === "fulfilled" ? a.value : [],
          error:
            a.status === "rejected" ? assignmentError(a.reason) : undefined,
        });
        setSummaries([...completed]);
        setAssignments([...assigned]);
      }
    }
    void Promise.all(
      Array.from({ length: Math.min(4, players.length) }, () => worker()),
    ).then(() => {
      if (!disposed) setSummariesLoading(false);
    });
    return () => {
      disposed = true;
    };
  }, [players, loading, error, weekId]);
  const selected =
    players.find((p) => p.uid === uid) ??
    (!uid ? players.find((p) => p.active) || players[0] : undefined);
  const selectedSummary = summaries.find((s) => s.uid === selected?.uid);
  const studentUrl = (id: string, t = tab) =>
    `/teacher/students/${encodeURIComponent(id)}/${t}?${params.toString()}`;
  const active = players.filter((p) => p.active);
  const filtered = players.filter((p) =>
    p.username.includes(search.toLowerCase().trim()),
  );
  const completedCount = assignments
    .flatMap((r) => r.rows)
    .filter(
      (r) =>
        !r.assignment.archived &&
        assignmentStatus(r.assignment, r.progress) === "Completed",
    ).length;
  return (
    <div className="teacher-workspace">
      <aside className="workspace-nav">
        <div className="eyebrow">TEACHER WORKSPACE</div>
        <label className="mobile-workspace-menu">
          Teacher section
          <select
            aria-label="Teacher section"
            value={section}
            onChange={(e) =>
              navigate(
                e.target.value === "overview"
                  ? "/teacher"
                  : `/teacher/${e.target.value}`,
              )
            }
          >
            {[
              ["overview", "Class overview"],
              ["students", "Students"],
              ["assignments", "Assignments"],
              ["modules", "Learning modules"],
              ["management", "Class management"],
            ].map(([id, title]) => (
              <option value={id} key={id}>
                {title}
              </option>
            ))}
          </select>
        </label>
        <nav aria-label="Teacher workspace">
          {[
            ["overview", "Class overview"],
            ["students", "Students"],
            ["assignments", "Assignments"],
            ["modules", "Learning modules"],
            ["management", "Class management"],
          ].map(([id, title]) => (
            <Link
              key={id}
              aria-current={section === id ? "page" : undefined}
              to={id === "overview" ? "/teacher" : `/teacher/${id}`}
            >
              {title}
            </Link>
          ))}
        </nav>
      </aside>
      <div className="workspace-main">
        <header className="workspace-heading">
          <div>
            <div className="eyebrow">MRS. IVERSON’S CLASSROOM</div>
            <h1>
              {(
                {
                  overview: "Class overview",
                  students: "Student learning",
                  assignments: "Practice assignments",
                  modules: "Learning modules",
                  management: "Class management",
                } as Record<string, string>
              )[section] || "Teacher workspace"}
            </h1>
            <p>One class. Every learner. A clear next step.</p>
          </div>
          <button className="button secondary" onClick={refresh}>
            Refresh classroom
          </button>
        </header>
        {loading ? (
          <p role="status">Loading your class…</p>
        ) : error ? (
          <p role="alert" className="auth-error">
            {error}
          </p>
        ) : (
          <>
            {section === "overview" && (
              <>
                <div className="workspace-stats">
                  <article>
                    <strong>{active.length}</strong>
                    <span>Active students</span>
                  </article>
                  <article>
                    <strong>
                      {summariesLoading
                        ? "…"
                        : summaries.filter((s) => s.latest).length}
                    </strong>
                    <span>Students with saved records</span>
                  </article>
                  <article>
                    <strong>
                      {summariesLoading
                        ? "…"
                        : assignments.some((r) => r.error)
                          ? "—"
                          : completedCount}
                    </strong>
                    <span>
                      {assignments.some((r) => r.error)
                        ? "Assignment access unavailable"
                        : "Assignment targets completed"}
                    </span>
                  </article>
                </div>
                {assignments.some((r) => r.error) && (
                  <div className="auth-error" role="alert">
                    <p>{assignments.find((r) => r.error)?.error}</p>
                    <Link to="/teacher/management">
                      Open Class management for database setup
                    </Link>
                  </div>
                )}
                <div className="section-heading">
                  <h2>Your class at a glance</h2>
                  <Link className="button primary" to="/teacher/assignments">
                    Assign practice
                  </Link>
                </div>
                <div className="workspace-filters">
                  <label>
                    Find a student
                    <input
                      type="search"
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      placeholder="Search usernames"
                    />
                  </label>
                  <WeekSelect
                    weekId={weekId}
                    change={(id) => {
                      const p = new URLSearchParams(params);
                      p.set("week", id);
                      setParams(p);
                    }}
                  />
                </div>
                {summariesLoading && (
                  <p role="status">Updating saved practice…</p>
                )}
                <table className="class-overview-table">
                  <caption>Saved learning by student</caption>
                  <thead>
                    <tr>
                      <th scope="col">Student</th>
                      <th scope="col">Math · cumulative</th>
                      <th scope="col">Word Work · recent</th>
                      <th scope="col">Un-homework</th>
                      <th scope="col">Assignments</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filtered.map((p) => {
                      const summary = summaries.find((s) => s.uid === p.uid),
                        assigned = assignments.find(
                          (r) => r.player.uid === p.uid,
                        );
                      return (
                        <tr key={p.uid}>
                          <th scope="row">
                            <Link
                              aria-label={`View ${p.username} learning`}
                              to={studentUrl(p.uid, "overview")}
                            >
                              {p.username}
                            </Link>
                            <small>{p.active ? "Active" : "Inactive"}</small>
                          </th>
                          <td>
                            {!summary
                              ? "Loading…"
                              : summary.math
                                ? `${summary.math.farmMastered}/144 Farm facts`
                                : "Unavailable"}
                          </td>
                          <td>
                            {!summary
                              ? "Loading…"
                              : summary.words
                                ? `${summary.words.length} attempts`
                                : "Unavailable"}
                          </td>
                          <td>
                            {!summary
                              ? "Loading…"
                              : summary.choices
                                ? `${actualWeeks.find((w) => w.id === weekId)?.activities.filter((a) => summary.choices!.completed.includes(a.id)).length ?? 0} optional choices`
                                : "Unavailable"}
                          </td>
                          <td>
                            {!assigned
                              ? "Loading…"
                              : assigned.error
                                ? "Unavailable"
                                : `${assigned.rows.filter((r) => !r.assignment.archived && assignmentStatus(r.assignment, r.progress) === "Completed").length} targets met`}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
                <div className="class-overview-grid">
                  {filtered.map((p) => {
                    const s = summaries.find((s) => s.uid === p.uid);
                    const a = assignments.find((r) => r.player.uid === p.uid);
                    return (
                      <article key={p.uid} className="class-student-card">
                        <h3>
                          <Link to={studentUrl(p.uid, "overview")}>
                            {p.username}
                          </Link>
                        </h3>
                        <span>{p.active ? "Active" : "Inactive"}</span>
                        <dl>
                          <div>
                            <dt>Math · cumulative</dt>
                            <dd>
                              {!s
                                ? "Loading…"
                                : s.math
                                  ? `${s.math.farmMastered}/144 Farm facts mastered`
                                  : "Unavailable"}
                            </dd>
                          </div>
                          <div>
                            <dt>Word Work · latest 200 attempts</dt>
                            <dd>
                              {!s
                                ? "Loading…"
                                : s.words
                                  ? `${s.words.length} attempts · ${s.words.filter((r) => r.spellingCorrect && !r.assisted).length} independent spelling`
                                  : "Unavailable"}
                            </dd>
                          </div>
                          <div>
                            <dt>Un-homework · selected week</dt>
                            <dd>
                              {!s
                                ? "Loading…"
                                : s.choices
                                  ? `${actualWeeks.find((w) => w.id === weekId)?.activities.filter((a) => s.choices!.completed.includes(a.id)).length ?? 0} optional choices recorded`
                                  : "Unavailable"}
                            </dd>
                          </div>
                          <div>
                            <dt>Assignments</dt>
                            <dd>
                              {!a
                                ? "Loading…"
                                : a.error
                                  ? "Unavailable"
                                  : `${a.rows.filter((r) => !r.assignment.archived && assignmentStatus(r.assignment, r.progress) === "Completed").length} targets completed · ${a.rows.filter((r) => !r.assignment.archived).length} activities`}
                            </dd>
                          </div>
                        </dl>
                        <p className="fine-print">
                          {s?.latest
                            ? `Last saved activity: ${new Date(s.latest).toLocaleDateString("en-US")}`
                            : "No saved activity date yet"}
                        </p>
                        {s?.errors.length ? (
                          <p role="status">
                            {s.errors.join(" · ")}. Refresh to retry.
                          </p>
                        ) : null}
                        <Link
                          className="text-link"
                          to={studentUrl(p.uid, "overview")}
                        >
                          View learning →
                        </Link>
                      </article>
                    );
                  })}
                </div>
                {!filtered.length && (
                  <p>
                    No matching students. Create student accounts in Class
                    management.
                  </p>
                )}
              </>
            )}
            {section === "students" && (
              <>
                <div className="student-switcher">
                  <label>
                    Find a student
                    <input
                      type="search"
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      placeholder="Search usernames"
                    />
                  </label>
                  <label>
                    Selected student
                    <select
                      value={selected?.uid ?? ""}
                      onChange={(e) => navigate(studentUrl(e.target.value))}
                    >
                      <option value="" disabled>
                        Choose a student
                      </option>
                      {(selected &&
                      !filtered.some((p) => p.uid === selected.uid)
                        ? [selected, ...filtered]
                        : filtered
                      ).map((p) => (
                        <option key={p.uid} value={p.uid}>
                          {p.username}
                          {p.active ? "" : " · Inactive"}
                        </option>
                      ))}
                    </select>
                  </label>
                  <WeekSelect
                    weekId={weekId}
                    change={(id) => {
                      const p = new URLSearchParams(params);
                      p.set("week", id);
                      setParams(p);
                    }}
                  />
                </div>
                {selected ? (
                  <>
                    <div className="student-workspace-title">
                      <h2>{selected.username}</h2>
                      <span>
                        {selected.active
                          ? "Active student"
                          : "Inactive · saved history retained"}
                      </span>
                    </div>
                    <nav
                      className="student-tabs"
                      aria-label="Student learning tabs"
                    >
                      {[
                        ["overview", "Overview"],
                        ["math", "Math"],
                        ["words", "Word Work"],
                        ["unhomework", "Un-homework"],
                        ["assignments", "Assignments"],
                      ].map(([id, label]) => (
                        <Link
                          key={id}
                          to={studentUrl(selected.uid, id)}
                          aria-current={tab === id ? "page" : undefined}
                        >
                          {label}
                        </Link>
                      ))}
                    </nav>
                    <div key={`${selected.uid}:${revision}:${weekId}`}>
                      {tab === "overview" && (
                        <div className="student-module-cards">
                          {learningModules.map((module) => (
                            <article className="white-panel" key={module.id}>
                              <h3>{module.title}</h3>
                              <p>{module.description}</p>
                              {module.id === "words" &&
                                selectedSummary?.words && (
                                  <p>
                                    Words to revisit:{" "}
                                    {[
                                      ...new Set(
                                        selectedSummary.words
                                          .filter(
                                            (r) =>
                                              !r.spellingCorrect ||
                                              r.assisted ||
                                              (r.game === "detective" &&
                                                !r.meaningCorrect),
                                          )
                                          .map((r) => r.word),
                                      ),
                                    ]
                                      .slice(0, 5)
                                      .join(", ") ||
                                      "No review words in recent attempts."}
                                  </p>
                                )}

                              {module.id === "math" && (
                                <p>
                                  {selectedSummary?.math
                                    ? `${selectedSummary.math.farmMastered}/144 Farm facts mastered. Review table details to choose the next practice.`
                                    : "No math summary loaded yet."}
                                </p>
                              )}
                              {module.id === "words" && (
                                <p>
                                  {selectedSummary?.words
                                    ? `${selectedSummary.words.length} recent word attempts. Review spelling and meanings separately.`
                                    : "No word summary loaded yet."}
                                </p>
                              )}
                              <Link
                                className="button secondary"
                                to={studentUrl(selected.uid, module.id)}
                              >
                                View results
                              </Link>
                              {module.assignable && (
                                <Link
                                  className="text-link"
                                  to={`/teacher/assignments?game=${module.games[0]}`}
                                >
                                  Assign practice
                                </Link>
                              )}
                            </article>
                          ))}
                        </div>
                      )}
                      {learningModules
                        .filter((module) => module.id === tab)
                        .map((module) => (
                          <div key={module.id}>
                            {moduleReports[module.report]({
                              player: selected,
                              weekId,
                            })}
                          </div>
                        ))}
                      {tab === "assignments" &&
                        (summariesLoading ? (
                          <p role="status">Loading student assignments…</p>
                        ) : (
                          <TeacherAssignmentList
                            rows={assignments.filter(
                              (r) => r.player.uid === selected.uid,
                            )}
                            onChanged={refresh}
                          />
                        ))}
                    </div>
                  </>
                ) : (
                  <div>
                    <h3>
                      {uid ? "Student profile not found" : "Choose a student"}
                    </h3>
                    <p>
                      Select a student or create profiles in Class management.
                    </p>
                  </div>
                )}
              </>
            )}
            {section === "assignments" && (
              <TeacherAssignments
                loading={summariesLoading}
                players={players}
                rows={assignments}
                onChanged={refresh}
              />
            )}
            {section === "modules" && (
              <div className="student-module-cards">
                {learningModules.map((module) => (
                  <article className="white-panel" key={module.id}>
                    <h2>{module.title}</h2>
                    <p>{module.description}</p>
                    <Link
                      className="button secondary"
                      to={
                        selected
                          ? studentUrl(selected.uid, module.id)
                          : "/teacher/students"
                      }
                    >
                      View results
                    </Link>
                    {module.assignable && (
                      <Link
                        className="button primary"
                        to={`/teacher/assignments?game=${module.games[0]}`}
                      >
                        Assign practice
                      </Link>
                    )}
                    <Link className="text-link" to={module.route}>
                      Open student activity
                    </Link>
                  </article>
                ))}
              </div>
            )}
            {section === "management" && (
              <>
                <StudentRoster initialPlayers={players} />
                <details className="white-panel">
                  <summary>Class scoreboard</summary>
                  <Scoreboard uid="" version={revision} />
                </details>
                <section className="white-panel">
                  <h2>Weekly content</h2>
                  <p>
                    Weekly materials, word lists, and module content are
                    maintained through the Codex/GitHub workflow. This workspace
                    manages students, reports, and assignments.
                  </p>
                </section>
              </>
            )}
          </>
        )}
      </div>
    </div>
  );
}
function WeekSelect({
  weekId,
  change,
}: {
  weekId: string;
  change: (id: string) => void;
}) {
  return (
    <label>
      Un-homework week
      <select value={weekId} onChange={(e) => change(e.target.value)}>
        {actualWeeks.map((w) => (
          <option key={w.id} value={w.id}>
            {w.label}
          </option>
        ))}
      </select>
    </label>
  );
}
