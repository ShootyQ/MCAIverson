import { loadStudentResults } from "./arcadeService";
import { loadWordAttempts } from "./wordPracticeService";
import { getUnhomework } from "./unhomeworkService";
const cache = new Map<string, { at: number; value: Promise<any> }>();
function cached<T>(key: string, load: () => Promise<T>): Promise<T> {
  const previous = cache.get(key);
  if (previous && Date.now() - previous.at < 60000) return previous.value;
  const value = load().catch((e) => {
    cache.delete(key);
    throw e;
  });
  cache.set(key, { at: Date.now(), value });
  return value;
}
export const studentMath = (uid: string) =>
  cached(`math:${uid}`, () => loadStudentResults(uid));
export const studentWords = (uid: string) =>
  cached(`words:${uid}`, () => loadWordAttempts(uid));
export const studentChoices = (uid: string, week: string) =>
  cached(`choices:${uid}:${week}`, () => getUnhomework(uid, week));
export function clearTeacherCache() {
  cache.clear();
}
