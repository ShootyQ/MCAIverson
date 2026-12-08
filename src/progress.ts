export interface Result {
  date: string;
  correct: number;
  total: number;
}
export interface Progress {
  completed: string[];
  versePractices: number;
  spelling: Result[];
}
export interface ProgressService {
  read(student: string, week: string): Progress;
  write(student: string, week: string, value: Progress): boolean;
  reset(): boolean;
}
export const emptyProgress = (): Progress => ({
  completed: [],
  versePractices: 0,
  spelling: [],
});
export function createProgressService(
  storage: Pick<Storage, "getItem" | "setItem" | "removeItem">,
): ProgressService {
  const key = "iverson-demo-v1";
  const all = (): Record<string, Progress> => {
    try {
      const data = JSON.parse(storage.getItem(key) || "{}");
      return data && typeof data === "object" && !Array.isArray(data)
        ? data
        : {};
    } catch {
      return {};
    }
  };
  return {
    read(student, week) {
      const p = all()[`${student}:${week}`];
      return p &&
        Array.isArray(p.completed) &&
        Array.isArray(p.spelling) &&
        typeof p.versePractices === "number"
        ? p
        : emptyProgress();
    },
    write(student, week, value) {
      try {
        storage.setItem(
          key,
          JSON.stringify({ ...all(), [`${student}:${week}`]: value }),
        );
        return true;
      } catch {
        return false;
      }
    },
    reset() {
      try {
        storage.removeItem(key);
        return true;
      } catch {
        return false;
      }
    },
  };
}
export function scoreAnswer(answer: string, expected: string) {
  return answer.trim().toLocaleLowerCase() === expected.toLocaleLowerCase();
}
export function maskWord(word: string) {
  return (
    word.slice(0, 1) + "_".repeat(Math.max(1, word.length - 2)) + word.slice(-1)
  );
}
