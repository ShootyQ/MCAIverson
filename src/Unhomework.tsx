import { useEffect, useState, useRef } from "react";
import { Link } from "react-router-dom";
import {
  Leaf,
  BookOpen,
  Pencil,
  Heart,
  Star,
  Check,
  Mountain,
} from "lucide-react";
import type { Week } from "./data";
import {
  observeUnhomeworkAuth,
  unhomeworkStudent,
  getUnhomework,
  markUnhomework,
  choiceError,
  type ChoiceStudent,
  type ChoiceRecord,
} from "./unhomeworkService";
const icons = {
  leaf: Leaf,
  book: BookOpen,
  pencil: Pencil,
  heart: Heart,
  star: Star,
};
export default function Unhomework({ week }: { week: Week }) {
  const [student, setStudent] = useState<ChoiceStudent | null>(null),
    [record, setRecord] = useState<ChoiceRecord>({
      completed: [],
      updatedAt: null,
    }),
    [loading, setLoading] = useState(true),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [notice, setNotice] = useState(""),
    [refresh, setRefresh] = useState(0);
  const generation = useRef(0);
  useEffect(() => {
    let disposed = false;
    generation.current++;
    setRecord({ completed: [], updatedAt: null });
    setStudent(null);
    setNotice("");
    setError("");
    setLoading(true);
    const unsubscribe = observeUnhomeworkAuth(
      async (user) => {
        const current = ++generation.current;
        setBusy(false);
        setStudent(null);
        setRecord({ completed: [], updatedAt: null });
        setLoading(true);
        setError("");
        try {
          if (user && !week.sample) {
            const profile = await unhomeworkStudent(user.uid);
            if (disposed || current !== generation.current) return;
            if (profile?.active) {
              const saved = await getUnhomework(user.uid, week.id);
              if (!disposed && current === generation.current) {
                setStudent(profile);
                setRecord(saved);
              }
            }
          }
        } catch (e) {
          if (!disposed && current === generation.current)
            setError(choiceError(e));
        } finally {
          if (!disposed && current === generation.current) setLoading(false);
        }
      },
      (e) => {
        if (!disposed) {
          setLoading(false);
          setError(choiceError(e));
        }
      },
    );
    return () => {
      disposed = true;
      generation.current++;
      unsubscribe();
    };
  }, [week.id, refresh]);
  async function mark(id: string) {
    if (!student || busy) return;
    const uid = student.uid;
    const operation = generation.current;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const saved = await markUnhomework(
        uid,
        week.id,
        id,
        !record.completed.includes(id),
      );
      if (operation !== generation.current) return;
      setRecord(saved);
      setNotice(
        "Saved to your student profile. Your teacher can see your choices.",
      );
    } catch (e) {
      if (operation === generation.current) setError(choiceError(e));
    } finally {
      if (operation === generation.current) setBusy(false);
    }
  }
  return (
    <section className="activities" aria-labelledby="unhomework-title">
      <div className="section-heading">
        <div>
          <div className="eyebrow">
            <Mountain size={15} />
            LEARNING BEYOND THE CLASSROOM
          </div>
          <h2 id="unhomework-title">A little un-homework adventure.</h2>
          <p>
            Five invitations to explore. Pick what sparks your curiosity—do as
            many as you like.
          </p>
        </div>
        <span className="choice-note">
          Your choice.
          <br />
          <em>Your adventure.</em>
        </span>
      </div>
      <div className="unhomework-session">
        {week.sample ? (
          <p>
            These are sample activities. They aren’t saved to student profiles.
          </p>
        ) : loading ? (
          <p role="status">Checking your student profile…</p>
        ) : student ? (
          <>
            <p>
              Recording choices for <strong>{student.username}</strong>. Your
              teacher can see these checkmarks.
            </p>
            <button
              className="button secondary"
              disabled={busy}
              onClick={() => setRefresh((v) => v + 1)}
            >
              Refresh saved choices
            </button>
            <Link className="text-link" to="/arcade">
              Switch student
            </Link>
          </>
        ) : (
          <p>
            <Link className="text-link" to="/arcade">
              Sign in with your student username
            </Link>
            , then return to This Week to save completed choices for your
            teacher.
          </p>
        )}
      </div>
      {error && (
        <div className="auth-error" role="alert">
          <p>{error}</p>
          <button
            className="button secondary"
            onClick={() => setRefresh((v) => v + 1)}
          >
            Retry un-homework
          </button>
        </div>
      )}
      <p role="status" className="fine-print">
        {notice}
      </p>
      {week.raffleNote && (
        <p className="raffle-note">
          {week.raffleNote} Marking an activity here does not enter the raffle.
        </p>
      )}
      <div className="activity-grid">
        {week.activities.map((a, i) => {
          const Icon = icons[a.icon as keyof typeof icons];
          const done = record.completed.includes(a.id);
          return (
            <article
              key={a.id}
              className={`activity activity-${i} ${done ? "completed" : ""}`}
            >
              <span className="activity-icon">
                <Icon size={25} />
              </span>
              <span className="eyebrow">{a.category}</span>
              <h3>{a.title}</h3>
              <p>{a.description}</p>
              <button
                disabled={!student || loading || busy || !!week.sample}
                aria-pressed={done}
                onClick={() => mark(a.id)}
              >
                <span className="check-box">{done && <Check size={13} />}</span>
                {busy ? "Saving…" : done ? "Did it! Undo" : "I did this"}
              </button>
            </article>
          );
        })}
      </div>
    </section>
  );
}
