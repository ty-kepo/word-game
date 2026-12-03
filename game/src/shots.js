// Screenshot scenes behind ?shot=start|play|late|end. Each scene plays the
// real ReactorGame forward with a small solver that picks genuine legal
// words, so every frame is a state a person can actually reach, and the
// same seed always gives the same frame.

import { candidatesFor } from "./rules.js";
import { wordsStartingWith } from "./words.js";

/** Deterministic RNG (mulberry32) so staged frames never change. */
export function seededRandom(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Play one legal word: prefer longer words ending in friendly letters. */
function playOneWord(game) {
  const options = candidatesFor(game.requiredLetter, game.rule, game.usedWords, game.minLength);
  if (options.length === 0) return false;
  const friendly = new Set(["e", "r", "s", "t", "n", "a", "l", "o"]);
  const scored = options
    .map((word) => ({ word, score: word.length * 2 + (friendly.has(word[word.length - 1]) ? 3 : 0) }))
    .sort((a, b) => b.score - a.score);
  const pick = scored[Math.floor(game.random() * Math.min(3, scored.length))].word;
  game.timeLeft = Math.max(3, game.timeBudget * (0.35 + game.random() * 0.4));
  const verdict = game.submit(pick);
  return verdict.accepted;
}

/** A word that fails exactly the flux-rule chip, to show live feedback. */
function almostWord(game) {
  const options = wordsStartingWith(game.requiredLetter).filter(
    (w) => w.length >= game.minLength && !game.usedWords.has(w) && !game.rule.test(w),
  );
  return options.length > 0 ? options[0] : "";
}

/** A fully legal word, typed but not yet submitted (all chips green). */
function readyWord(game) {
  const options = candidatesFor(game.requiredLetter, game.rule, game.usedWords, game.minLength);
  if (options.length === 0) return "";
  return options.sort((a, b) => b.length - a.length)[0];
}

/**
 * Stage the named scene on `game` and return what main should render:
 * the screen to show and the text to leave in the input box.
 */
export function stageShot(name, game) {
  if (name === "play" || name === "late" || name === "end") {
    game.start();
    const words = name === "play" ? 5 : name === "late" ? 12 : 10;
    for (let i = 0; i < words; i += 1) {
      if (!playOneWord(game)) break;
    }
    if (name === "play") {
      game.timeLeft = game.timeBudget * 0.62;
      return { screen: "play", typed: almostWord(game) };
    }
    if (name === "late") {
      game.timeLeft = game.timeBudget * 0.45;
      return { screen: "play", typed: readyWord(game) };
    }
    // end: let the clock kill the run, exactly as it would a slow player.
    let guard = 0;
    while (game.phase === "playing" && guard < 10) {
      game.tick(game.timeBudget + 1);
      guard += 1;
    }
    return { screen: "over", typed: "" };
  }
  return { screen: "title", typed: "" };
}
