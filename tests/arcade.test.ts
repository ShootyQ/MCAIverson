import { test } from "node:test";
import assert from "node:assert/strict";
import {
  usernameEmail,
  validState,
  validScore,
  isBetter,
  rankedScores,
} from "../src/arcadeModel.ts";
test("usernames normalize without requiring a real inbox", () => {
  assert.equal(
    usernameEmail(" LittleFox7 "),
    "littlefox7@students.mcaiverson.invalid",
  );
  for (const bad of ["a", "123abc", "a@b.com", "a b", "<script>"])
    assert.throws(() => usernameEmail(bad));
});
test("score payloads reject invalid values and rank each game correctly", () => {
  assert.equal(validScore("earth", 300, "2-3"), true);
  for (const value of [-1, NaN, Infinity, 0.5, 10000001])
    assert.equal(validScore("earth", value, "2"), false);
  assert.equal(validScore("farm", 145, "all"), false);
  assert.equal(validScore("trials", 0, "1"), false);
  assert.equal(validScore("injected", 100, "1"), false);
  assert.equal(validScore("earth", 100, "../path"), false);
  assert.equal(isBetter("earth", 300, 200), true);
  assert.equal(isBetter("trials", 300, 200), false);
  assert.equal(isBetter("trials", 100, 200), true);
  const scores = [
    {
      uid: "a",
      username: "fox",
      game: "earth" as const,
      board: "1",
      value: 100,
    },
    {
      uid: "b",
      username: "owl",
      game: "earth" as const,
      board: "1",
      value: 300,
    },
  ];
  assert.equal(rankedScores(scores, "earth")[0].uid, "b");
  assert.equal(rankedScores(scores, "trials")[0].uid, "a");
});
test("game snapshots are namespaced and bounded", () => {
  assert.equal(validState({ "multiply-arcade-farm-v1": "{}" }), true);
  assert.equal(validState({ "other-site-data": "{}" }), false);
  assert.equal(validState({ "multiply-arcade-farm-v1": {} }), false);
  assert.equal(
    validState({ "multiply-arcade-farm-v1": "x".repeat(200001) }),
    false,
  );
  assert.equal(validState(null), false);
});
