import { useEffect, useRef, useState } from "react";
import { useSearchParams, Link } from "react-router-dom";
import {
  spellingLists,
  wordsFor,
  mixedWords,
  reviewRound,
} from "./spellingLists";
import { weeks, type SpellingGroup } from "./data";
import { scoreAnswer } from "./progress";
export default function SpellingReview() {
  const [params, setParams] = useSearchParams(),
    [bonus, setBonus] = useState(false),
    [search, setSearch] = useState(""),
    [round, setRound] = useState<string[]>([]),
    [roundId, setRoundId] = useState(0);
  const currentId = weeks[0].id;
  const group: SpellingGroup = params.get("group") === "red" ? "red" : "blue";
  const selected =
    params.get("list") ||
    spellingLists.find((list) => list.id !== currentId)!.id;
  const list = spellingLists.find((item) => item.id === selected);
  const mixed = selected === "mixed";
  const words = mixed
    ? mixedWords(group, currentId, bonus)
    : list
      ? wordsFor(list, group, bonus)
      : [];
  function select(id: string, g = group) {
    setParams({ list: id, group: g });
    setRound([]);
  }
  const visible = spellingLists.filter(
    (item) =>
      !search.trim() ||
      [item.label, ...item.groups[group], ...(item.bonus?.[group] || [])].some(
        (word) => word.toLowerCase().includes(search.trim().toLowerCase()),
      ),
  );
  return (
    <>
      <section className="page-title">
        <div className="eyebrow">OLD WORDS, NEW CONFIDENCE · 2026–2027</div>
        <h1>Spelling review</h1>
        <p>
          Visit a past list, choose your group, and keep familiar words fresh.
        </p>
        <Link
          className="button primary"
          to={`/word-play?list=${selected}&group=${group}`}
        >
          Play Word Detective & Letter Garden
        </Link>
        <Link className="text-link" to="/">
          Back to this week
        </Link>
      </section>
      <div className="review-controls">
        <div className="grade-switch" aria-label="Review spelling group">
          {(["blue", "red"] as SpellingGroup[]).map((g) => (
            <button
              key={g}
              aria-pressed={group === g}
              className={group === g ? "selected" : ""}
              onClick={() => select(selected, g)}
            >
              {g === "blue" ? "Blue Group" : "Red Group"}
            </button>
          ))}
        </div>
        <label>
          Review list
          <select
            aria-label="Review list"
            value={selected}
            onChange={(e) => select(e.target.value)}
          >
            <option value="mixed">Mix past weeks</option>
            {spellingLists.map((item) => (
              <option key={item.id} value={item.id}>
                {item.label}
                {item.id === currentId ? " · This week" : ""}
              </option>
            ))}
          </select>
        </label>
        <label className="bonus-option">
          <input
            type="checkbox"
            checked={bonus}
            onChange={(e) => {
              setBonus(e.target.checked);
              setRound([]);
            }}
          />
          Include bonus words in practice
        </label>
      </div>
      <section className="review-selection white-panel">
        <div className="eyebrow">{group === "blue" ? "BLUE" : "RED"} GROUP</div>
        <h2>
          {mixed
            ? "A mix of past words"
            : (list?.label ?? "Choose a spelling list")}
        </h2>
        {mixed ? (
          <p>
            {words.length} different past words. Each round picks up to 10; this
            week’s list stays separate.
          </p>
        ) : list?.note ? (
          <p>{list.note}</p>
        ) : (
          <>
            <div className="review-word-list">
              {list?.groups[group].map((word) => (
                <span key={word}>{word}</span>
              ))}
            </div>
            {(list?.bonus?.[group]?.length ?? 0) > 0 && (
              <div className="bonus-words">
                <h3>Bonus words</h3>
                <div className="review-word-list">
                  {list!.bonus![group]!.map((word) => (
                    <span key={word}>{word}</span>
                  ))}
                </div>
              </div>
            )}
          </>
        )}
        {words.length > 0 && (
          <button
            className="button primary"
            onClick={() => {
              setRound(mixed ? reviewRound(words) : [...words]);
              setRoundId((v) => v + 1);
            }}
          >
            {round.length ? "Start a new round" : "Practice this list"}
          </button>
        )}
        {round.length > 0 && (
          <ReviewPractice
            key={roundId}
            words={round}
            onRetry={(missed) => {
              setRound(missed);
              setRoundId((v) => v + 1);
            }}
          />
        )}
      </section>
      <section className="spelling-archive">
        <div className="section-heading">
          <div>
            <div className="eyebrow">THE WORD COLLECTION</div>
            <h2>Browse past spelling lists.</h2>
          </div>
          <label>
            Find a word or week
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Try “Portable” or “November”"
            />
          </label>
        </div>
        <div className="archive-grid">
          {visible.map((item) => (
            <article
              key={item.id}
              className={
                selected === item.id ? "archive-card selected" : "archive-card"
              }
            >
              <span className="eyebrow">
                {item.id === currentId ? "THIS WEEK" : "SPELLING ARCHIVE"}
              </span>
              <h3>{item.label}</h3>
              <p>
                {item.note ||
                  `${item.groups[group].length} words${item.bonus?.[group]?.length ? ` + ${item.bonus[group]!.length} bonus` : ""} · ${group === "blue" ? "Blue" : "Red"} Group`}
              </p>
              <button
                className="button secondary"
                onClick={() => {
                  select(item.id);
                  document
                    .querySelector(".review-selection")
                    ?.scrollIntoView({ behavior: "auto" });
                }}
              >
                Review {item.label}
              </button>
            </article>
          ))}
        </div>
        {visible.length === 0 && (
          <p>No lists match that search in this group.</p>
        )}
      </section>
    </>
  );
}
function ReviewPractice({
  words,
  onRetry,
}: {
  words: string[];
  onRetry: (words: string[]) => void;
}) {
  const [index, setIndex] = useState(0),
    [phase, setPhase] = useState<"study" | "answer" | "checked" | "finished">(
      "study",
    ),
    [answer, setAnswer] = useState(""),
    [revealed, setRevealed] = useState(false),
    [correct, setCorrect] = useState(0),
    [missed, setMissed] = useState<string[]>([]);
  const input = useRef<HTMLInputElement>(null);
  const word = words[index];
  const canSpeak =
    typeof window !== "undefined" &&
    "speechSynthesis" in window &&
    "SpeechSynthesisUtterance" in window;
  useEffect(() => {
    if (phase === "answer") input.current?.focus();
  }, [phase, index]);
  useEffect(
    () => () => {
      if (canSpeak) speechSynthesis.cancel();
    },
    [],
  );
  function speak() {
    speechSynthesis.cancel();
    const speech = new SpeechSynthesisUtterance(word);
    speech.lang = "en-US";
    speech.rate = 0.8;
    speechSynthesis.speak(speech);
  }
  if (phase === "finished")
    return (
      <div className="spelling-practice review-finish" role="status">
        <h3>Look at that practice!</h3>
        <p>
          {correct} of {words.length} spelled correctly without revealing the
          word.
        </p>
        {missed.length > 0 ? (
          <>
            <p>Keep growing with: {missed.join(", ")}.</p>
            <button
              className="button secondary"
              onClick={() => onRetry(missed)}
            >
              Practice these words again
            </button>
          </>
        ) : (
          <p>You’ve reviewed every word in this round.</p>
        )}
      </div>
    );
  return (
    <section className="spelling-practice" aria-label="Spelling practice">
      <p className="eyebrow">
        WORD {index + 1} OF {words.length}
      </p>
      {phase === "study" ? (
        <>
          <h3>Look closely. Say it. Remember it.</h3>
          <strong className="study-word">{word}</strong>
          {canSpeak && (
            <button className="button secondary" onClick={speak}>
              Hear the word
            </button>
          )}
          <button className="button primary" onClick={() => setPhase("answer")}>
            Ready to spell
          </button>
        </>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (phase === "answer") {
              const good = scoreAnswer(answer, word) && !revealed;
              if (good) setCorrect((v) => v + 1);
              else setMissed((v) => [...v, word]);
              setPhase("checked");
            } else if (index === words.length - 1) setPhase("finished");
            else {
              setIndex((v) => v + 1);
              setAnswer("");
              setRevealed(false);
              setPhase("study");
            }
          }}
        >
          <h3>Spell the word you just studied.</h3>
          <label>
            Type the word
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
          <div className="practice-help">
            {canSpeak && (
              <button
                type="button"
                className="button secondary"
                onClick={speak}
              >
                Hear the word
              </button>
            )}
            {phase === "answer" && (
              <button
                type="button"
                className="quiet"
                onClick={() => setRevealed(true)}
              >
                Show the word
              </button>
            )}
          </div>
          {revealed && phase === "answer" && (
            <p>
              Study it again: <strong>{word}</strong>
            </p>
          )}
          {phase === "checked" && (
            <p role="status">
              {scoreAnswer(answer, word)
                ? revealed
                  ? "Correct with a peek. Let’s keep practicing."
                  : "You got it!"
                : `This word is spelled “${word}”.`}
            </p>
          )}
          <button
            className="button primary"
            disabled={phase === "answer" && !answer.trim()}
          >
            {phase === "answer"
              ? "Check word"
              : index === words.length - 1
                ? "Finish review"
                : "Next word"}
          </button>
        </form>
      )}
    </section>
  );
}
