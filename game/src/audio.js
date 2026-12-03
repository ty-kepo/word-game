// Tiny synthesized sound effects with WebAudio: no audio files, no network.
// The context is created on the first user gesture (the Start button), which
// is what browser autoplay rules require.

let context = null;
let muted = false;

function ensureContext() {
  if (context === null) {
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return null;
    context = new AudioCtor();
  }
  if (context.state === "suspended") context.resume();
  return context;
}

function tone(frequency, startOffset, duration, type = "sine", gain = 0.12) {
  const ctx = ensureContext();
  if (ctx === null || muted) return;
  const start = ctx.currentTime + startOffset;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(frequency, start);
  amp.gain.setValueAtTime(gain, start);
  amp.gain.exponentialRampToValueAtTime(0.001, start + duration);
  osc.connect(amp).connect(ctx.destination);
  osc.start(start);
  osc.stop(start + duration + 0.02);
}

/** A bright two-note chime; pitch climbs a little with the combo streak. */
export function playAccept(streak) {
  const lift = Math.min(streak, 10) * 30;
  tone(660 + lift, 0, 0.12, "triangle");
  tone(880 + lift, 0.07, 0.16, "triangle");
}

/** A short low buzz for a rejected word. */
export function playReject() {
  tone(160, 0, 0.18, "square", 0.06);
}

/** A soft tick for the last seconds of the timer. */
export function playTick() {
  tone(1200, 0, 0.05, "sine", 0.05);
}

/** A falling sweep when a coolant cell is lost. */
export function playTimeout() {
  tone(520, 0, 0.14, "sawtooth", 0.05);
  tone(300, 0.12, 0.22, "sawtooth", 0.05);
}

/** A small fanfare arpeggio for the game-over screen. */
export function playGameOver() {
  tone(523, 0, 0.16, "triangle");
  tone(659, 0.12, 0.16, "triangle");
  tone(784, 0.24, 0.3, "triangle");
}

export function setMuted(value) {
  muted = value;
}

export function isMuted() {
  return muted;
}
