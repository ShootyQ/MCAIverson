import "./firebase";
import React, { useState } from "react";
import { createRoot } from "react-dom/client";
import {
  BrowserRouter,
  NavLink,
  Link,
  Routes,
  Route,
  useLocation,
} from "react-router-dom";
import {
  Compass,
  ArrowUpRight,
  ArrowRight,
  BookOpen,
  Leaf,
  Pencil,
  Heart,
  Star,
  Check,
  ChevronDown,
  Menu,
  X,
  Flag,
  Sun,
  CalendarDays,
  Sparkles,
  Mountain,
  RotateCcw,
  Mail,
  ExternalLink,
} from "lucide-react";
import {
  weeks,
  resources,
  familyLinks,
  students,
  type Grade,
  type SpellingGroup,
  type Week,
} from "./data";
import {
  createProgressService,
  scoreAnswer,
  maskWord,
  type Progress,
} from "./progress";
import "./style.css";
const store = createProgressService({
  getItem: (key) => window.localStorage.getItem(key),
  setItem: (key, value) => window.localStorage.setItem(key, value),
  removeItem: (key) => window.localStorage.removeItem(key),
});
const icons = {
  leaf: Leaf,
  book: BookOpen,
  pencil: Pencil,
  heart: Heart,
  star: Star,
};
const SpellingGames = React.lazy(() => import("./SpellingGames"));
const SpellingReview = React.lazy(() => import("./SpellingReview"));
const Unhomework = React.lazy(() => import("./Unhomework"));
const TeacherUnhomework = React.lazy(() => import("./TeacherUnhomework"));
const TeacherAccess = React.lazy(() => import("./TeacherAccess"));

const Arcade = React.lazy(() => import("./Arcade"));
const StudentRoster = React.lazy(() => import("./StudentRoster"));
const TeacherResults = React.lazy(() => import("./TeacherResults"));
const TeacherScoreboard = React.lazy(() =>
  import("./Arcade").then((module) => ({ default: module.Scoreboard })),
);

