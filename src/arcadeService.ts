import { initializeApp, deleteApp } from "firebase/app";
import {
  getAuth,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
  setPersistence,
  browserSessionPersistence,
  inMemoryPersistence,
  createUserWithEmailAndPassword,
  deleteUser,
  type User,
} from "firebase/auth";
import {
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  where,
  limit,
  runTransaction,
  setDoc,
  serverTimestamp,
} from "firebase/firestore";
import { firebaseApp, getClassroomDatabase } from "./firebase";
import {
  usernameEmail,
  isBetter,
  validScore,
  validState,
  type Player,
  type Score,
  type GameId,
  type ArcadeState,
} from "./arcadeModel";
export function observePlayerAuth(
  onUser: (u: User | null) => void,
  onError: (e: unknown) => void,
) {
  return onAuthStateChanged(getAuth(firebaseApp), onUser, onError);
}
export async function studentSignIn(username: string, password: string) {
  const auth = getAuth(firebaseApp);
  await setPersistence(auth, browserSessionPersistence);
  return signInWithEmailAndPassword(auth, usernameEmail(username), password);
}
export function studentSignOut() {
  return signOut(getAuth(firebaseApp));
}
function requireUid(uid: string) {
  if (getAuth(firebaseApp).currentUser?.uid !== uid)
    throw new Error("Your account changed. Please sign in again.");
}
export async function loadPlayer(uid: string): Promise<Player | null> {
  requireUid(uid);
  const db = await getClassroomDatabase();
  const snap = await getDoc(doc(db, "players", uid));
  return snap.exists() ? ({ ...snap.data(), uid } as Player) : null;
}
export async function loadArcade(uid: string) {
  requireUid(uid);
  const db = await getClassroomDatabase();
  const snap = await getDoc(doc(db, "players", uid, "arcade", "state"));
  const data = snap.data();
  return {
    state: validState(data?.state) ? data.state : {},
    revision: typeof data?.revision === "number" ? data.revision : 0,
  };
}
export async function saveArcade(
  uid: string,
  state: ArcadeState,
  revision: number,
) {
  requireUid(uid);
  if (!validState(state)) throw Error("Game save is too large or invalid.");
  const db = await getClassroomDatabase();
  return runTransaction(db, async (tx) => {
    requireUid(uid);
    const ref = doc(db, "players", uid, "arcade", "state");
    const snap = await tx.get(ref);
    if ((snap.data()?.revision ?? 0) !== revision)
      throw Error(
        "This profile was updated on another device. Reload before continuing.",
      );
    tx.set(ref, {
      state,
      revision: revision + 1,
      updatedAt: serverTimestamp(),
    });
    return revision + 1;
  });
}
export async function saveScore(
  player: Player,
  game: GameId,
  value: number,
  board: string,
) {
  requireUid(player.uid);
  if (!validScore(game, value, board)) throw Error("Invalid game result.");
  const db = await getClassroomDatabase();
  await runTransaction(db, async (tx) => {
    requireUid(player.uid);
    const ref = doc(db, "scores", `${player.uid}_${game}_${board}`);
    const previous = await tx.get(ref);
    if (!isBetter(game, value, previous.data()?.value)) return;
    tx.set(ref, {
      uid: player.uid,
      username: player.username,
      game,
      board,
      value,
      updatedAt: serverTimestamp(),
    });
  });
}
export async function loadScores(
  game: GameId,
  board: string,
): Promise<Score[]> {
  const db = await getClassroomDatabase();
  const result = await getDocs(
    query(
      collection(db, "scores"),
      where("game", "==", game),
      where("board", "==", board),
      limit(200),
    ),
  );
  return result.docs.map((d) => d.data() as Score);
}
export async function listPlayers(): Promise<Player[]> {
  const db = await getClassroomDatabase();
  const result = await getDocs(query(collection(db, "players"), limit(100)));
  return result.docs
    .map((d) => ({ ...d.data(), uid: d.id }) as Player)
    .sort((a, b) => a.username.localeCompare(b.username));
}
export async function createPlayer(username: string, password: string) {
  const email = usernameEmail(username);
  username = email.split("@")[0];
  if (password.length < 8)
    throw Error("Choose a temporary password with at least 8 characters.");
  const db = await getClassroomDatabase();
  const secondary = initializeApp(
    firebaseApp.options,
    `provision-${crypto.randomUUID()}`,
  );
  let created: User | undefined;
  try {
    const auth = getAuth(secondary);
    await setPersistence(auth, inMemoryPersistence);
    created = (await createUserWithEmailAndPassword(auth, email, password))
      .user;
    const uid = created.uid;
    await runTransaction(db, async (tx) => {
      const ref = doc(db, "usernames", username);
      if ((await tx.get(ref)).exists())
        throw Error("That username is already taken.");
      tx.set(ref, { uid });
      tx.set(doc(db, "players", uid), {
        username,
        active: true,
        createdAt: serverTimestamp(),
      });
    });
    return { uid, username, active: true };
  } catch (error) {
    if (created)
      try {
        await deleteUser(created);
      } catch {
        throw Error(
          "Account setup failed and could not be rolled back. Check Firebase Authentication before retrying.",
        );
      }
    throw error;
  } finally {
    await deleteApp(secondary);
  }
}
export function arcadeError(error: unknown) {
  const code = (error as { code?: string })?.code;
  if (code === "permission-denied")
    return "Classroom database access is not ready. The teacher needs to publish the classroom Firestore rules.";
  if (
    code === "auth/invalid-credential" ||
    code === "auth/user-not-found" ||
    code === "auth/wrong-password"
  )
    return "That username or password did not work. Ask your teacher if you need help.";
  if (code === "auth/email-already-in-use")
    return "That username already has an account. Choose another, or check Firebase Authentication.";
  if (code === "auth/weak-password")
    return "Firebase rejected this password. Choose a stronger password that meets the project’s password policy.";
  if (code === "auth/too-many-requests")
    return "Too many sign-in attempts. Wait a little and try again.";
  if (code === "unavailable" || code === "auth/network-request-failed")
    return "Could not reach the classroom service. Check your connection and retry.";
  return error instanceof Error
    ? error.message
    : "Something went wrong. Please try again.";
}
export async function setPlayerActive(uid: string, active: boolean) {
  const db = await getClassroomDatabase();
  await setDoc(doc(db, "players", uid), { active }, { merge: true });
}

// Teacher-only reads use the same saved snapshots as the student's arcade.
// Firestore enforces teacher access; this never loads another student's Auth data.
export async function loadStudentResults(
  uid: string,
): Promise<import("./studentResults").StudentGameResults> {
  const db = await getClassroomDatabase();
  const [snapshot, results] = await Promise.all([
    getDoc(doc(db, "players", uid, "arcade", "state")),
    getDocs(
      query(collection(db, "scores"), where("uid", "==", uid), limit(200)),
    ),
  ]);
  function iso(value: unknown): string | null {
    if (
      value &&
      typeof value === "object" &&
      "toDate" in value &&
      typeof value.toDate === "function"
    ) {
      const date = value.toDate();
      if (date instanceof Date && Number.isFinite(date.getTime()))
        return date.toISOString();
    }
    return null;
  }
  const state = snapshot.data();
  return {
    state: validState(state?.state) ? state.state : {},
    savedAt: iso(state?.updatedAt),
    scores: results.docs.map(
      (d) =>
        ({
          ...d.data(),
          updatedAt: iso(d.data().updatedAt),
        }) as import("./studentResults").StudentGameResults["scores"][number],
    ),
  };
}
