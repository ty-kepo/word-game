// Rendering: turns ReactorGame state into the three screens. Every dynamic
// element the player reads — score, flux banner, chain tiles, feedback
// chips, timer — is painted here, and only here.

const el = {};
for (const id of [
  "screen-title", "screen-play", "screen-over", "dict-size",
  "hud-score", "hud-combo", "heat-fill", "hud-lives", "btn-mute",
  "rule-banner", "rule-label", "rule-bonus", "timer-fill", "timer-text",
  "chain", "required-letter", "min-length", "word-input",
  "chip-starts", "chip-length", "chip-rule", "chip-dictionary", "chip-fresh",
  "message", "points-pop",
  "over-score", "over-chain", "over-streak", "over-best", "over-hints", "over-chain-words",
]) {
  el[id] = document.getElementById(id);
}

export function showScreen(name) {
  el["screen-title"].classList.toggle("hidden", name !== "title");
  el["screen-play"].classList.toggle("hidden", name !== "play");
  el["screen-over"].classList.toggle("hidden", name !== "over");
}

export function setDictionarySize(size) {
  el["dict-size"].textContent = size.toLocaleString("en-US");
}

export function renderHud(game) {
  el["hud-score"].textContent = game.score.toLocaleString("en-US");
  el["hud-combo"].textContent = `×${game.multiplier.toFixed(1)}`;
  el["heat-fill"].style.width = `${Math.round(game.heat * 100)}%`;
  let cells = "";
  for (let i = 0; i < 3; i += 1) {
    cells += i < game.lives ? "◆" : '<span class="lost">◆</span>';
  }
  el["hud-lives"].innerHTML = cells;
}

export function renderRule(game, fresh) {
  el["rule-label"].textContent = game.rule ? game.rule.label : "—";
  el["rule-bonus"].textContent = game.rule ? `worth +${game.rule.bonus} bonus points` : "";
  if (fresh) {
    el["rule-banner"].classList.remove("fresh");
    void el["rule-banner"].offsetWidth;
    el["rule-banner"].classList.add("fresh");
  }
}

export function renderTimer(game) {
  const fraction = game.timeBudget > 0 ? Math.max(0, game.timeLeft / game.timeBudget) : 0;
  el["timer-fill"].style.width = `${Math.round(fraction * 100)}%`;
  el["timer-fill"].classList.toggle("low", game.timeLeft <= 5);
  el["timer-text"].textContent = `${Math.ceil(Math.max(0, game.timeLeft))}s`;
}

export function renderChain(game) {
  const shown = game.chain.slice(-8);
  let html = "";
  shown.forEach((entry, index) => {
    if (index > 0) html += '<span class="arrow">→</span>';
    const classes = ["tile"];
    if (entry.seed) classes.push("seed");
    if (index === shown.length - 1) classes.push("latest");
    const pts = entry.seed ? "SEED" : `+${entry.points}`;
    html += `<span class="${classes.join(" ")}">${entry.word.toUpperCase()}<span class="tile-pts">${pts}</span></span>`;
  });
  el["chain"].innerHTML = html;
}

export function renderPrompt(game) {
  el["required-letter"].textContent = game.requiredLetter.toUpperCase();
  el["min-length"].textContent = `(at least ${game.minLength} letters)`;
}

/** Light the five feedback chips from a checkWord verdict. */
export function renderChips(checks, hasInput) {
  const map = [
    ["chip-starts", checks.starts],
    ["chip-length", checks.length],
    ["chip-rule", checks.rule],
    ["chip-dictionary", checks.dictionary],
    ["chip-fresh", checks.fresh],
  ];
  for (const [id, pass] of map) {
    el[id].classList.toggle("pass", hasInput && pass);
    el[id].classList.toggle("fail", hasInput && !pass);
  }
}

export function renderMessage(text) {
  el["message"].textContent = text ?? "";
}

export function popPoints(points) {
  const pop = el["points-pop"];
  pop.textContent = `+${points.points}`;
  pop.classList.remove("show");
  void pop.offsetWidth;
  pop.classList.add("show");
}

export function shakeInput() {
  const input = el["word-input"];
  input.classList.remove("shake");
  void input.offsetWidth;
  input.classList.add("shake");
}

export function getInputValue() {
  return el["word-input"].value;
}

export function setInputValue(value) {
  el["word-input"].value = value;
}

export function focusInput() {
  el["word-input"].focus();
}

export function setMuteLabel(muted) {
  el["btn-mute"].textContent = muted ? "SOUND OFF" : "SOUND ON";
}

export function renderOver(game) {
  const s = game.summary();
  el["over-score"].textContent = s.score.toLocaleString("en-US");
  el["over-chain"].textContent = String(s.chainLength);
  el["over-streak"].textContent = String(s.bestStreak);
  el["over-best"].textContent = s.bestWord ? `${s.bestWord.word.toUpperCase()} (+${s.bestWord.points})` : "—";
  el["over-hints"].textContent = String(s.hintsUsed);
  let html = "";
  s.chain.forEach((word, index) => {
    if (index > 0) html += '<span class="arrow">→</span>';
    html += `<span class="tile${index === 0 ? " seed" : ""}">${word.toUpperCase()}</span>`;
  });
  el["over-chain-words"].innerHTML = html;
}
