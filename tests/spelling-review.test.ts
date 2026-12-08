import { test } from "node:test";
import assert from "node:assert/strict";
import {
  spellingLists,
  mixedWords,
  wordsFor,
  reviewRound,
} from "../src/spellingLists.ts";
import { weeks } from "../src/data.ts";
test("imported lists preserve groups, bonus words, empty weeks and one canonical current list", () => {
  assert.equal(spellingLists.length, 15);
  assert.equal(new Set(spellingLists.map((list) => list.id)).size, 15);
  assert.equal(
    spellingLists.find((list) => list.id === "2026-27-week-8")!.groups.blue
      .length,
    0,
  );
  const first = spellingLists.find((list) => list.id === "2026-27-week-1")!;
  assert.equal(wordsFor(first, "blue").length, 8);
  assert.equal(wordsFor(first, "blue", true).length, 10);
  assert.deepEqual(first.bonus?.red, ["Body", "Music"]);
  assert.equal(weeks[0].spelling, spellingLists[0].groups);
  assert.equal(weeks[1].spelling.blue[0], "High");
  assert.ok(
    spellingLists
      .find((list) => list.id === "2026-10-19")!
      .groups.blue.includes("Turn"),
  );
});
test("mixed review excludes the current assignment, deduplicates words and honors bonus choices", () => {
  const normal = mixedWords("red", weeks[0].id);
  assert.ok(!normal.includes("Describe"));
  assert.ok(!normal.includes("Body"));
  assert.ok(mixedWords("red", weeks[0].id, true).includes("Body"));
  assert.equal(
    normal.length,
    new Set(normal.map((word) => word.toLowerCase())).size,
  );
  assert.ok(normal.includes("Invisible"));
});
test("round selection is bounded, without repeats or mutation of the catalog", () => {
  const words = ["one", "two", "three"];
  const round = reviewRound(words, 2, () => 0);
  assert.equal(round.length, 2);
  assert.equal(new Set(round).size, 2);
  assert.deepEqual(words, ["one", "two", "three"]);
  assert.deepEqual(reviewRound([], 10), []);
});
