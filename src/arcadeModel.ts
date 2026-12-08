export type GameId = "earth" | "race" | "farm" | "pinball" | "trials";
export const games: Record<
  GameId,
  { name: string; metric: string; lower: boolean }
> = {
  earth: { name: "Earth Defense", metric: "Points", lower: false },
  race: {
    name: "Fact Racers",
    metric: "Correct answers in a finished race",
    lower: false,
  },
  farm: { name: "Multiplication Farm", metric: "Facts mastered", lower: false },
  pinball: { name: "Number Pinball", metric: "Points", lower: false },
  trials: { name: "Timed Trials", metric: "Fastest 30-fact time", lower: true },
};
export interface Player {
  uid: string;
  username: string;
  active: boolean;
}
export interface Score {
  uid: string;
  username: string;
  game: GameId;
  board: string;
  value: number;
}
export type ArcadeState = Record<string, string>;
export function usernameEmail(username: string) {
  const normalized = username.trim().toLowerCase();
  if (!/^[a-z][a-z0-9_-]{2,23}$/.test(normalized))
    throw new Error(
      "Use 3–24 letters, numbers, underscores, or hyphens; start with a letter.",
    );
  return `${normalized}@students.mcaiverson.invalid`;
}
export function validState(value: unknown): value is ArcadeState {
  return (
    !!value &&
    typeof value === "object" &&
    !Array.isArray(value) &&
    Object.keys(value).length <= 12 &&
    Object.entries(value).every(
      ([key, item]) =>
        key.startsWith("multiply-arcade-") &&
        typeof item === "string" &&
        item.length <= 200000,
    ) &&
    JSON.stringify(value).length < 400000
  );
}
export function validScore(
  game: unknown,
  value: unknown,
  board: unknown,
): boolean {
  return (
    typeof game === "string" &&
    game in games &&
    Number.isInteger(value) &&
    (value as number) >= 0 &&
    (value as number) <= 10000000 &&
    (game !== "farm" || (value as number) <= 144) &&
    (game !== "trials" || (value as number) > 0) &&
    typeof board === "string" &&
    /^(all|mixed|[0-9]+(-[0-9]+)*)$/.test(board) &&
    board.length <= 40
  );
}
export function isBetter(game: GameId, value: number, previous?: number) {
  return (
    previous === undefined ||
    (games[game].lower ? value < previous : value > previous)
  );
}
export function rankedScores(scores: Score[], game: GameId) {
  return [...scores].sort(
    (a, b) =>
      (games[game].lower ? a.value - b.value : b.value - a.value) ||
      a.username.localeCompare(b.username),
  );
}
