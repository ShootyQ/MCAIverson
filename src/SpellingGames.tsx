import StudentAssignments, { useAssignmentCredits } from "./StudentAssignments";
import type { Assignment } from "./learningModules";
import { useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Search, Flower2, Volume2, ArrowLeft, Sprout } from "lucide-react";
import { weeks } from "./data";
import {
  spellingLists,
  wordsFor,
  mixedWords,
  reviewRound,
} from "./spellingLists";
import { meaningFor } from "./wordVocabulary";
import {
  scrambledLetters,
  wordChoices,
  type WordGame,
  type WordAttempt,
} from "./wordGames";
import { observePlayerAuth, loadPlayer } from "./arcadeService";
import { saveWordAttempt, wordPracticeError } from "./wordPracticeService";
import type { Player } from "./arcadeModel";
import TeacherWordResults from "./TeacherWordResults";
import { scoreAnswer } from "./progress";

export default function SpellingGames() {
  const [params, setParams] = useSearchParams();
  const group = params.get("group") === "red" ? "red" : "blue";
  const selected = params.get("list") || weeks[0].id;
  const list = spellingLists.find((l) => l.id === selected);
  const [bonus, setBonus] = useState(false),
    [round, setRound] = useState<{
      game: WordGame;
      words: string[];
      id: string;
      assignment?: Assignment;
    } | null>(null);
  const [player, setPlayer] = useState<Player | null>(null),
    [authReady, setAuthReady] = useState(false),
    [authError, setAuthError] = useState(""),
    [authRetry, setAuthRetry] = useState(0);
  useEffect(() => {
    let generation = 0,
      disposed = false;
    setAuthReady(false);
    setAuthError("");
    const stop = observePlayerAuth(
      async (user) => {
        const ticket = ++generation;
        setPlayer(null);
        setRound(null);
        setAuthReady(false);
        setAuthError("");
        try {
          const profile = user ? await loadPlayer(user.uid) : null;
          if (disposed || ticket !== generation) return;
          if (user && !profile?.active)
            setAuthError(
              "This account has no active student profile. Ask your teacher for a student username.",
            );
          else setPlayer(profile);
        } catch (error) {
          if (!disposed && ticket === generation)
            setAuthError(wordPracticeError(error));
        } finally {
          if (!disposed && ticket === generation) setAuthReady(true);
        }
      },
      (error) => {
        if (!disposed) {
          setAuthError(wordPracticeError(error));
          setAuthReady(true);
        }
      },
    );
    return () => {
      disposed = true;
      generation++;
      stop();
    };
  }, [authRetry]);
  const words =
    selected === "mixed"
      ? mixedWords(group, weeks[0].id, bonus)
      : list
        ? wordsFor(list, group, bonus)
        : [];
  useEffect(() => {
    setRound(null);
  }, [selected, group, bonus]);
  function choose(id: string, g = group) {
    setParams({ list: id, group: g });
    setRound(null);
  }
  return (
    <>
      <section className="page-title">
        <div className="eyebrow">SPELL IT. UNDERSTAND IT. MAKE IT GROW.</div>
        <h1>Spelling & word play</h1>
        <p>
          A little detective work. A little garden magic. Your classroom words.
        </p>
        <Link className="text-link" to={`/spelling?group=${group}`}>
          Browse spelling lists
        </Link>
      </section>
      <div className="word-account white-panel" role="status">
        {!authReady ? (
          "Opening your classroom profile…"
        ) : authError ? (
          <>
            <p role="alert">{authError}</p>
            <button
              className="button secondary"
              onClick={() => setAuthRetry((v) => v + 1)}
            >
              Retry profile
            </button>
          </>
        ) : player ? (
          <>
            <strong>{player.username}</strong>
            <span>
              Practice saves to your student profile and teacher’s results.
            </span>
          </>
        ) : (
          <>
            <strong>Try a practice round</strong>
            <span>
              Guest practice stays in this round.{" "}
              <Link to="/arcade">Sign in with your student username</Link> to
              save your results, then return here.
            </span>
          </>
        )}
      </div>
      {!round ? (
        <>
          <div className="review-controls">
            <div className="grade-switch" aria-label="Game spelling group">
              {(["blue", "red"] as const).map((g) => (
                <button
                  key={g}
                  className={group === g ? "selected" : ""}
                  aria-pressed={group === g}
                  onClick={() => choose(selected, g)}
                >
                  {g === "blue" ? "Blue Group" : "Red Group"}
                </button>
              ))}
            </div>
            <label>
              Word list
              <select
                aria-label="Game word list"
                value={selected}
                onChange={(e) => choose(e.target.value)}
              >
                <option value="mixed">Mix past weeks</option>
                {spellingLists.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.label}
                    {l.id === weeks[0].id ? " · This week" : ""}
                  </option>
                ))}
              </select>
            </label>
            <label className="bonus-option">
              <input
                type="checkbox"
                checked={bonus}
                onChange={(e) => setBonus(e.target.checked)}
              />
              Include bonus words
            </label>
          </div>
          <p className="word-list-caption">
            {group === "blue" ? "Blue" : "Red"} Group ·{" "}
            {selected === "mixed"
              ? "Mixed past weeks"
              : list?.label || "Choose a list"}{" "}
            · {words.length} words. Rounds use up to 10 words.
          </p>
          {!words.length && (
            <p role="status">
              {list?.note || "Choose a list with spelling words to play."}
            </p>
          )}
          <div className="word-game-cards">
            {(
              [
                {
                  game: "detective",
                  title: "Word Detective",
                  Icon: Search,
                  description:
                    "Follow a meaning clue. Find the matching word, then see if you can spell it from memory.",
                },
                {
                  game: "garden",
                  title: "Letter Garden",
                  Icon: Flower2,
                  description:
                    "Put the letters in order to grow a flower. Use a meaning clue or hear the word when you need a hand.",
                },
              ] as const
            ).map(({ game, title, Icon, description }) => (
              <article className={`word-game-card ${game}`} key={game}>
                <Icon size={34} />
                <div className="eyebrow">
                  {game === "detective"
                    ? "FOLLOW THE CLUES"
                    : "LET YOUR WORDS BLOOM"}
                </div>
                <h2>{title}</h2>
                <p>{description}</p>
                <button
                  className="button primary"
                  disabled={!words.length || !authReady || !!authError}
                  onClick={() =>
                    setRound({
                      game,
                      words: reviewRound(words),
                      id: crypto.randomUUID(),
                    })
                  }
                >
                  Play {title}
                </button>
              </article>
            ))}
          </div>
          {player && (
            <StudentAssignments
              uid={player.uid}
              kind="words"
              onLaunch={(a) =>
                setRound({
                  game: a.game as WordGame,
                  words: reviewRound(a.words),
                  id: crypto.randomUUID(),
                  assignment: a,
                })
              }
            />
          )}
          {player && <TeacherWordResults uid={player.uid} student />}
        </>
      ) : (
        <WordRound
          key={round.id}
          game={round.game}
          words={round.words}
          roundId={round.id}
          uid={player?.uid ?? null}
          group={round.assignment?.group ?? group}
          listId={round.assignment?.listId ?? selected}
          assignment={round.assignment}
          onBack={() => setRound(null)}
        />
      )}
    </>
  );
}
function WordRound({
  game,
  words,
  roundId,
  uid,
  group,
  listId,
  onBack,
  assignment,
}: {
  game: WordGame;
  words: string[];
  roundId: string;
  uid: string | null;
  assignment?: Assignment;
  group: "blue" | "red";
  listId: string;
  onBack: () => void;
}) {
  const credits = useAssignmentCredits(uid ?? "guest");
  const [index, setIndex] = useState(0),
    [results, setResults] = useState<WordAttempt[]>([]),
    [done, setDone] = useState(false);
  const [save, setSave] = useState<"idle" | "saving" | "saved" | "error">(
      "idle",
    ),
    [error, setError] = useState("");
  const pending = useRef<WordAttempt | null>(null),
    saving = useRef(false),
    mounted = useRef(true);
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    mounted.current = true;
    heading.current?.focus();
    return () => {
      mounted.current = false;
      if ("speechSynthesis" in window) speechSynthesis.cancel();
    };
  }, []);
  async function sync(attempt: WordAttempt) {
    if (!uid || saving.current) return;
    saving.current = true;
    setSave("saving");
    setError("");
    try {
      await saveWordAttempt(uid, `${roundId}_${index}`, attempt);
      if (mounted.current) setSave("saved");
    } catch (e) {
      if (mounted.current) {
        setSave("error");
        setError(wordPracticeError(e));
      }
    } finally {
      saving.current = false;
    }
  }
  function finish(
    result: Pick<
      WordAttempt,
      "spellingCorrect" | "meaningCorrect" | "assisted"
    >,
  ) {
    const attempt = { ...result, word: words[index], game, listId, group };
    pending.current = attempt;
    setResults((r) => [...r, attempt]);
    if (uid) {
      if (assignment) credits.record(assignment.id, `${roundId}_${index}`);
      void sync(attempt);
    }
  }
  function next() {
    if (index === words.length - 1) setDone(true);
    else {
      setIndex((v) => v + 1);
      setSave("idle");
      pending.current = null;
    }
  }
  return (
    <section
      className={`word-round ${game}`}
      aria-label={
        game === "detective" ? "Word Detective game" : "Letter Garden game"
      }
    >
      {assignment && (
        <p className="assignment-session">
          From your teacher: <strong>{assignment.title}</strong> ·{" "}
          {assignment.target
            ? `Target: ${assignment.target} words`
            : "Recommended practice"}
        </p>
      )}
      {credits.feedback}
      <div className="word-round-top">
        <button
          className="button secondary"
          disabled={save === "saving" || save === "error"}
          onClick={onBack}
        >
          <ArrowLeft size={16} />
          Back to word games
        </button>
        <span>
          {group === "blue" ? "Blue" : "Red"} Group ·{" "}
          {done ? "Round complete" : `Word ${index + 1} of ${words.length}`}
        </span>
      </div>
      <h2 ref={heading} tabIndex={-1}>
        {game === "detective" ? "Word Detective" : "Letter Garden"}
      </h2>
      {done ? (
        <div className="word-finish">
          <Flower2 size={48} />
          <h3>Look at your words grow!</h3>
          <p>
            {results.filter((r) => r.spellingCorrect && !r.assisted).length} of{" "}
            {words.length} spelled correctly without a hint.
          </p>
          {game === "detective" && (
            <p>
              {results.filter((r) => r.meaningCorrect).length} of {words.length}{" "}
              meanings matched on the first try.
            </p>
          )}
          <h4>Your word collection</h4>
          <div className="word-result-list">
            {results.map((r) => (
              <div key={r.word}>
                <strong>{r.word}</strong>
                <span>
                  {r.spellingCorrect && !r.assisted
                    ? "Spelling bloom"
                    : "Keep practicing"}
                  {game === "detective"
                    ? ` · ${r.meaningCorrect ? "Meaning matched" : "Review the meaning"}`
                    : ""}
                </span>
                <p>{meaningFor(r.word)}</p>
              </div>
            ))}
          </div>
          <p>
            {uid
              ? "Your completed words are saved to your profile."
              : "Guest round complete. Sign in next time to save your practice."}
          </p>
          <button className="button primary" onClick={onBack}>
            Choose another round
          </button>
        </div>
      ) : (
        <>
          <WordChallenge
            key={index}
            game={game}
            word={words[index]}
            words={words}
            onFinish={finish}
          />
          {results.length > index && (
            <div className="word-next">
              <p role="status">
                {uid
                  ? save === "saving"
                    ? "Saving this word…"
                    : save === "saved"
                      ? "Saved to your profile."
                      : ""
                  : "Guest practice · not saved to an account."}
              </p>
              {save === "error" && (
                <>
                  <p className="auth-error" role="alert">
                    {error}
                  </p>
                  <button
                    className="button secondary"
                    onClick={() =>
                      pending.current && void sync(pending.current)
                    }
                  >
                    Retry word save
                  </button>
                  <button className="button secondary" onClick={onBack}>
                    Leave without saving this word
                  </button>
                </>
              )}
              <button
                className="button primary"
                disabled={save === "saving" || save === "error"}
                onClick={next}
              >
                {index === words.length - 1 ? "See my results" : "Next word"}
              </button>
            </div>
          )}
        </>
      )}
    </section>
  );
}
function WordChallenge({
  game,
  word,
  words,
  onFinish,
}: {
  game: WordGame;
  word: string;
  words: string[];
  onFinish: (
    result: Pick<
      WordAttempt,
      "spellingCorrect" | "meaningCorrect" | "assisted"
    >,
  ) => void;
}) {
  const [choices] = useState(() => wordChoices(word, words)),
    [tiles] = useState(() => scrambledLetters(word));
  const [phase, setPhase] = useState<"meaning" | "study" | "spell" | "checked">(
    game === "detective" ? "meaning" : "spell",
  );
  const [choice, setChoice] = useState(""),
    [answer, setAnswer] = useState(""),
    [picked, setPicked] = useState<number[]>([]),
    [assisted, setAssisted] = useState(false),
    [firstLetterHint, setFirstLetterHint] = useState(false),
    [peek, setPeek] = useState(false);
  const input = useRef<HTMLInputElement>(null),
    prompt = useRef<HTMLHeadingElement>(null),
    locked = useRef(false);
  const canSpeak =
    "speechSynthesis" in window && "SpeechSynthesisUtterance" in window;
  useEffect(() => {
    if (phase === "spell" && game === "detective") input.current?.focus();
    else prompt.current?.focus();
  }, [phase]);
  function speak() {
    speechSynthesis.cancel();
    const speech = new SpeechSynthesisUtterance(word);
    speech.lang = "en-US";
    speech.rate = 0.8;
    speechSynthesis.speak(speech);
  }
  const value =
    game === "garden" ? picked.map((i) => tiles[i]).join("") : answer;
  function check() {
    if (locked.current || !value.trim()) return;
    locked.current = true;
    setPhase("checked");
    onFinish({
      spellingCorrect: scoreAnswer(value, word),
      meaningCorrect: game === "detective" && scoreAnswer(choice, word),
      assisted,
    });
  }
  return (
    <div className="word-challenge">
      {game === "garden" && (
        <div
          className={`garden-scene ${phase === "checked" && scoreAnswer(value, word) ? "bloomed" : ""}`}
          role="img"
          aria-label={
            phase === "checked" && scoreAnswer(value, word)
              ? "Your flower bloomed"
              : "Your flower is growing"
          }
        >
          {[0, 1, 2, 3, 4].map((n) => (
            <span key={n} aria-hidden="true">
              {n < (picked.length / Math.max(1, word.length)) * 5 ? (
                <Flower2 />
              ) : (
                <Sprout />
              )}
            </span>
          ))}
        </div>
      )}
      <h3 ref={prompt} tabIndex={-1}>
        {phase === "meaning"
          ? "Which word fits this clue?"
          : phase === "study"
            ? "Meet the word. Say it. Remember it."
            : game === "garden"
              ? "Arrange the letters to grow a flower."
              : "Now spell the word from memory."}
      </h3>
      {(phase === "meaning" ||
        phase === "study" ||
        game === "garden" ||
        phase === "checked") && <p className="word-clue">{meaningFor(word)}</p>}
      {phase === "meaning" ? (
        <div className="word-choices">
          {choices.map((w) => (
            <button
              key={w}
              className="button secondary"
              onClick={() => {
                setChoice(w);
                setPhase("study");
              }}
            >
              {w}
            </button>
          ))}
        </div>
      ) : phase === "study" ? (
        <>
          <p role="status">
            {scoreAnswer(choice, word)
              ? "You found it!"
              : "Good investigating. Here is the word that fits:"}
          </p>
          <strong className="study-word">{word}</strong>
          <button className="button primary" onClick={() => setPhase("spell")}>
            Hide word & spell
          </button>
        </>
      ) : (
        <>
          {game === "garden" ? (
            <>
              <div
                className="letter-answer"
                role="status"
                aria-label="Your assembled word"
              >
                {value || "Your word goes here"}
              </div>
              <div className="letter-tiles" aria-label="Available letters">
                {tiles.map((letter, i) => (
                  <button
                    key={i}
                    className="letter-tile"
                    aria-label={`Letter ${letter}, tile ${i + 1}`}
                    disabled={picked.includes(i) || phase === "checked"}
                    onClick={() => setPicked((p) => [...p, i])}
                  >
                    {letter}
                  </button>
                ))}
              </div>
              <div className="word-tools">
                <button
                  className="button secondary"
                  disabled={!picked.length || phase === "checked"}
                  onClick={() => setPicked((p) => p.slice(0, -1))}
                >
                  Undo letter
                </button>
                <button
                  className="button secondary"
                  disabled={!picked.length || phase === "checked"}
                  onClick={() => setPicked([])}
                >
                  Clear letters
                </button>
              </div>
            </>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                check();
              }}
            >
              <label>
                Spell the word
                <input
                  ref={input}
                  value={answer}
                  onChange={(e) => setAnswer(e.target.value)}
                  disabled={phase === "checked"}
                  autoComplete="off"
                  autoCapitalize="none"
                  spellCheck={false}
                />
              </label>
              <button
                className="button primary"
                disabled={!answer.trim() || phase === "checked"}
              >
                Check spelling
              </button>
            </form>
          )}
          {phase !== "checked" && (
            <div className="word-tools">
              {game === "garden" && (
                <button
                  className="button secondary"
                  onClick={() => {
                    setFirstLetterHint(true);
                    setAssisted(true);
                  }}
                >
                  First letter hint
                </button>
              )}
              {canSpeak && (
                <button className="button secondary" onClick={speak}>
                  <Volume2 size={16} />
                  Hear the word
                </button>
              )}
              <button
                className="button secondary"
                onClick={() => {
                  setPeek(true);
                  setAssisted(true);
                }}
              >
                Show the word
              </button>
            </div>
          )}
          {firstLetterHint && phase !== "checked" && (
            <p>
              The first letter is <strong>{word[0].toLowerCase()}</strong>.
            </p>
          )}
          {peek && phase !== "checked" && (
            <p>
              Study it: <strong>{word}</strong>. This counts as practice with a
              hint.
            </p>
          )}
          {game === "garden" && phase !== "checked" && (
            <button
              className="button primary"
              disabled={picked.length !== tiles.length}
              onClick={check}
            >
              Plant my word
            </button>
          )}
          {phase === "checked" && (
            <p className="word-feedback" role="status">
              {scoreAnswer(value, word)
                ? assisted
                  ? "It bloomed with a little help! Try without a hint next time."
                  : "You got it! Your word bloomed."
                : `Keep growing! The word is spelled “${word}”.`}
            </p>
          )}
        </>
      )}
    </div>
  );
}