function App() {
  const [weekId, setWeekId] = useState(weeks[0].id),
    [grade, setGrade] = useState<Grade>("3"),
    [group, setGroup] = useState<SpellingGroup>("blue"),
    [student, setStudent] = useState("robin"),
    [revision, refresh] = useState(0),
    [menu, setMenu] = useState(false),
    [notice, setNotice] = useState("");
  const week = weeks.find((w) => w.id === weekId)!;
  const progress = store.read(student, week.progressKey ?? weekId);
  const update = (p: Progress) => {
    const ok = store.write(student, week.progressKey ?? weekId, p);
    refresh(revision + 1);
    setNotice(
      ok
        ? "Progress saved on this browser."
        : "Your browser could not save progress. Please enable local storage.",
    );
  };
  const location = useLocation();
  React.useEffect(() => {
    setMenu(false);
    window.scrollTo(0, 0);
  }, [location.pathname]);
  return (
    <>
      <a className="skip" href="#main">
        Skip to content
      </a>
      <div className="school-strip">
        <span>MINNETONKA CHRISTIAN ACADEMY</span>
        <span>
          Little learners. Big possibilities. <Sun size={14} />
        </span>
      </div>
      <header>
        <Link to="/" className="brand">
          <span className="brand-icon">
            <Compass size={28} />
          </span>
          <span>
            Mrs. Iverson’s<span className="brand-sub">CLASSROOM CLUBHOUSE</span>
          </span>
        </Link>
        <button
          className="menu-toggle"
          aria-expanded={menu}
          aria-label="Toggle navigation"
          onClick={() => setMenu(!menu)}
        >
          {menu ? <X /> : <Menu />}
        </button>
        <nav className={menu ? "open" : ""} aria-label="Main navigation">
          {[
            ["/", "This Week"],
            ["/learn", "Learn & Play"],
            ["/progress", "My Learning"],
            ["/families", "Families"],
            ["/arcade", "Math Arcade"],
            ["/teacher", "Teacher"],
          ].map(([path, title]) => (
            <NavLink end={path === "/"} key={path} to={path}>
              {title}
            </NavLink>
          ))}
        </nav>
        <span className="grade-pill">
          3RD & 4TH GRADE <Leaf size={14} />
        </span>
      </header>
      <main id="main">
        <div className="demo-note">
          <Sparkles size={14} />
          <span>
            {["/arcade", "/word-play"].includes(location.pathname) ? (
              "Math games, word games, and un-homework choices save to your signed-in classroom profile."
            ) : (
              <>
                {week.sample ? "Sample weekly content · " : ""}Un-homework, word
                games, and Math Arcade save to student accounts. Verse and
                weekly spelling checkoffs remain a demo.
              </>
            )}
          </span>
        </div>
        <Routes>
          <Route
            path="/"
            element={
              <>
                <section className="hero">
                  <div>
                    <div className="eyebrow">
                      <span className="little-line" /> OUR CLASSROOM, OUR LITTLE
                      ADVENTURE
                    </div>
                    <h1>
                      A new week.
                      <br />A world to <em>explore.</em>
                    </h1>
                    <p>
                      A little curiosity, a little courage, and a whole lot of
                      kindness.
                      <br className="desktop" /> Here’s what we’re growing
                      together this week.
                    </p>
                    <a className="button primary" href="#weekly">
                      Let’s explore this week <ArrowRight size={17} />
                    </a>
                    <span className="hero-note">
                      <span>✦</span> There’s room for you here.
                    </span>
                  </div>
                  <div className="hero-art">
                    <img
                      src={`${import.meta.env.BASE_URL}clubhouse.svg`}
                      alt="An illustrated woodland clubhouse with pine trees and a winding path"
                    />
                    <span className="art-caption">a place to learn & grow</span>
                  </div>
                </section>
                <WeekToolbar
                  week={week}
                  grade={grade}
                  setGrade={setGrade}
                  setWeek={setWeekId}
                  group={group}
                  setGroup={setGroup}
                />
                <section className="announcement">
                  <span className="round-icon">
                    <Flag size={21} />
                  </span>
                  <div>
                    <strong>{week.theme}</strong>
                    <p>{week.announcement}</p>
                  </div>
                  <span className="hand-star" aria-hidden="true">
                    ✳
                  </span>
                </section>
                <section id="weekly" className="weekly-grid">
                  <Verse week={week} progress={progress} update={update} />
                  <Spelling
                    key={`${week.id}-${group}`}
                    words={week.spelling[group]}
                    group={group}
                    progress={progress}
                    update={update}
                  />
                </section>
                <Activities week={week} progress={progress} update={update} />
                {week.learning && (
                  <section className="learning-topics">
                    <div className="eyebrow">GROWING OUR KNOWLEDGE</div>
                    <h2>What we’re learning.</h2>
                    <dl>
                      {week.learning.map((item) => (
                        <div key={item.subject}>
                          <dt>{item.subject}</dt>
                          <dd>{item.topic}</dd>
                        </div>
                      ))}
                    </dl>
                  </section>
                )}
                <section className="bottom-grid">
                  <div>
                    <div className="section-heading">
                      <div>
                        <div className="eyebrow">A FEW FAVORITE PLACES</div>
                        <h2>Keep your curiosity going.</h2>
                      </div>
                      <Link className="text-link" to="/learn">
                        All learning links <ArrowRight size={16} />
                      </Link>
                    </div>
                    <div className="quick-resources">
                      {resources.slice(0, 3).map((r) => (
                        <a
                          key={r.name}
                          href={r.url}
                          target="_blank"
                          rel="noreferrer"
                        >
                          <span className={`resource-logo ${r.color}`}>
                            {r.initials}
                          </span>
                          <strong>{r.name}</strong>
                          <ArrowUpRight size={16} />
                        </a>
                      ))}
                    </div>
                  </div>
                  <aside className="reminders">
                    <CalendarDays size={20} />
                    <h3>A little heads-up</h3>
                    {week.reminders.map((r) => (
                      <p key={r}>{r}</p>
                    ))}
                    <Link to="/families">
                      For our families <ArrowRight size={15} />
                    </Link>
                  </aside>
                </section>
              </>
            }
          />
          <Route
            path="/learn"
            element={
              <Learn
                week={week}
                group={group}
                setGroup={setGroup}
                progress={progress}
                update={update}
              />
            }
          />
          <Route
            path="/progress"
            element={
              <>
                <PageTitle
                  tag="YOUR OWN LITTLE TRAIL"
                  title="Look how you’re growing."
                  text="Every bit of practice is a step forward."
                />
                <WeekToolbar
                  week={week}
                  grade={grade}
                  setGrade={setGrade}
                  setWeek={setWeekId}
                />
                <Profile
                  student={student}
                  setStudent={(id) => {
                    setStudent(id);
                    setGrade(students.find((s) => s.id === id)!.grade);
                  }}
                />
                <ProgressView progress={progress} week={week} />
                <div className="demo-panel">
                  <strong>Your demo trail</strong>
                  <p>
                    These are fictional profiles, not student accounts. Progress
                    stays on this browser. Reset removes demo progress for all
                    profiles and weeks.
                  </p>
                  <button
                    className="button secondary"
                    onClick={() => {
                      const reset = store.reset();
                      refresh(revision + 1);
                      setNotice(
                        reset
                          ? "All demo progress has been reset."
                          : "Your browser could not reset progress. Please enable local storage.",
                      );
                    }}
                  >
                    <RotateCcw size={16} /> Reset demo progress
                  </button>
                </div>
              </>
            }
          />
          <Route
            path="/families"
            element={
              <>
                <PageTitle
                  tag="HOME & SCHOOL, TOGETHER"
                  title="Hello, families."
                  text="The helpful links and little details that keep us connected."
                />
                <div className="family-grid">
                  {familyLinks.map(([title, description, url]) => (
                    <a
                      className="family-card"
                      href={url}
                      target="_blank"
                      rel="noreferrer"
                      key={title}
                    >
                      <BookOpen />
                      <h2>{title}</h2>
                      <p>{description}</p>
                      <span>
                        Visit resource <ArrowUpRight size={16} />
                      </span>
                    </a>
                  ))}
                </div>
                <section className="contact">
                  <div>
                    <h2>A question or a little hello?</h2>
                    <p>Mrs. Iverson · Minnetonka Christian Academy</p>
                    <p>
                      <a href="tel:9529354497">952.935.4497</a>
                    </p>
                  </div>
                  <a
                    className="button primary"
                    href="mailto:jiverson@minnetonkachristian.com"
                  >
                    <Mail size={17} /> Email Mrs. Iverson
                  </a>
                </section>
              </>
            }
          />
          <Route
            path="/word-play"
            element={
              <React.Suspense
                fallback={<p role="status">Opening word games…</p>}
              >
                <SpellingGames />
              </React.Suspense>
            }
          />
          <Route
            path="/spelling"
            element={
              <React.Suspense
                fallback={
                  <section className="page-title">
                    <h1>Spelling review</h1>
                    <p>Opening past spelling lists…</p>
                  </section>
                }
              >
                <SpellingReview />
              </React.Suspense>
            }
          />
          <Route
            path="/arcade"
            element={
              <React.Suspense
                fallback={
                  <section className="page-title">
                    <h1>Multiply Arcade</h1>
                    <p>Loading games…</p>
                  </section>
                }
              >
                <Arcade />
              </React.Suspense>
            }
          />
          <Route
            path="/teacher/*"
            element={
              <React.Suspense
                fallback={
                  <section className="page-title">
                    <h1>Teacher sign-in</h1>
                    <p role="status">Loading sign-in…</p>
                  </section>
                }
              >
                <TeacherAccess>
                  <Teacher
                    week={week}
                    grade={grade}
                    setGrade={setGrade}
                    setWeek={setWeekId}
                    revision={revision}
                  />
                </TeacherAccess>
              </React.Suspense>
            }
          />
          <Route
            path="*"
            element={
              <>
                <PageTitle
                  tag="A LITTLE DETOUR"
                  title="Let’s find our way back."
                  text="That trail isn’t on our map."
                />
                <Link className="button primary" to="/">
                  Back to this week <ArrowRight size={16} />
                </Link>
              </>
            }
          />
        </Routes>
        <p className="save-status" role="status">
          {notice}
        </p>
      </main>
      <footer>
        <div className="footer-brand">
          <Compass size={23} />
          <strong>Growing hearts. Curious minds.</strong>
        </div>
        <span>Mrs. Iverson’s Classroom · MCA</span>
        <Link to="/teacher">
          Teacher sign-in <ArrowUpRight size={13} />
        </Link>
      </footer>
    </>
  );
}
function GroupPicker({
  group,
  setGroup,
}: {
  group: SpellingGroup;
  setGroup: (group: SpellingGroup) => void;
}) {
  return (
    <div className="grade-switch spelling-groups" aria-label="Spelling group">
      {(["blue", "red"] as SpellingGroup[]).map((g) => (
        <button
          key={g}
          aria-pressed={group === g}
          className={group === g ? `selected group-${g}` : ""}
          onClick={() => setGroup(g)}
        >
          {g === "blue" ? "Blue Group" : "Red Group"}
        </button>
      ))}
    </div>
  );
}
function WeekToolbar({
  week,
  grade,
  setGrade,
  setWeek,
  group,
  setGroup,
}: {
  week: Week;
  grade: Grade;
  setGrade: (g: Grade) => void;
  setWeek: (id: string) => void;
  group?: SpellingGroup;
  setGroup?: (group: SpellingGroup) => void;
}) {
  return (
    <div className="week-toolbar">
      <div>
        <span className="eyebrow">ON THE TRAIL THIS WEEK</span>
        <label className="week-select">
          <CalendarDays size={17} />
          <select
            aria-label="Choose week"
            value={week.id}
            onChange={(e) => setWeek(e.target.value)}
          >
            {weeks.map((w) => (
              <option key={w.id} value={w.id}>
                {w.label}
              </option>
            ))}
          </select>
          <ChevronDown size={15} />
        </label>
      </div>
      {group && setGroup ? (
        <GroupPicker group={group} setGroup={setGroup} />
      ) : (
        <div className="grade-switch" aria-label="Grade filter">
          {(["3", "4"] as Grade[]).map((g) => (
            <button
              key={g}
              aria-pressed={grade === g}
              className={grade === g ? "selected" : ""}
              onClick={() => setGrade(g)}
            >
              {g === "3" ? "3rd" : "4th"} grade
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
type PracticeProps = {
  week: Week;
  progress: Progress;
  update: (p: Progress) => void;
};
function Verse({ week, progress, update }: PracticeProps) {
  const [level, setLevel] = useState(0),
    [done, setDone] = useState(false);
  React.useEffect(() => {
    setLevel(0);
    setDone(false);
  }, [week.id]);
  return (
    <article className="verse-card">
      <div className="card-label">
        <span>
          <BookOpen size={17} /> WORDS TO GROW BY
        </span>
        <span>01</span>
      </div>
      <h2>A verse for your heart.</h2>
      <blockquote>
        {week.verse.split(" ").map((word, i) => (
          <React.Fragment key={i}>
            {level > 0 && i % (level === 1 ? 3 : 2) === 0 ? (
              <span className="hidden-word" aria-label="hidden word">
                {"＿".repeat(Math.min(word.length, 6))}
              </span>
            ) : (
              word
            )}{" "}
          </React.Fragment>
        ))}
      </blockquote>
      <p className="verse-reference">
        {week.reference} {week.translation && <span>· {week.translation}</span>}
      </p>
      <div className="verse-actions">
        <button
          className="button light"
          onClick={() => setLevel(Math.min(level + 1, 2))}
          disabled={level === 2}
        >
          Hide {level ? "more" : "some"} words <Sparkles size={15} />
        </button>
        {level > 0 && (
          <button className="quiet light-text" onClick={() => setLevel(0)}>
            Reveal verse
          </button>
        )}
      </div>
      {level > 0 && (
        <button
          className="verse-finish"
          disabled={done}
          onClick={() => {
            update({
              ...progress,
              versePractices: progress.versePractices + 1,
            });
            setDone(true);
          }}
        >
          {done ? "✓ Practice recorded" : "I finished practicing"}
        </button>
      )}
      <div className="verse-decoration" aria-hidden="true">
        <Leaf size={85} />
      </div>
    </article>
  );
}
function Spelling({
  words,
  group,
  progress,
  update,
}: {
  words: string[];
  group: SpellingGroup;
  progress: Progress;
  update: (p: Progress) => void;
}) {
  const [mode, setMode] = useState(false),
    [index, setIndex] = useState(0),
    [answer, setAnswer] = useState(""),
    [checked, setChecked] = useState(false),
    [correct, setCorrect] = useState(0),
    [finished, setFinished] = useState(false);
  function reset() {
    setIndex(0);
    setCorrect(0);
    setAnswer("");
    setChecked(false);
    setFinished(false);
    setMode(true);
  }
  const good = scoreAnswer(answer, words[index]);
  return (
    <article className="spelling-card">
      <div className="card-label">
        <span>
          <Pencil size={17} /> A LITTLE WORD WORK
        </span>
        <span>02</span>
      </div>
      <div className="spelling-title">
        <h2>Words worth knowing.</h2>
        <span className="mini-tag">
          {group === "blue" ? "BLUE GROUP" : "RED GROUP"}
        </span>
      </div>
      {!mode ? (
        <>
          <p className="muted">Read them. Say them. Give them a try.</p>
          <div className="word-list">
            {words.map((w, i) => (
              <span key={w}>
                <small>{String(i + 1).padStart(2, "0")}</small>
                {w}
              </span>
            ))}
          </div>
          <button className="button secondary" onClick={reset}>
            Practice spelling <ArrowRight size={16} />
          </button>
          <Link
            className="text-link spelling-history-link"
            to={`/spelling?group=${group}`}
          >
            Review past spelling lists <ArrowRight size={15} />
          </Link>
          <Link
            className="text-link spelling-history-link"
            to={`/word-play?group=${group}`}
          >
            Play spelling & vocabulary games <ArrowRight size={15} />
          </Link>
        </>
      ) : finished ? (
        <div className="game-finish">
          <Star size={32} />
          <h3>That’s a little more growth!</h3>
          <p>
            {correct} of {words.length} words correct.
          </p>
          <button className="button secondary" onClick={reset}>
            Try again <RotateCcw size={15} />
          </button>
          <button className="quiet" onClick={() => setMode(false)}>
            See word list
          </button>
        </div>
      ) : (
        <form
          className="spelling-game"
          onSubmit={(e) => {
            e.preventDefault();
            if (!checked) {
              if (good) setCorrect(correct + 1);
              setChecked(true);
            } else if (index === words.length - 1) {
              update({
                ...progress,
                spelling: [
                  ...progress.spelling,
                  {
                    date: new Date().toISOString(),
                    correct,
                    total: words.length,
                  },
                ],
              });
              setFinished(true);
            } else {
              setIndex(index + 1);
              setAnswer("");
              setChecked(false);
            }
          }}
        >
          <p>
            Word {index + 1} of {words.length} · Fill in the missing letters
          </p>
          <strong className="masked">{maskWord(words[index])}</strong>
          <label htmlFor="answer">Type the whole word</label>
          <input
            id="answer"
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
            value={answer}
            disabled={checked}
            onChange={(e) => setAnswer(e.target.value)}
          />
          <p className="feedback" role="status">
            {checked
              ? good
                ? "You got it!"
                : `Keep growing! The word is “${words[index]}”.`
              : "Take your time. You can do this."}
          </p>
          <button className="button secondary" disabled={!answer.trim()}>
            {checked
              ? index === words.length - 1
                ? "Finish practice"
                : "Next word"
              : "Check word"}{" "}
            <ArrowRight size={15} />
          </button>
          <button
            type="button"
            className="quiet"
            onClick={() => setMode(false)}
          >
            Back to word list
          </button>
        </form>
      )}
    </article>
  );
}
function Activities({ week }: PracticeProps) {
  return (
    <React.Suspense
      fallback={
        <section className="activities">
          <h2>A little un-homework adventure.</h2>
          <p>Loading this week’s choices…</p>
        </section>
      }
    >
      <Unhomework week={week} />
    </React.Suspense>
  );
}
function PageTitle({
  tag,
  title,
  text,
}: {
  tag: string;
  title: string;
  text: string;
}) {
  return (
    <section className="page-title">
      <div className="eyebrow">{tag}</div>
      <h1>{title}</h1>
      <p>{text}</p>
    </section>
  );
}
function Learn({
  week,
  group,
  setGroup,
  progress,
  update,
}: PracticeProps & {
  group: SpellingGroup;
  setGroup: (group: SpellingGroup) => void;
}) {
  const [subject, setSubject] = useState("All");
  return (
    <>
      <PageTitle
        tag="FOLLOW YOUR CURIOSITY"
        title="A little learning. A lot of possibility."
        text="Practice something new, open a book, or set off on a learning adventure."
      />
      <Link
        className="spelling-review-invitation button secondary"
        to={`/spelling?group=${group}`}
      >
        Spelling review · past weeks and bonus words <ArrowRight size={16} />
      </Link>
      <Link
        className="spelling-review-invitation button primary"
        to={`/word-play?group=${group}`}
      >
        Word Detective & Letter Garden <ArrowRight size={16} />
      </Link>
      <GroupPicker group={group} setGroup={setGroup} />
      <Link className="arcade-invitation" to="/arcade">
        <span>×</span>
        <div>
          <strong>Multiply Arcade</strong>
          <p>
            Earth Defense, Fact Racers, Multiplication Farm, and Number Pinball.
            Sign in to save your own progress.
          </p>
        </div>
        <ArrowRight />
      </Link>
      <div className="weekly-grid">
        <Verse week={week} progress={progress} update={update} />
        <Spelling
          key={`${week.id}-${group}`}
          words={week.spelling[group]}
          group={group}
          progress={progress}
          update={update}
        />
      </div>
      <div className="section-heading resource-heading">
        <h2>Your learning toolkit.</h2>
        <label>
          Subject{" "}
          <select value={subject} onChange={(e) => setSubject(e.target.value)}>
            {[
              "All",
              "Math",
              "Reading",
              "Games",
              "Typing",
              "Classroom",
              "Assessment",
            ].map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </label>
      </div>
      <div className="resource-grid">
        {resources
          .filter((r) => subject === "All" || r.subject === subject)
          .map((r) => (
            <a
              className="resource-card"
              key={r.name}
              href={r.url}
              target="_blank"
              rel="noreferrer"
            >
              <span className={`resource-logo ${r.color}`}>{r.initials}</span>
              <span className="eyebrow">{r.subject}</span>
              <h3>{r.name}</h3>
              <p>{r.description}</p>
              <span className="text-link">
                Open website <ExternalLink size={14} />
              </span>
            </a>
          ))}
      </div>
      <p className="fine-print">
        These links open other websites. Their activity and scores aren’t
        tracked here.
      </p>
    </>
  );
}
function Profile({
  student,
  setStudent,
}: {
  student: string;
  setStudent: (s: string) => void;
}) {
  return (
    <div className="profile">
      <span className="round-icon">
        <Compass />
      </span>
      <div>
        <strong>Fictional explorer profile</strong>
        <label>
          Demo student{" "}
          <select value={student} onChange={(e) => setStudent(e.target.value)}>
            {students.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name} · Grade {s.grade}
              </option>
            ))}
          </select>
        </label>
      </div>
      <span className="mini-tag">DEMO ONLY</span>
    </div>
  );
}
function ProgressView({ progress, week }: { progress: Progress; week: Week }) {
  return (
    <>
      <div className="stats">
        <article>
          <BookOpen />
          <strong>{progress.versePractices}</strong>
          <span>Verse practice sessions</span>
        </article>
        <article>
          <Pencil />
          <strong>{progress.spelling.length}</strong>
          <span>Spelling practice sessions</span>
        </article>
        <article>
          <Leaf />
          <strong>{progress.completed.length}</strong>
          <span>Adventures explored · all optional</span>
        </article>
      </div>
      <div className="progress-columns">
        <section className="white-panel">
          <h2>Your adventure journal</h2>
          {progress.completed.length ? (
            week.activities
              .filter((a) => progress.completed.includes(a.id))
              .map((a) => (
                <p className="journal-line" key={a.id}>
                  <Check size={17} />
                  {a.title}
                </p>
              ))
          ) : (
            <p>
              Your next adventure is waiting. Choose anything that interests you
              this week.
            </p>
          )}
          <Link className="text-link" to="/">
            Explore this week <ArrowRight size={15} />
          </Link>
        </section>
        <section className="white-panel">
          <h2>Word work reflections</h2>
          {progress.spelling.length ? (
            progress.spelling.map((r, i) => (
              <p className="journal-line" key={i}>
                <Pencil size={17} />{" "}
                {new Date(r.date).toLocaleDateString("en-US")} · {r.correct}/
                {r.total} correct
              </p>
            ))
          ) : (
            <p>
              No spelling sessions yet. A little practice is a great place to
              start.
            </p>
          )}
          <p className="fine-print">
            Practice results help you see growth. They aren’t classroom grades.
          </p>
        </section>
      </div>
    </>
  );
}
function Teacher({
  week,
  grade,
  setGrade,
  setWeek,
}: {
  week: Week;
  grade: Grade;
  setGrade: (g: Grade) => void;
  setWeek: (s: string) => void;
  revision: number;
}) {
  const [selected, setSelected] = useState("robin");
  return (
    <>
      <PageTitle
        tag="A VIEW FROM THE CLUBHOUSE"
        title="Every explorer, growing."
        text="Manage student arcade profiles, class scores, and this week’s learning."
      />
      <div className="demo-panel">
        <strong>Student arcade accounts and weekly learning</strong>
        <p>
          Manage real arcade profiles and class scores below after completing
          database setup. The separate weekly progress example with Robin,
          River, and Sage remains fictional and local to this browser. Weekly
          materials are updated through Codex.
        </p>
      </div>
      <React.Suspense fallback={<p>Loading un-homework overview…</p>}>
        <TeacherUnhomework />
      </React.Suspense>
      <React.Suspense fallback={<p>Loading student results…</p>}>
        <TeacherResults />
      </React.Suspense>
      <React.Suspense fallback={<p>Loading student profiles…</p>}>
        <StudentRoster />
      </React.Suspense>
      <React.Suspense fallback={<p>Loading class scoreboard…</p>}>
        <TeacherScoreboard uid="" version={0} />
      </React.Suspense>
      <details className="weekly-demo">
        <summary>Weekly progress demo · fictional students</summary>
        <WeekToolbar
          week={week}
          grade={grade}
          setGrade={setGrade}
          setWeek={setWeek}
        />
        <div className="teacher-list">
          {students
            .filter((s) => s.grade === grade)
            .map((s) => {
              const p = store.read(s.id, week.progressKey ?? week.id);
              return (
                <button
                  className={
                    selected === s.id ? "student-row active" : "student-row"
                  }
                  key={s.id}
                  onClick={() => setSelected(s.id)}
                >
                  <strong>
                    {s.name}
                    <small>Grade {s.grade} · Fictional student</small>
                  </strong>
                  <span>{p.versePractices} verse practices</span>
                  <span>{p.spelling.length} spelling sessions</span>
                  <span>{p.completed.length} optional activities</span>
                  <ArrowRight size={17} />
                </button>
              );
            })}
        </div>
        {students.find((s) => s.id === selected)?.grade === grade && (
          <>
            <h2 className="detail-title">
              {students.find((s) => s.id === selected)?.name}’s trail · sample
              profile
            </h2>
            <ProgressView
              week={week}
              progress={store.read(selected, week.progressKey ?? week.id)}
            />
          </>
        )}
      </details>
    </>
  );
}
createRoot(document.getElementById("root")!).render(
  <BrowserRouter basename={import.meta.env.BASE_URL}>
    <App />
  </BrowserRouter>,
);
