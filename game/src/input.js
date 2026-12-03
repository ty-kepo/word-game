// Input wiring: keyboard typing and button clicks, translated into game
// callbacks. Letters only ever reach the game; everything else is filtered
// here so the feedback chips always judge a clean candidate word.

export function bindInput(handlers) {
  const input = document.getElementById("word-input");

  input.addEventListener("input", () => {
    const cleaned = input.value.toLowerCase().replace(/[^a-z]/g, "");
    if (cleaned !== input.value) input.value = cleaned;
    handlers.onType(cleaned);
  });

  input.addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
      event.preventDefault();
      handlers.onSubmit();
    }
  });

  document.getElementById("btn-submit").addEventListener("click", () => handlers.onSubmit());
  document.getElementById("btn-hint").addEventListener("click", () => handlers.onHint());
  document.getElementById("btn-start").addEventListener("click", () => handlers.onStart());
  document.getElementById("btn-again").addEventListener("click", () => handlers.onStart());
  document.getElementById("btn-mute").addEventListener("click", () => handlers.onMute());
}
