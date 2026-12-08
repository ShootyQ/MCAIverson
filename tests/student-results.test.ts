import { test } from "node:test";
import assert from "node:assert/strict";
import {
  summarizeMath,
  tableLabel,
  scoreLabel,
  sortStudentScores,
} from "../src/studentResults.ts";
test("math report keeps farm and arcade goals separate and respects exact table/fact counts", () => {
  const report = summarizeMath({
    "multiply-arcade-farm-v1": JSON.stringify({
      fast: { "2x3": 5, "2x4": 3, "3x2": 5 },
      rewards: 4,
    }),
    "multiply-arcade-progress-v1": JSON.stringify({
      "2x3": { independent: 1, practiced: 4 },
      "2x4": { independent: 2, practiced: 2 },
    }),
  });
  assert.equal(report.farmMastered, 2);
  assert.equal(report.arcadeGoals, 1);
  assert.equal(report.animalsEarned, 4);
  assert.equal(report.successfulResponses, 6);
  assert.equal(report.tables[1].farmMastered, 1);
  assert.equal(report.tables[1].farmGrowing, 1);
  assert.equal(report.tables[1].arcadeGoals, 1);
  assert.equal(report.tables[2].farmMastered, 1);
  assert.equal(report.tables[1].facts[2].independent, 1);
});
test("empty, corrupt, and out-of-range data do not fabricate progress", () => {
  const empty = summarizeMath({});
  assert.equal(empty.hasData, false);
  assert.equal(empty.farmMastered, 0);
  assert.equal(empty.tables.length, 12);
  const bad = summarizeMath({
    "multiply-arcade-farm-v1": "broken",
    "multiply-arcade-progress-v1": JSON.stringify({
      "2x3": { independent: -1, practiced: "9" },
      "99x99": { independent: 20, practiced: 99 },
    }),
  });
  assert.equal(bad.malformed, true);
  assert.equal(bad.arcadeGoals, 0);
  assert.equal(bad.successfulResponses, 0);
});
test("score formatting preserves game metrics, separate boards, and attached dates", () => {
  assert.equal(scoreLabel({ game: "trials", value: 45678 }), "45.68 seconds");
  assert.equal(tableLabel("2-3"), "2, 3 times tables");
  assert.equal(tableLabel("mixed"), "All 1–12 tables");
  const rows = sortStudentScores([
    {
      uid: "fox",
      username: "fox",
      game: "trials" as const,
      board: "12",
      value: 3000,
      updatedAt: "2026-12-08",
    },
    {
      uid: "fox",
      username: "fox",
      game: "earth" as const,
      board: "2",
      value: 100,
      updatedAt: null,
    },
  ]);
  assert.equal(rows[0].game, "earth");
  assert.equal(rows[1].updatedAt, "2026-12-08");
});
