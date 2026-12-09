import { getClassroomAuth, getClassroomDatabase } from "./firebase";
import type { WordAttempt } from "./wordGames";
export interface SavedWordAttempt extends WordAttempt {
  id: string;
  updatedAt: string | null;
}
export async function saveWordAttempt(
  uid: string,
  id: string,
  attempt: WordAttempt,
) {
  const auth = await getClassroomAuth();
  if (auth.currentUser?.uid !== uid)
    throw Error("Your account changed. Sign in again before saving.");
  const { doc, runTransaction, serverTimestamp } =
    await import("firebase/firestore");
  const db = await getClassroomDatabase();
  await runTransaction(db, async (tx) => {
    if (auth.currentUser?.uid !== uid) throw Error("Your account changed.");
    const ref = doc(db, "players", uid, "wordPractice", id);
    if (!(await tx.get(ref)).exists())
      tx.set(ref, { ...attempt, updatedAt: serverTimestamp() });
  });
}
export async function loadWordAttempts(
  uid: string,
): Promise<SavedWordAttempt[]> {
  const { collection, getDocs, query, orderBy, limit } =
    await import("firebase/firestore");
  const db = await getClassroomDatabase();
  const snapshot = await getDocs(
    query(
      collection(db, "players", uid, "wordPractice"),
      orderBy("updatedAt", "desc"),
      limit(200),
    ),
  );
  return snapshot.docs.map(
    (doc) =>
      ({
        ...doc.data(),
        id: doc.id,
        updatedAt: doc.data().updatedAt?.toDate?.().toISOString() ?? null,
      }) as SavedWordAttempt,
  );
}
export function wordPracticeError(error: unknown) {
  return (error as { code?: string })?.code === "permission-denied"
    ? "Spelling game saves need the updated classroom Firestore rules. Your teacher can copy them from Database setup in the Teacher area."
    : error instanceof Error
      ? error.message
      : "Could not save this word. Check your connection and retry.";
}
