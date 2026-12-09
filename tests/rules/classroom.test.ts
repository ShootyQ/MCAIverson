import { before, after, beforeEach, test } from "node:test";
import { readFileSync } from "node:fs";
import {
  initializeTestEnvironment,
  assertSucceeds,
  assertFails,
  type RulesTestEnvironment,
} from "@firebase/rules-unit-testing";
import {
  doc,
  setDoc,
  getDoc,
  getDocs,
  collection,
  query,
  where,
  serverTimestamp,
  writeBatch,
} from "firebase/firestore";
let env: RulesTestEnvironment;
before(async () => {
  env = await initializeTestEnvironment({
    projectId: "demo-mcaiverson",
    firestore: {
      host: "127.0.0.1",
      port: 8088,
      rules: readFileSync("firestore.rules", "utf8"),
    },
  });
});
after(async () => env?.cleanup());
beforeEach(async () => {
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async (c) => {
    const db = c.firestore();
    for (const [uid, username] of [
      ["fox", "littlefox"],
      ["owl", "wiseowl"],
      ["inactive", "sleepyowl"],
    ])
      await setDoc(doc(db, "players", uid), {
        username,
        active: uid !== "inactive",
        createdAt: serverTimestamp(),
      });
  });
});
const student = (uid = "fox") =>
  env
    .authenticatedContext(uid, {
      email: `${uid}@students.mcaiverson.invalid`,
      firebase: { sign_in_provider: "password" },
    })
    .firestore();
const teacher = () =>
  env
    .authenticatedContext("teacher", {
      email: "andrewpcarlson85@gmail.com",
      email_verified: true,
      firebase: { sign_in_provider: "google.com" },
    })
    .firestore();
const score = (uid = "fox", value = 100) => ({
  uid,
  username: uid === "fox" ? "littlefox" : "wiseowl",
  game: "earth",
  board: "2",
  value,
  updatedAt: serverTimestamp(),
});
test("teacher provisions membership; students cannot self-enroll or read the roster", async () => {
  const db = teacher(),
    batch = writeBatch(db);
  batch.set(doc(db, "usernames", "newkid"), { uid: "new" });
  batch.set(doc(db, "players", "new"), {
    username: "newkid",
    active: true,
    createdAt: serverTimestamp(),
  });
  await assertSucceeds(batch.commit());
  await assertSucceeds(getDocs(collection(db, "players")));
  await assertFails(getDocs(collection(student(), "players")));
  await assertFails(
    setDoc(doc(student(), "players", "fox"), {
      username: "admin",
      active: true,
    }),
  );
  await assertFails(
    setDoc(doc(student("stranger"), "players", "stranger"), {
      username: "stranger",
      active: true,
      createdAt: serverTimestamp(),
    }),
  );
  await assertFails(getDoc(doc(student(), "players", "owl")));
});
test("only active owners can write state, with version checks; teacher can inspect", async () => {
  const db = student(),
    ref = doc(db, "players", "fox", "arcade", "state");
  await assertSucceeds(
    setDoc(ref, {
      state: { "multiply-arcade-farm-v1": "{}" },
      revision: 1,
      updatedAt: serverTimestamp(),
    }),
  );
  await assertSucceeds(
    setDoc(ref, { state: {}, revision: 2, updatedAt: serverTimestamp() }),
  );
  await assertFails(
    setDoc(ref, { state: {}, revision: 2, updatedAt: serverTimestamp() }),
  );
  await assertFails(
    setDoc(doc(student("owl"), "players", "fox", "arcade", "state"), {
      state: {},
      revision: 3,
      updatedAt: serverTimestamp(),
    }),
  );
  await assertFails(
    getDoc(doc(student("owl"), "players", "fox", "arcade", "state")),
  );
  await assertSucceeds(
    getDoc(doc(teacher(), "players", "fox", "arcade", "state")),
  );
  await assertFails(
    setDoc(doc(student("inactive"), "players", "inactive", "arcade", "state"), {
      state: {},
      revision: 1,
      updatedAt: serverTimestamp(),
    }),
  );
});
test("scoreboards are class-only and cannot impersonate another student or lower a best", async () => {
  const db = student(),
    ref = doc(db, "scores", "fox_earth_2");
  await assertSucceeds(setDoc(ref, score()));
  await assertSucceeds(setDoc(ref, score("fox", 200)));
  await assertFails(setDoc(ref, score("fox", 100)));
  await assertFails(setDoc(doc(db, "scores", "owl_earth_2"), score("owl")));
  await assertFails(setDoc(ref, { ...score(), username: "Someone Else" }));
  await assertFails(setDoc(ref, { ...score(), value: -1 }));
  await assertSucceeds(
    getDocs(
      query(
        collection(student("owl"), "scores"),
        where("game", "==", "earth"),
        where("board", "==", "2"),
      ),
    ),
  );
  await assertFails(
    getDocs(collection(env.unauthenticatedContext().firestore(), "scores")),
  );
  await assertFails(getDocs(collection(student("stranger"), "scores")));
  await assertFails(getDocs(collection(student("inactive"), "scores")));
});
test("timed trials improve downward; inactive users cannot save scores", async () => {
  const db = student(),
    ref = doc(db, "scores", "fox_trials_1");
  const trial = { ...score(), game: "trials", board: "1", value: 50000 };
  await assertSucceeds(setDoc(ref, trial));
  await assertSucceeds(setDoc(ref, { ...trial, value: 40000 }));
  await assertFails(setDoc(ref, { ...trial, value: 60000 }));
  await assertFails(
    setDoc(doc(student("inactive"), "scores", "inactive_earth_2"), {
      ...score("inactive"),
      username: "sleepyowl",
    }),
  );
  await assertFails(
    setDoc(doc(student(), "anything", "else"), { value: true }),
  );
});
test("email alone does not grant teacher permissions", async () => {
  for (const token of [
    {
      email: "andrewpcarlson85@gmail.com",
      email_verified: false,
      firebase: { sign_in_provider: "google.com" },
    },
    {
      email: "andrewpcarlson85@gmail.com",
      email_verified: true,
      firebase: { sign_in_provider: "password" },
    },
    {
      email: "other@gmail.com",
      email_verified: true,
      firebase: { sign_in_provider: "google.com" },
    },
  ]) {
    await assertFails(
      getDocs(
        collection(
          env.authenticatedContext("pretender", token).firestore(),
          "players",
        ),
      ),
    );
  }
});

