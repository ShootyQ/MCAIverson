import { reviewRound } from "./spellingLists";
import { vocabulary } from "./wordVocabulary";
export type WordGame = "detective" | "garden";
export interface WordAttempt {
  word: string;
  game: WordGame;
  listId: string;
  group: "blue" | "red";
  spellingCorrect: boolean;
  meaningCorrect: boolean;
  assisted: boolean;
}
const synonyms = [
  ["big", "large"],
  ["little", "small"],
  ["home", "house"],
];
export function wordChoices(
  word: string,
  words: string[],
  random = Math.random,
) {
  const key = word.toLowerCase();
  const excluded = new Set(
    synonyms.find((group) => group.includes(key)) ?? [key],
  );
  excluded.add(key);
  const eligible = (w: string) => !excluded.has(w) && Boolean(vocabulary[w]);
  const assigned = [...new Set(words.map((w) => w.toLowerCase()))].filter(
    eligible,
  );
  const pool =
    assigned.length >= 3
      ? assigned
      : [
          ...new Set([
            ...assigned,
            ...Object.keys(vocabulary).filter(eligible),
          ]),
        ];
  return reviewRound([key, ...reviewRound(pool, 3, random)], 4, random);
}
export function scrambledLetters(word: string, random = Math.random) {
  const letters = reviewRound(
    word.toLowerCase().split(""),
    word.length,
    random,
  );
  if (letters.join("") === word.toLowerCase() && new Set(letters).size > 1) {
    const other = letters.findIndex((letter) => letter !== letters[0]);
    [letters[0], letters[other]] = [letters[other], letters[0]];
  }
  return letters;
}
