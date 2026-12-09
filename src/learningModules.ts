export type ModuleId = "math" | "words" | "unhomework";
export const learningModules = [
  {
    id: "math" as const,
    report: "math" as const,
    title: "Math",
    description:
      "Multiplication facts, table mastery, and game personal bests.",
    route: "/arcade",
    assignable: true,
    games: ["earth", "race", "farm", "pinball"],
  },
  {
    id: "words" as const,
    report: "words" as const,
    title: "Word Work",
    description:
      "Spelling, meanings, and independent or hint-assisted practice.",
    route: "/word-play",
    assignable: true,
    games: ["detective", "garden"],
  },
  {
    id: "unhomework" as const,
    report: "unhomework" as const,
    title: "Un-homework",
    description: "Optional weekly choices recorded by each student.",
    route: "/",
    assignable: false,
    games: [],
  },
];
export const activityNames: Record<string, string> = {
  earth: "Earth Defense",
  race: "Fact Racers",
  farm: "Multiplication Farm",
  pinball: "Number Pinball",
  detective: "Word Detective",
  garden: "Letter Garden",
};
export interface Assignment {
  id: string;
  title: string;
  instructions: string;
  dueDate: string;
  game: string;
  tables: number[];
  words: string[];
  listId: string;
  group: "blue" | "red";
  bonus: boolean;
  target: number | null;
  archived: boolean;
  createdAt: string | null;
}
export interface AssignmentProgress {
  count: number;
  updatedAt: string | null;
}
export interface AssignedActivity {
  assignment: Assignment;
  progress: AssignmentProgress;
}
export const isWordGame = (game: string) =>
  game === "detective" || game === "garden";
export function assignmentStatus(a: Assignment, p: AssignmentProgress) {
  return !p.count
    ? "Not started"
    : a.target === null
      ? "Practiced"
      : p.count >= a.target
        ? "Completed"
        : "In progress";
}