test("Mrs. Iverson can manage the class, but the typo and unverified accounts cannot", async () => {
  const token = {
    email: "jiverson@minnetonkachristian.com",
    email_verified: true,
    firebase: { sign_in_provider: "google.com" },
  };
  const db = env.authenticatedContext("iverson", token).firestore();
  await assertSucceeds(getDocs(collection(db, "players")));
  const batch = writeBatch(db);
  batch.set(doc(db, "usernames", "iversonstudent"), { uid: "newchild" });
  batch.set(doc(db, "players", "newchild"), {
    username: "iversonstudent",
    active: true,
    createdAt: serverTimestamp(),
  });
  await assertSucceeds(batch.commit());
  for (const other of [
    { ...token, email: "jiverson@minetonkachristian.com" },
    { ...token, email_verified: false },
    { ...token, firebase: { sign_in_provider: "password" } },
  ])
    await assertFails(
      getDocs(
        collection(
          env.authenticatedContext("not-teacher", other).firestore(),
          "players",
        ),
      ),
    );
});

test("un-homework marks are private per student and week; teachers can read but not mark for children", async () => {
  const db = student(),
    ref = doc(db, "players", "fox", "unhomework", "2026-12-07");
  const data = {
    weekId: "2026-12-07",
    completed: ["week15-factors", "week15-flower"],
    updatedAt: serverTimestamp(),
  };
  await assertSucceeds(setDoc(ref, data));
  await assertSucceeds(
    getDoc(doc(teacher(), "players", "fox", "unhomework", "2026-12-07")),
  );
  await assertFails(
    getDoc(doc(student("owl"), "players", "fox", "unhomework", "2026-12-07")),
  );
  await assertFails(
    setDoc(
      doc(student("owl"), "players", "fox", "unhomework", "2026-12-07"),
      data,
    ),
  );
  await assertFails(
    setDoc(doc(teacher(), "players", "fox", "unhomework", "2026-12-07"), data),
  );
  await assertFails(
    getDoc(
      doc(
        env.unauthenticatedContext().firestore(),
        "players",
        "fox",
        "unhomework",
        "2026-12-07",
      ),
    ),
  );
  await assertSucceeds(setDoc(ref, { ...data, completed: ["week15-flower"] }));
  await assertSucceeds(
    setDoc(doc(db, "players", "fox", "unhomework", "2026-12-14"), {
      ...data,
      weekId: "2026-12-14",
      completed: [],
    }),
  );
  await assertFails(setDoc(ref, { ...data, completed: ["x", "x"] }));
  await assertFails(
    setDoc(ref, { ...data, completed: ["1", "2", "3", "4", "5", "6"] }),
  );
  await assertFails(setDoc(ref, { ...data, completed: [{}] }));
  await assertFails(setDoc(ref, { ...data, weekId: "2026-12-14" }));
  await assertFails(
    setDoc(
      doc(
        student("inactive"),
        "players",
        "inactive",
        "unhomework",
        "2026-12-07",
      ),
      data,
    ),
  );
});

