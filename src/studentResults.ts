import {
  games,
  type ArcadeState,
  type Score,
  type GameId,
} from "./arcadeModel";
export interface FactProgress {
  key: string;
  a: number;
  b: number;
  farmFast: number;
  independent: number;
  successful: number;
}
export interface TableProgress {
  table: number;
  farmMastered: number;
  farmGrowing: number;
  arcadeGoals: number;
  facts: FactProgress[];
}
export interface MathPracticeReport {
  tables: TableProgress[];
  farmMastered: number;
  arcadeGoals: number;
  animalsEarned: number;
  successfulResponses: number;
  hasData: boolean;
  malformed: boolean;
}
function object(value: unknown): Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}
function count(value: unknown, max = 1000000) {
  return typeof value === "number" && Number.isFinite(value) && value >= 0
    ? Math.min(Math.floor(value), max)
    : 0;
}
export function summarizeMath(state: ArcadeState): MathPracticeReport {
  let malformed = false;
  function read(key: string) {
    try {
      return object(JSON.parse(state[key] || "{}"));
    } catch {
      malformed = true;
      return {};
    }
  }
  const farm = read("multiply-arcade-farm-v1"),
    fast = object(farm.fast),
    practice = read("multiply-arcade-progress-v1");
  const tables = Array.from({ length: 12 }, (_, index) => {
    const table = index + 1;
    const facts = Array.from({ length: 12 }, (_, i) => {
      const b = i + 1,
        key = `${table}x${b}`,
        record = object(practice[key]);
      return {
        key,
        a: table,
        b,
        farmFast: count(fast[key], 5),
        independent: count(record.independent),
        successful: count(record.practiced),
      };
    });
    return {
      table,
      facts,
      farmMastered: facts.filter((f) => f.farmFast >= 5).length,
      farmGrowing: facts.filter((f) => f.farmFast > 0 && f.farmFast < 5).length,
      arcadeGoals: facts.filter((f) => f.independent >= 2).length,
    };
  });
  const facts = tables.flatMap((t) => t.facts);
  return {
    tables,
    farmMastered: facts.filter((f) => f.farmFast >= 5).length,
    arcadeGoals: facts.filter((f) => f.independent >= 2).length,
    animalsEarned: count(farm.rewards),
    successfulResponses: facts.reduce((n, f) => n + f.successful, 0),
    hasData: Object.keys(state).length > 0,
    malformed,
  };
}
export function tableLabel(board: string) {
  if (board === "all") return "All farm facts";
  if (board === "mixed" || board === "1-2-3-4-5-6-7-8-9-10-11-12")
    return "All 1–12 tables";
  return `${board.split("-").join(", ")} times ${board.includes("-") ? "tables" : "table"}`;
}
export function scoreLabel(score: Pick<Score, "game" | "value">) {
  return score.game === "trials"
    ? `${(score.value / 1000).toFixed(2)} seconds`
    : score.value.toLocaleString("en-US");
}
export function sortStudentScores<T extends Score>(scores: T[]) {
  const order = Object.keys(games) as GameId[];
  return [...scores].sort(
    (a, b) =>
      order.indexOf(a.game) - order.indexOf(b.game) ||
      a.board.localeCompare(b.board, undefined, { numeric: true }),
  );
}
export interface StudentGameResults {
  state: ArcadeState;
  savedAt: string | null;
  scores: (Score & { updatedAt: string | null })[];
}
