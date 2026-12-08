import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { weeks } from "./data";
import { listPlayers, arcadeError } from "./arcadeService";
import { getUnhomework, type ChoiceRecord } from "./unhomeworkService";
import type { Player } from "./arcadeModel";
const actualWeeks = weeks.filter((week) => !week.sample);
export default function TeacherUnhomework() {
  const [open, setOpen] = useState(false);
  return (
    <details
      id="unhomework-completion"
      className="class-unhomework"
      onToggle={(e) => setOpen(e.currentTarget.open)}
    >
      <summary>Un-homework completion by student</summary>
      {open && <ClassChoices />}
    </details>
  );
}
function ClassChoices() {
  const [weekId, setWeekId] = useState(actualWeeks[0]?.id ?? ""),
    [rows, setRows] = useState<{ player: Player; record: ChoiceRecord }[]>([]),
    [loading, setLoading] = useState(true),
    [error, setError] = useState(""),
    [refresh, setRefresh] = useState(0),
    [search, setSearch] = useState("");
  const week = actualWeeks.find((item) => item.id === weekId);
  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError("");
    setRows([]);
    if (!week) {
      setLoading(false);
      return;
    }
    listPlayers()
      .then(async (players) =>
        Promise.all(
          players.map(async (player) => ({
            player,
            record: await getUnhomework(player.uid, week.id),
          })),
        ),
      )
      .then((result) => {
        if (!cancelled) setRows(result);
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
  }, [weekId, refresh]);
  return (
    <section className="white-panel">
      <h2>Class un-homework choices</h2>
      <p>
        Student checkmarks appear here after they save. All choices are
        optional; an unmarked choice is not an overdue assignment.
      </p>
      <div className="review-controls">
        <label>
          Un-homework week
          <select
            aria-label="Un-homework week"
            value={weekId}
            onChange={(e) => setWeekId(e.target.value)}
          >
            {actualWeeks.map((item) => (
              <option value={item.id} key={item.id}>
                {item.label}
              </option>
            ))}
          </select>
        </label>
        <label>
          Find student choices
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search usernames"
          />
        </label>
        <button
          className="button secondary"
          onClick={() => setRefresh((v) => v + 1)}
        >
          Refresh un-homework
        </button>
      </div>
      {loading ? (
        <p role="status">Loading student choices…</p>
      ) : error ? (
        <p className="auth-error" role="alert">
          {error}
        </p>
      ) : rows.length === 0 ? (
        <p>
          No students yet. Create profiles below to start recording choices.
        </p>
      ) : (
        <div className="class-choice-grid">
          {rows
            .filter((row) =>
              row.player.username.includes(search.trim().toLowerCase()),
            )
            .map(({ player, record }) => {
              const count =
                week?.activities.filter((a) => record.completed.includes(a.id))
                  .length ?? 0;
              return (
                <article
                  key={player.uid}
                  aria-label={`${player.username} un-homework`}
                >
                  <h3>{player.username}</h3>
                  {!player.active && <p>Inactive profile</p>}
                  <p>
                    {count} {count === 1 ? "choice" : "choices"} recorded
                  </p>
                  <ul>
                    {week?.activities.map((a, i) => (
                      <li
                        key={a.id}
                        className={
                          record.completed.includes(a.id) ? "choice-done" : ""
                        }
                      >
                        <span aria-hidden="true">
                          {record.completed.includes(a.id) ? "✓" : "○"}
                        </span>
                        <div>
                          <strong>
                            Choice {i + 1} · {a.title}
                          </strong>
                          <span>
                            {record.completed.includes(a.id)
                              ? "Done"
                              : "Not marked"}
                          </span>
                        </div>
                      </li>
                    ))}
                  </ul>
                  <p className="fine-print">
                    {record.updatedAt
                      ? `Updated ${new Date(record.updatedAt).toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short" })}`
                      : "No choices recorded yet."}
                  </p>
                  <Link
                    className="text-link"
                    to={`/teacher/students/${encodeURIComponent(player.uid)}`}
                  >
                    View math results
                  </Link>
                </article>
              );
            })}
        </div>
      )}
    </section>
  );
}