test("spelling attempts belong to their student and are immutable bounded practice records", async () => {
  const attempt = {
    word: "School",
    game: "detective",
    listId: "2026-12-07",
    group: "blue",
    spellingCorrect: true,
    meaningCorrect: true,
    assisted: false,
    updatedAt: serverTimestamp(),
  };
  const path = ["players", "fox", "wordPractice", "round_0"] as const;
  await assertSucceeds(setDoc(doc(student(), ...path), attempt));
  await assertSucceeds(getDoc(doc(student(), ...path)));
  await assertSucceeds(
    getDocs(collection(teacher(), "players", "fox", "wordPractice")),
  );
  await assertFails(getDoc(doc(student("owl"), ...path)));
  await assertFails(
    getDoc(doc(env.unauthenticatedContext().firestore(), ...path)),
  );
  await assertFails(setDoc(doc(student("owl"), ...path), attempt));
  await assertFails(
    setDoc(doc(student(), ...path), { ...attempt, spellingCorrect: false }),
  );
  for (const patch of [
    { word: "x".repeat(41) },
    { game: "other" },
    { group: "other" },
    { assisted: "no" },
    { extra: true },
    { game: "garden", meaningCorrect: true },
  ])
    await assertFails(
      setDoc(doc(student(), "players", "fox", "wordPractice", "bad"), {
        ...attempt,
        ...patch,
      }),
    );
  await assertFails(
    setDoc(
      doc(student("inactive"), "players", "inactive", "wordPractice", "new"),
      attempt,
    ),
  );
});

test("teacher assignments enforce immutable settings and private idempotent participation credit", async () => {
  const a = {
    title: "Farm practice",
    instructions: "Try some facts",
    dueDate: "",
    game: "farm",
    tables: [2],
    words: [],
    listId: "",
    group: "blue",
    bonus: false,
    target: 2,
    archived: false,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  const path = ["players", "fox", "assignments", "task"] as const;
  await assertSucceeds(setDoc(doc(teacher(), ...path), a));
  await assertSucceeds(getDoc(doc(student(), ...path)));
  await assertFails(getDoc(doc(student("owl"), ...path)));
  await assertFails(setDoc(doc(student(), ...path), a));
  await assertFails(setDoc(doc(teacher(), ...path), { ...a, target: 100 }));
  for (const patch of [
    { target: 0 },
    { tables: [13] },
    { words: ["x"] },
    { game: "invalid" },
    { target: 2.5 },
  ])
    await assertFails(
      setDoc(doc(teacher(), "players", "fox", "assignments", "invalid"), {
        ...a,
        ...patch,
      }),
    );
  const db = student();
  const progress = doc(db, "players", "fox", "assignmentProgress", "task");
  await assertFails(
    setDoc(progress, {
      count: 1,
      lastEventId: "one",
      updatedAt: serverTimestamp(),
    }),
  );
  const event = doc(
    db,
    "players",
    "fox",
    "assignments",
    "task",
    "events",
    "one",
  );
  await assertFails(setDoc(event, { updatedAt: serverTimestamp() }));
  const batch = writeBatch(db);
  batch.set(event, { updatedAt: serverTimestamp() });
  batch.set(progress, {
    count: 1,
    lastEventId: "one",
    updatedAt: serverTimestamp(),
  });
  await assertSucceeds(batch.commit());
  await assertFails(
    setDoc(progress, {
      count: 2,
      lastEventId: "one",
      updatedAt: serverTimestamp(),
    }),
  );
  await assertSucceeds(
    getDoc(doc(teacher(), "players", "fox", "assignmentProgress", "task")),
  );
  await assertFails(
    getDoc(doc(student("owl"), "players", "fox", "assignmentProgress", "task")),
  );
  await assertSucceeds(
    setDoc(
      doc(teacher(), ...path),
      { archived: true, updatedAt: serverTimestamp() },
      { merge: true },
    ),
  );
  const after = writeBatch(db);
  after.set(doc(db, "players", "fox", "assignments", "task", "events", "two"), {
    updatedAt: serverTimestamp(),
  });
  after.set(progress, {
    count: 2,
    lastEventId: "two",
    updatedAt: serverTimestamp(),
  });
  await assertFails(after.commit());
});
