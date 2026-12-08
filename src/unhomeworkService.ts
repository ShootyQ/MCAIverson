import { getClassroomAuth, getClassroomDatabase } from "./firebase";
export interface ChoiceRecord {
  completed: string[];
  updatedAt: string | null;
}
export interface ChoiceStudent {
  uid: string;
  username: string;
  active: boolean;
}
export function observeUnhomeworkAuth(
  onUser: (user: { uid: string } | null) => void,
  onError: (e: unknown) => void,
) {
  let disposed = false,
    unsubscribe = () => {};
  Promise.all([getClassroomAuth(), import("firebase/auth")])
    .then(([auth, sdk]) => {
      if (!disposed)
        unsubscribe = sdk.onAuthStateChanged(auth, onUser, onError);
    })
    .catch((error) => {
      if (!disposed) onError(error);
    });
  return () => {
    disposed = true;
    unsubscribe();
  };
}
export async function unhomeworkStudent(
  uid: string,
): Promise<ChoiceStudent | null> {
  const { doc, getDoc } = await import("firebase/firestore");
  const db = await getClassroomDatabase();
  const snap = await getDoc(doc(db, "players", uid));
  return snap.exists() ? ({ uid, ...snap.data() } as ChoiceStudent) : null;
}
function read(data: Record<string, unknown> | undefined): ChoiceRecord {
  const timestamp = data?.updatedAt as { toDate?: () => Date } | undefined;
  let updatedAt: null | string = null;
  try {
    const date = timestamp?.toDate?.();
    if (date && Number.isFinite(date.getTime())) updatedAt = date.toISOString();
  } catch {}
  return {
    completed: Array.isArray(data?.completed)
      ? data.completed.filter(
          (value): value is string => typeof value === "string",
        )
      : [],
    updatedAt,
  };
}
export async function getUnhomework(
  uid: string,
  weekId: string,
): Promise<ChoiceRecord> {
  const { doc, getDoc } = await import("firebase/firestore");
  const db = await getClassroomDatabase();
  const snapshot = await getDoc(doc(db, "players", uid, "unhomework", weekId));
  return read(snapshot.data());
}
export async function markUnhomework(
  uid: string,
  weekId: string,
  activityId: string,
  done: boolean,
): Promise<ChoiceRecord> {
  const auth = await getClassroomAuth();
  if (auth.currentUser?.uid !== uid)
    throw Error("Your account changed. Sign in again before saving.");
  const { doc, runTransaction, serverTimestamp } =
    await import("firebase/firestore");
  const db = await getClassroomDatabase();
  await runTransaction(db, async (tx) => {
    if (auth.currentUser?.uid !== uid) throw Error("Your account changed.");
    const ref = doc(db, "players", uid, "unhomework", weekId);
    const previous = read((await tx.get(ref)).data());
    const completed = done
      ? [...new Set([...previous.completed, activityId])]
      : previous.completed.filter((id) => id !== activityId);
    tx.set(ref, { weekId, completed, updatedAt: serverTimestamp() });
  });
  return getUnhomework(uid, weekId);
}
export function choiceError(error: unknown) {
  if ((error as { code?: string })?.code === "permission-denied")
    return "Un-homework access is not ready. Your teacher needs to publish the updated classroom Firestore rules.";
  return error instanceof Error
    ? error.message
    : "Could not save un-homework. Check your connection and try again.";
}
