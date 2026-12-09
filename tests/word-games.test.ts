import { test } from "node:test";
import assert from "node:assert/strict";
import { spellingLists, wordsFor } from "../src/spellingLists";
import { meaningFor } from "../src/wordVocabulary";
import { wordChoices, scrambledLetters } from "../src/wordGames";
test("every assigned and bonus word has a classroom meaning", () => {
  for (const list of spellingLists)
    for (const group of ["blue", "red"] as const)
      for (const word of wordsFor(list, group, true))
        assert.ok(meaningFor(word), word);
});
test("letter tiles preserve repeated letters and do not reveal the answer", () => {
  for (const word of ["school", "literally", "invisible", "never", "tree"]) {
    const tiles = scrambledLetters(word, () => 0.99);
    assert.equal(tiles.slice().sort().join(""), word.split("").sort().join(""));
    assert.notEqual(tiles.join(""), word);
  }
});
test("meaning choices have one target, distinct distractors, and avoid synonyms", () => {
  const choices = wordChoices(
    "Big",
    ["Big", "Large", "Small", "School"],
    () => 0.4,
  );
  assert.equal(choices.length, 4);
  assert.equal(new Set(choices).size, 4);
  assert.ok(choices.includes("big"));
  assert.ok(!choices.includes("large"));
});
test("detective choices stay with assigned words when the list has enough options", () => {
  const words = ["Trust", "School", "Tree", "City", "Never"];
  assert.ok(
    wordChoices("Trust", words).every((w) =>
      words.some((source) => source.toLowerCase() === w),
    ),
  );
});
