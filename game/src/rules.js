// The flux rules: the rotating constraint every chained word must obey on top
// of starting with the previous word's last letter. A new rule is drawn after
// every accepted word, and the reactor only ever draws a rule that at least
// two unused dictionary words can still satisfy, so a run is never unfair.

import { wordsStartingWith } from "./words.js";

const VOWELS = new Set(["a", "e", "i", "o", "u"]);

function vowelCount(word) {
  let count = 0;
  for (const ch of word) if (VOWELS.has(ch)) count += 1;
  return count;
}

function hasDoubleLetter(word) {
  for (let i = 1; i < word.length; i += 1) {
    if (word[i] === word[i - 1]) return true;
  }
  return false;
}

function allLettersDifferent(word) {
  return new Set(word).size === word.length;
}

function lettersInOrder(word) {
  for (let i = 1; i < word.length; i += 1) {
    if (word[i] < word[i - 1]) return false;
  }
  return true;
}

function containsPair(pair) {
  return (word) => word.includes(pair);
}

function containsLetter(letter) {
  return (word) => word.includes(letter);
}

function lacksLetter(letter) {
  return (word) => !word.includes(letter);
}

function atLeast(length) {
  return (word) => word.length >= length;
}

/** One flux rule: what the banner says, how hard it is, and how it is checked. */
function rule(id, label, tier, bonus, test) {
  return { id, label, tier, bonus, test };
}

export const FLUX_RULES = [
  // Tier 1 — gentle openers.
  rule("double", "Contains a double letter", 1, 20, hasDoubleLetter),
  rule("end-vowel", "Ends with a vowel", 1, 15, (w) => VOWELS.has(w[w.length - 1])),
  rule("end-consonant", "Ends with a consonant", 1, 10, (w) => !VOWELS.has(w[w.length - 1])),
  rule("len5", "5 letters or more", 1, 15, atLeast(5)),
  rule("two-vowels", "Contains at least two vowels", 1, 15, (w) => vowelCount(w) >= 2),
  rule("no-e", "No letter E", 1, 25, lacksLetter("e")),
  rule("pair-th", "Contains the pair TH", 1, 20, containsPair("th")),
  rule("pair-ng", "Contains the pair NG", 1, 20, containsPair("ng")),
  rule("has-r", "Contains the letter R", 1, 15, containsLetter("r")),
  rule("has-s", "Contains the letter S", 1, 15, containsLetter("s")),
  // Tier 2 — the reactor warms up.
  rule("len6", "6 letters or more", 2, 30, atLeast(6)),
  rule("no-a", "No letter A", 2, 30, lacksLetter("a")),
  rule("all-different", "Every letter different", 2, 30, allLettersDifferent),
  rule("one-vowel", "Exactly one vowel", 2, 35, (w) => vowelCount(w) === 1),
  rule("pair-ch", "Contains the pair CH", 2, 30, containsPair("ch")),
  rule("pair-sh", "Contains the pair SH", 2, 30, containsPair("sh")),
  rule("pair-ck", "Contains the pair CK", 2, 35, containsPair("ck")),
  rule("pair-ou", "Contains the pair OU", 2, 30, containsPair("ou")),
  rule("pair-ea", "Contains the pair EA", 2, 30, containsPair("ea")),
  rule("pair-ai", "Contains the pair AI", 2, 30, containsPair("ai")),
  rule("has-m", "Contains the letter M", 2, 25, containsLetter("m")),
  rule("has-p", "Contains the letter P", 2, 25, containsLetter("p")),
  rule("end-s", "Ends with the letter S", 2, 25, (w) => w.endsWith("s")),
  rule("three-vowels", "Contains at least three vowels", 2, 30, (w) => vowelCount(w) >= 3),
  // Tier 3 — full flux.
  rule("len7", "7 letters or more", 3, 45, atLeast(7)),
  rule("len8", "8 letters or more", 3, 60, atLeast(8)),
  rule("no-ea", "No letter E and no letter A", 3, 50, (w) => !w.includes("e") && !w.includes("a")),
  rule("double-vowel-end", "Double letter, ends with a vowel", 3, 50, (w) => hasDoubleLetter(w) && VOWELS.has(w[w.length - 1])),
  rule("alphabetical", "Letters in alphabetical order", 3, 60, lettersInOrder),
  rule("has-x", "Contains the letter X", 3, 55, containsLetter("x")),
  rule("has-z", "Contains the letter Z", 3, 55, containsLetter("z")),
  rule("has-j", "Contains the letter J", 3, 45, containsLetter("j")),
  rule("has-v", "Contains the letter V", 3, 45, containsLetter("v")),
  rule("has-k", "Contains the letter K", 3, 45, containsLetter("k")),
  rule("has-y", "Contains the letter Y", 3, 40, containsLetter("y")),
  rule("start-vowel", "Starts with a vowel", 3, 40, (w) => VOWELS.has(w[0])),
];

/** Rules unlocked at a given chain length: tier 2 at 5 words, tier 3 at 11. */
export function unlockedRules(chainLength) {
  const maxTier = chainLength >= 11 ? 3 : chainLength >= 5 ? 2 : 1;
  return FLUX_RULES.filter((r) => r.tier <= maxTier);
}

/** Words that could legally follow: right first letter, rule obeyed, fresh. */
export function candidatesFor(letter, fluxRule, usedWords, minLength) {
  return wordsStartingWith(letter).filter(
    (w) => w.length >= minLength && !usedWords.has(w) && fluxRule.test(w),
  );
}

/**
 * Draw the next flux rule for a chain step that must start with `letter`.
 * Only rules with at least two legal answers are eligible, the previous rule
 * is not repeated back to back, and higher tiers are favoured as the chain
 * grows. `random` is injectable so screenshot staging stays deterministic.
 */
export function pickRule(letter, usedWords, minLength, chainLength, previousRuleId, random) {
  const pool = unlockedRules(chainLength).filter(
    (r) => r.id !== previousRuleId && candidatesFor(letter, r, usedWords, minLength).length >= 2,
  );
  const fallback = FLUX_RULES.filter(
    (r) => candidatesFor(letter, r, usedWords, minLength).length >= 1,
  );
  const choices = pool.length > 0 ? pool : fallback;
  if (choices.length === 0) return null;
  const weighted = [];
  for (const r of choices) {
    const weight = r.tier === 3 ? 3 : r.tier === 2 ? 2 : 1;
    for (let i = 0; i < weight; i += 1) weighted.push(r);
  }
  return weighted[Math.floor(random() * weighted.length)];
}
