import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import type { Player } from "./arcadeModel";
import {
  activityNames,
  isWordGame,
  assignmentStatus,
  type Assignment,
  type AssignedActivity,
} from "./learningModules";
import {
  createAssignment,
  loadAssignments,
  updateAssignment,
  assignmentError,
} from "./assignmentService";
import {
  spellingLists,
  wordsFor,
  mixedWords,
  reviewRound,
} from "./spellingLists";
import { weeks } from "./data";
export type RecipientAssignments = {
  player: Player;
  rows: AssignedActivity[];
  error?: string;
};
export function TeacherAssignmentList({
  rows,
  onChanged,
}: {
  rows: RecipientAssignments[];
  onChanged: () => void;
}) {
  const [error, setError] = useState(""),
    [editing, setEditing] = useState<string | null>(null),
    [instructions, setInstructions] = useState(""),
    [dueDate, setDueDate] = useState(""),
    [busy, setBusy] = useState(false);
  const groups = new Map<
    string,
    { a: Assignment; people: { player: Player; record: AssignedActivity }[] }
  >();
  for (const entry of rows)
    for (const record of entry.rows) {
      const id = record.assignment.id;
      if (!groups.has(id)) groups.set(id, { a: record.assignment, people: [] });
      groups.get(id)!.people.push({ player: entry.player, record });
    }
  async function change(
    id: string,
    patch: Pick<Assignment, "instructions" | "dueDate" | "archived">,
  ) {
    setBusy(true);
    setError("");
    try {
      await updateAssignment(
        groups.get(id)!.people.map((p) => p.player.uid),
        id,
        patch,
      );
      setEditing(null);
      onChanged();
    } catch (e) {
      setError(assignmentError(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      {error && (
        <p role="alert" className="auth-error">
          {error}
        </p>
      )}
      {rows
        .filter((r) => r.error)
        .map((r) => (
          <p role="alert" key={r.player.uid}>
            {r.player.username}: {r.error}
          </p>
        ))}
      {!groups.size && (
        <p>No assignments yet. Assign a game or a word list to start.</p>
      )}
      <div className="teacher-assignment-list">
        {[...groups].map(([id, { a, people }]) => (
          <article className="white-panel" key={id}>
            <div className="section-heading">
              <div>
                <span className="eyebrow">
                  {a.archived ? "ARCHIVED" : activityNames[a.game]}
                </span>
                <h3>{a.title}</h3>
                <p>
                  {a.target
                    ? `Target: ${a.target} ${isWordGame(a.game) ? "words practiced" : "facts answered"} · repeats count`
                    : "Recommended practice · no target"}
                  {a.dueDate ? ` · Due ${a.dueDate}` : ""}
                </p>
              </div>
              <Link
                className="button secondary"
                to={`/teacher/assignments?duplicate=${encodeURIComponent(JSON.stringify(a))}`}
              >
                Duplicate
              </Link>
            </div>
            <p>{a.instructions}</p>
            {editing === id ? (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void change(id, {
                    instructions,
                    dueDate,
                    archived: a.archived,
                  });
                }}
              >
                <label>
                  Assignment instructions
                  <textarea
                    maxLength={1000}
                    value={instructions}
                    onChange={(e) => setInstructions(e.target.value)}
                  />
                </label>
                <label>
                  Due date
                  <input
                    type="date"
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                  />
                </label>
                <button className="button primary" disabled={busy}>
                  Save assignment details
                </button>
                <button
                  type="button"
                  className="button secondary"
                  onClick={() => setEditing(null)}
                >
                  Cancel
                </button>
              </form>
            ) : (
              <div className="word-tools">
                <button
                  className="button secondary"
                  onClick={() => {
                    setEditing(id);
                    setInstructions(a.instructions);
                    setDueDate(a.dueDate);
                  }}
                >
                  Edit instructions or date
                </button>
                <button
                  className="button secondary"
                  disabled={busy}
                  onClick={() =>
                    void change(id, {
                      instructions: a.instructions,
                      dueDate: a.dueDate,
                      archived: !a.archived,
                    })
                  }
                >
                  {a.archived ? "Restore assignment" : "Archive assignment"}
                </button>
              </div>
            )}
            <ul className="assignment-recipients">
              {people.map(({ player, record }) => (
                <li key={player.uid}>
                  <Link to={`/teacher/students/${player.uid}/assignments`}>
                    {player.username}
                  </Link>
                  <strong>{assignmentStatus(a, record.progress)}</strong>
                  <span>
                    {record.progress.count}
                    {a.target ? `/${a.target}` : ""} practiced
                  </span>
                </li>
              ))}
            </ul>
          </article>
        ))}
      </div>
    </>
  );
}
export default function TeacherAssignments({
  players,
  rows,
  onChanged,
  loading = false,
}: {
  loading?: boolean;
  players: Player[];
  rows: RecipientAssignments[];
  onChanged: () => void;
}) {
  const [params] = useSearchParams();
  const [open, setOpen] = useState(false),
    [title, setTitle] = useState(""),
    [instructions, setInstructions] = useState(""),
    [dueDate, setDueDate] = useState(""),
    [game, setGame] = useState("earth"),
    [tables, setTables] = useState([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]),
    [listId, setListId] = useState(weeks[0].id),
    [group, setGroup] = useState<"blue" | "red">("blue"),
    [bonus, setBonus] = useState(false),
    [targetOn, setTargetOn] = useState(false),
    [target, setTarget] = useState(20),
    [uids, setUids] = useState<string[]>([]),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  useEffect(() => {
    const game = params.get("game");
    if (game && activityNames[game]) {
      setGame(game);
      setOpen(true);
    }
    const duplicate = params.get("duplicate");
    if (duplicate)
      try {
        const a = JSON.parse(duplicate) as Assignment;
        if (activityNames[a.game]) {
          setGame(a.game);
          setTitle(`${a.title} (copy)`);
          setInstructions(a.instructions);
          setDueDate("");
          setTables(a.tables);
          setListId(a.listId || weeks[0].id);
          setGroup(a.group);
          setBonus(a.bonus);
          setTargetOn(a.target !== null);
          setTarget(a.target ?? 20);
          setOpen(true);
        }
      } catch {}
  }, [params]);
  const wordGame = isWordGame(game);
  const list = spellingLists.find((l) => l.id === listId);
  const words =
    listId === "mixed"
      ? mixedWords(group, weeks[0].id, bonus)
      : list
        ? wordsFor(list, group, bonus)
        : [];
  return (
    <section>
      <div className="section-heading">
        <div>
          <h2>Assignments</h2>
          <p>Recommend practice, or add an optional participation target.</p>
        </div>
        <button className="button primary" onClick={() => setOpen((v) => !v)}>
          {open ? "Close assignment form" : "Assign practice"}
        </button>
      </div>
      {open && (
        <form
          className="assignment-form white-panel"
          onSubmit={async (e) => {
            e.preventDefault();
            setBusy(true);
            setError("");
            try {
              if (!uids.length)
                throw Error("Choose at least one active student.");
              if (wordGame && !words.length)
                throw Error("Choose a list with words.");
              if (!wordGame && !tables.length)
                throw Error("Choose at least one times table.");
              await createAssignment(uids, {
                title: title.trim() || activityNames[game],
                instructions: instructions.trim(),
                dueDate,
                game,
                tables: wordGame ? [] : tables,
                words: wordGame ? reviewRound(words, 10) : [],
                listId: wordGame ? listId : "",
                group,
                bonus,
                target: targetOn ? target : null,
                archived: false,
              });
              setOpen(false);
              setTitle("");
              setInstructions("");
              setDueDate("");
              setTargetOn(false);
              setUids([]);
              onChanged();
            } catch (e) {
              setError(assignmentError(e));
            } finally {
              setBusy(false);
            }
          }}
        >
          <h3>New practice assignment</h3>
          <label>
            Assignment title
            <input
              maxLength={100}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={activityNames[game]}
            />
          </label>
          <label>
            Learning activity
            <select
              value={game}
              onChange={(e) => {
                setGame(e.target.value);
                setTarget(isWordGame(e.target.value) ? 10 : 20);
              }}
            >
              {Object.entries(activityNames).map(([id, name]) => (
                <option key={id} value={id}>
                  {name}
                </option>
              ))}
            </select>
          </label>
          {wordGame ? (
            <>
              <label>
                Spelling group
                <select
                  value={group}
                  onChange={(e) => setGroup(e.target.value as "blue" | "red")}
                >
                  <option value="blue">Blue Group</option>
                  <option value="red">Red Group</option>
                </select>
              </label>
              <label>
                Assigned word list
                <select
                  value={listId}
                  onChange={(e) => setListId(e.target.value)}
                >
                  <option value="mixed">
                    Mix past weeks · snapshot of 10 words
                  </option>
                  {spellingLists.map((l) => (
                    <option value={l.id} key={l.id}>
                      {l.label}
                    </option>
                  ))}
                </select>
              </label>
              <label className="check-label">
                <input
                  type="checkbox"
                  checked={bonus}
                  onChange={(e) => setBonus(e.target.checked)}
                />
                Include bonus words
              </label>
              <p>
                {words.length
                  ? words.join(", ")
                  : "This week has no assigned spelling words."}
              </p>
            </>
          ) : (
            <fieldset>
              <legend>Times tables</legend>
              <div className="table-checks">
                {Array.from({ length: 12 }, (_, i) => i + 1).map((n) => (
                  <label key={n}>
                    <input
                      type="checkbox"
                      checked={tables.includes(n)}
                      onChange={(e) =>
                        setTables((t) =>
                          e.target.checked
                            ? [...t, n].sort((a, b) => a - b)
                            : t.filter((v) => v !== n),
                        )
                      }
                    />
                    {n}s
                  </label>
                ))}
              </div>
            </fieldset>
          )}
          <fieldset>
            <legend>Students</legend>
            <button
              className="button secondary"
              type="button"
              onClick={() =>
                setUids(players.filter((p) => p.active).map((p) => p.uid))
              }
            >
              Select whole active class
            </button>
            <button
              className="button secondary"
              type="button"
              onClick={() => setUids([])}
            >
              Clear selection
            </button>
            <div className="recipient-picker">
              {players
                .filter((p) => p.active)
                .map((p) => (
                  <label key={p.uid}>
                    <input
                      type="checkbox"
                      checked={uids.includes(p.uid)}
                      onChange={(e) =>
                        setUids((u) =>
                          e.target.checked
                            ? [...u, p.uid]
                            : u.filter((id) => id !== p.uid),
                        )
                      }
                    />
                    {p.username}
                  </label>
                ))}
            </div>
            <p>
              {uids.length} students selected. Future students are not added
              automatically.
            </p>
          </fieldset>
          <label>
            Instructions (optional)
            <textarea
              maxLength={1000}
              value={instructions}
              onChange={(e) => setInstructions(e.target.value)}
            />
          </label>
          <label>
            Due date (optional)
            <input
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
            />
          </label>
          <label className="check-label">
            <input
              type="checkbox"
              checked={targetOn}
              onChange={(e) => setTargetOn(e.target.checked)}
            />
            Add a completion target
          </label>
          {targetOn && (
            <label>
              {wordGame ? "Words to practice" : "Facts to answer"}
              <input
                type="number"
                min={1}
                max={200}
                required
                value={target}
                onChange={(e) => setTarget(Number(e.target.value))}
              />
            </label>
          )}
          <p>
            Incorrect answers and hints still count as participation. Settings
            and targets are fixed after publishing; duplicate to change them.
          </p>
          {error && (
            <p role="alert" className="auth-error">
              {error}
            </p>
          )}
          <button className="button primary" disabled={busy}>
            {busy ? "Assigning…" : "Publish assignment"}
          </button>
        </form>
      )}
      {loading ? (
        <p role="status">Loading class assignments…</p>
      ) : (
        <TeacherAssignmentList rows={rows} onChanged={onChanged} />
      )}
    </section>
  );
}
