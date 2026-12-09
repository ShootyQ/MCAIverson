import { getClassroomAuth, getClassroomDatabase } from "./firebase";
import type { Assignment, AssignedActivity } from "./learningModules";
function iso(value: any): string | null {
  return value?.toDate?.().toISOString() ?? null;
}
export async function loadAssignments(
  uid: string,
): Promise<AssignedActivity[]> {
  const { collection, getDocs } = await import("firebase/firestore");
  const db = await getClassroomDatabase();
  const [assignments, progress] = await Promise.all([
    getDocs(collection(db, "players", uid, "assignments")),
    getDocs(collection(db, "players", uid, "assignmentProgress")),
  ]);
  const counts = new Map(
    progress.docs.map((d) => [
      d.id,
      { count: d.data().count ?? 0, updatedAt: iso(d.data().updatedAt) },
    ]),
  );
  return assignments.docs
    .map((d) => ({
      assignment: {
        ...d.data(),
        id: d.id,
        createdAt: iso(d.data().createdAt),
      } as Assignment,
      progress: counts.get(d.id) ?? { count: 0, updatedAt: null },
    }))
    .sort((a, b) =>
      (b.assignment.createdAt ?? "").localeCompare(
        a.assignment.createdAt ?? "",
      ),
    );
}
export async function createAssignment(
  uids: string[],
  draft: Omit<Assignment, "id" | "createdAt">,
) {
  if (!uids.length || uids.length > 400)
    throw Error("Choose between 1 and 400 students.");
  const { doc, collection, writeBatch, serverTimestamp } =
    await import("firebase/firestore");
  const db = await getClassroomDatabase();
  const id = doc(collection(db, "players", uids[0], "assignments")).id;
  const batch = writeBatch(db);
  for (const uid of [...new Set(uids)])
    batch.set(doc(db, "players", uid, "assignments", id), {
      ...draft,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  await batch.commit();
  return id;
}
export async function updateAssignment(
  recipients: string | string[],
  id: string,
  patch: Pick<Assignment, "instructions" | "dueDate" | "archived">,
) {
  const uids = typeof recipients === "string" ? [recipients] : recipients;
  if (!uids.length || uids.length > 400)
    throw Error("Choose between 1 and 400 recipients.");
  const { doc, writeBatch, serverTimestamp } =
    await import("firebase/firestore");
  const db = await getClassroomDatabase(),
    batch = writeBatch(db);
  for (const uid of uids)
    batch.update(doc(db, "players", uid, "assignments", id), {
      ...patch,
      updatedAt: serverTimestamp(),
    });
  await batch.commit();
}
export async function creditAssignment(
  uid: string,
  id: string,
  eventId: string,
) {
  const auth = await getClassroomAuth();
  if (auth.currentUser?.uid !== uid)
    throw Error("Your account changed. Sign in again to sync practice.");
  const { doc, runTransaction, serverTimestamp } =
    await import("firebase/firestore");
  const db = await getClassroomDatabase();
  await runTransaction(db, async (tx) => {
    if (auth.currentUser?.uid !== uid) throw Error("Your account changed.");
    const event = doc(db, "players", uid, "assignments", id, "events", eventId),
      progress = doc(db, "players", uid, "assignmentProgress", id);
    if ((await tx.get(event)).exists()) return;
    const [a, p] = await Promise.all([
      tx.get(doc(db, "players", uid, "assignments", id)),
      tx.get(progress),
    ]);
    if (!a.exists() || a.data().archived)
      throw Error("This assignment is no longer active.");
    tx.set(event, { updatedAt: serverTimestamp() });
    tx.set(progress, {
      count: (p.data()?.count ?? 0) + 1,
      lastEventId: eventId,
      updatedAt: serverTimestamp(),
    });
  });
}
export function assignmentError(e: unknown) {
  return (e as { code?: string })?.code === "permission-denied"
    ? "Assignment access is not ready. Publish the updated classroom Firestore rules from Class management."
    : e instanceof Error
      ? e.message
      : "Could not load assignments. Please retry.";
}
