import { test } from "node:test";
import assert from "node:assert/strict";
import {
  createProgressService,
  emptyProgress,
  scoreAnswer,
  maskWord,
} from "../src/progress.ts";
function fixture() {
  const m = new Map<string, string>();
  return {
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => {
      m.set(k, v);
    },
    removeItem: (k: string) => {
      m.delete(k);
    },
  };
}
test("keeps student and weekly records separate, persists, and resets all demo data", () => {
  const storage = fixture();
  const service = createProgressService(storage);
  service.write("robin", "week1", { ...emptyProgress(), completed: ["walk"] });
  service.write("robin", "week2", { ...emptyProgress(), versePractices: 2 });
  service.write("river", "week1", {
    ...emptyProgress(),
    spelling: [{ date: "2026-12-08", correct: 3, total: 8 }],
  });
  assert.deepEqual(
    createProgressService(storage).read("robin", "week1").completed,
    ["walk"],
  );
  assert.equal(service.read("robin", "week2").versePractices, 2);
  assert.equal(service.read("river", "week1").spelling.length, 1);
  assert.deepEqual(service.read("sage", "week1"), emptyProgress());
  service.reset();
  assert.deepEqual(service.read("robin", "week1"), emptyProgress());
  assert.deepEqual(service.read("river", "week1"), emptyProgress());
});
test("handles corrupt storage and reports failed writes", () => {
  const storage = fixture();
  storage.setItem("iverson-demo-v1", "broken");
  const service = createProgressService(storage);
  assert.deepEqual(service.read("robin", "week1"), emptyProgress());
  const broken = createProgressService({
    ...storage,
    setItem: () => {
      throw Error("quota");
    },
  });
  assert.equal(broken.write("robin", "week1", emptyProgress()), false);
});
test("spelling accepts casing and surrounding spaces but rejects partial answers", () => {
  assert.equal(scoreAnswer(" Kindness ", "kindness"), true);
  assert.equal(scoreAnswer("kind", "kindness"), false);
  assert.equal(scoreAnswer("", "kindness"), false);
  assert.equal(maskWord("kindness"), "k______s");
});
