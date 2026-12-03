// The reactor itself: chain state, scoring, timer, lives and verdicts.
// This module knows nothing about the DOM, so the screenshot staging can
// play real games through exactly the same rules a person plays.

import { SEED_WORDS, isWord } from "./words.js";
import { candidatesFor, pickRule } from "./rules.js";

export const START_LIVES = 3;
export const HINT_COST = 30;
export const REJECT_TIME_PENALTY = 2;

function lastLetter(word) {
  return word[word.length - 1];
}

/** Minimum word length grows as the chain lengthens. */
export function minLengthFor(chainLength) {
  if (chainLength >= 16) return 5;
  if (chainLength >= 8) return 4;
  return 3;
}

/** Seconds allowed for one word: generous early, tight late, never cruel. */
export function timeBudgetFor(chainLength) {
  return Math.max(10, 25 - chainLength * 0.6);
}

/** Combo multiplier from the current streak of accepted words. */
export function multiplierFor(streak) {
  return 1 + Math.min(streak, 10) * 0.1;
}

export class ReactorGame {
  constructor(random = Math.random) {
    this.random = random;
    this.phase = "title";
    this.chain = [];
    this.usedWords = new Set();
    this.rule = null;
    this.requiredLetter = "";
    this.score = 0;
    this.streak = 0;
    this.bestStreak = 0;
    this.lives = START_LIVES;
    this.timeLeft = 0;
    this.timeBudget = 0;
    this.hintsUsed = 0;
    this.bestWord = null;
    this.lastPoints = null;
    this.message = "";
  }

  get minLength() {
    return minLengthFor(this.chain.length);
  }

  get multiplier() {
    return multiplierFor(this.streak);
  }

  /** Heat 0..1 for the reactor gauge: mostly streak, partly chain length. */
  get heat() {
    return Math.min(1, this.streak / 10 + this.chain.length / 60);
  }

  /** Start a fresh run from a seed word. */
  start() {
    this.phase = "playing";
    this.chain = [];
    this.usedWords = new Set();
    this.score = 0;
    this.streak = 0;
    this.bestStreak = 0;
    this.lives = START_LIVES;
    this.hintsUsed = 0;
    this.bestWord = null;
    this.lastPoints = null;
    this.message = "";
    this.#seed();
    this.#drawRule();
    this.#resetTimer();
  }

  #seed() {
    const word = SEED_WORDS[Math.floor(this.random() * SEED_WORDS.length)];
    this.chain.push({ word, seed: true, points: 0 });
    this.usedWords.add(word);
    this.requiredLetter = lastLetter(word);
  }

  #drawRule() {
    const previousId = this.rule ? this.rule.id : null;
    const next = pickRule(
      this.requiredLetter,
      this.usedWords,
      this.minLength,
      this.chain.length,
      previousId,
      this.random,
    );
    if (next === null) {
      // No legal continuation exists: the reactor vents, a fresh seed drops
      // in, and the player keeps the run (with a small consolation bonus).
      this.score += 50;
      this.message = "Flux vented! A fresh seed word drops in (+50).";
      this.#seed();
      this.rule = pickRule(
        this.requiredLetter,
        this.usedWords,
        this.minLength,
        this.chain.length,
        null,
        this.random,
      );
    } else {
      this.rule = next;
    }
  }

  #resetTimer() {
    this.timeBudget = timeBudgetFor(this.chain.length);
    this.timeLeft = this.timeBudget;
  }

  /**
   * Check a candidate word against every requirement, without changing state.
   * The UI calls this on every keystroke to light the feedback chips.
   */
  checkWord(raw) {
    const word = String(raw ?? "").trim().toLowerCase();
    const checks = {
      starts: word.length > 0 && word[0] === this.requiredLetter,
      length: word.length >= this.minLength,
      rule: word.length > 0 && this.rule !== null && this.rule.test(word),
      dictionary: word.length > 0 && isWord(word),
      fresh: word.length > 0 && !this.usedWords.has(word),
    };
    const ok = checks.starts && checks.length && checks.rule && checks.dictionary && checks.fresh;
    return { word, checks, ok };
  }

  /**
   * Submit a word. Returns a verdict the UI renders: accepted with a points
   * breakdown, or rejected with the failing checks named.
   */
  submit(raw) {
    if (this.phase !== "playing") return { accepted: false, reason: "not-playing" };
    const { word, checks, ok } = this.checkWord(raw);
    if (!ok) {
      this.streak = 0;
      this.timeLeft = Math.max(1, this.timeLeft - REJECT_TIME_PENALTY);
      this.message = "Not quite — the red chips show what to fix. Combo lost, −2s.";
      return { accepted: false, word, checks };
    }
    const base = word.length * 10;
    const speed = Math.round(this.timeLeft) * 2;
    const subtotal = base + this.rule.bonus + speed;
    const points = Math.round(subtotal * this.multiplier);
    this.score += points;
    this.streak += 1;
    this.bestStreak = Math.max(this.bestStreak, this.streak);
    if (this.bestWord === null || points > this.bestWord.points) {
      this.bestWord = { word, points };
    }
    this.chain.push({ word, seed: false, points, ruleLabel: this.rule.label });
    this.usedWords.add(word);
    this.requiredLetter = lastLetter(word);
    this.lastPoints = { word, base, bonus: this.rule.bonus, speed, points, multiplier: this.multiplier };
    this.message = "";
    this.#drawRule();
    this.#resetTimer();
    return { accepted: true, word, checks, points: this.lastPoints };
  }

  /** Reveal one legal word. Costs points and the combo; never a life. */
  hint() {
    if (this.phase !== "playing" || this.rule === null) return null;
    const options = candidatesFor(this.requiredLetter, this.rule, this.usedWords, this.minLength);
    if (options.length === 0) return null;
    options.sort((a, b) => a.length - b.length);
    const word = options[Math.floor(this.random() * Math.min(options.length, 6))];
    this.score = Math.max(0, this.score - HINT_COST);
    this.streak = 0;
    this.hintsUsed += 1;
    this.message = `Hint: try "${word.toUpperCase()}" (−${HINT_COST} pts, combo lost).`;
    return word;
  }

  /**
   * Advance the clock. Returns "timeout" on the tick the timer empties
   * (a coolant cell is lost), "over" when the last cell goes, else null.
   */
  tick(dtSeconds) {
    if (this.phase !== "playing") return null;
    this.timeLeft -= dtSeconds;
    if (this.timeLeft > 0) return null;
    this.lives -= 1;
    this.streak = 0;
    if (this.lives <= 0) {
      this.phase = "over";
      this.timeLeft = 0;
      return "over";
    }
    this.message = "Time! A coolant cell is gone — same letter, new flux rule.";
    this.#drawRule();
    this.#resetTimer();
    return "timeout";
  }

  /** End-of-run summary for the game-over screen. */
  summary() {
    return {
      score: this.score,
      chainLength: this.chain.filter((entry) => !entry.seed).length,
      bestStreak: this.bestStreak,
      bestWord: this.bestWord,
      hintsUsed: this.hintsUsed,
      chain: this.chain.map((entry) => entry.word),
    };
  }
}
