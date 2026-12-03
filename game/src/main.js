// Boot and game loop: wires the reactor, the renderer and the input
// together, and runs the clock. With ?shot=start|play|late|end in the URL
// it stages a deterministic screenshot scene instead of starting live play.

import { ReactorGame } from "./game.js";
import { dictionarySize } from "./words.js";
import { seededRandom, stageShot } from "./shots.js";
import {
  focusInput, getInputValue, popPoints, renderChain, renderChips, renderHud,
  renderMessage, renderOver, renderPrompt, renderRule, renderTimer,
  setDictionarySize, setInputValue, setMuteLabel, shakeInput, showScreen,
} from "./ui.js";
import { bindInput } from "./input.js";
import {
  isMuted, playAccept, playGameOver, playReject, playTick, playTimeout, setMuted,
} from "./audio.js";

const params = new URLSearchParams(window.location.search);
const shotName = params.get("shot");
const seed = Number.parseInt(params.get("seed") ?? "7", 10) || 7;

const game = new ReactorGame(shotName ? seededRandom(seed) : Math.random);
let lastTickSecond = -1;

function renderPlay(freshRule = false) {
  renderHud(game);
  renderRule(game, freshRule);
  renderTimer(game);
  renderChain(game);
  renderPrompt(game);
  renderMessage(game.message);
  renderChips(game.checkWord(getInputValue()).checks, getInputValue().length > 0);
}

function startRun() {
  game.start();
  setInputValue("");
  showScreen("play");
  renderPlay(true);
  focusInput();
}

function onType(value) {
  if (game.phase !== "playing") return;
  renderChips(game.checkWord(value).checks, value.length > 0);
}

function onSubmit() {
  if (game.phase !== "playing") return;
  const verdict = game.submit(getInputValue());
  if (verdict.accepted) {
    playAccept(game.streak);
    popPoints(verdict.points);
    setInputValue("");
    renderPlay(true);
  } else {
    playReject();
    shakeInput();
    renderHud(game);
    renderTimer(game);
    renderMessage(game.message);
    renderChips(verdict.checks, true);
  }
  focusInput();
}

function onHint() {
  if (game.phase !== "playing") return;
  const word = game.hint();
  if (word !== null) {
    setInputValue(word);
    renderHud(game);
    renderMessage(game.message);
    renderChips(game.checkWord(word).checks, true);
  }
  focusInput();
}

function onMute() {
  setMuted(!isMuted());
  setMuteLabel(isMuted());
}

let lastFrame = performance.now();
function frame(now) {
  const dt = Math.min(0.1, (now - lastFrame) / 1000);
  lastFrame = now;
  if (game.phase === "playing" && !shotName) {
    const event = game.tick(dt);
    renderTimer(game);
    const wholeSecond = Math.ceil(game.timeLeft);
    if (game.timeLeft <= 5 && wholeSecond !== lastTickSecond && game.timeLeft > 0) {
      playTick();
      lastTickSecond = wholeSecond;
    }
    if (event === "timeout") {
      playTimeout();
      renderPlay(true);
    } else if (event === "over") {
      playGameOver();
      renderOver(game);
      showScreen("over");
    }
  }
  requestAnimationFrame(frame);
}

setDictionarySize(dictionarySize());
bindInput({ onType, onSubmit, onHint, onStart: startRun, onMute });

if (shotName) {
  const staged = stageShot(shotName, game);
  if (staged.screen === "play") {
    showScreen("play");
    setInputValue(staged.typed);
    renderPlay(true);
  } else if (staged.screen === "over") {
    renderOver(game);
    showScreen("over");
  } else {
    showScreen("title");
  }
} else {
  showScreen("title");
}

requestAnimationFrame(frame);
