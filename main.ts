// Word Reactor hand-in (Node 22, standard library only).
//
// The game itself is the static site under game/ — open game/index.html in a
// desktop browser and it plays offline, keyboard and mouse. This program is
// the courier: it copies game/ and screenshots/ into the output directory
// (/output in the grader, MAKEFUN_OUTPUT_DIR anywhere else) and writes the
// dossier.json the judge reads, using the vendored make.fun library.
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier, DossierError, type DossierCaps } from "./vendor/makefun-game.ts";

const here = fileURLToPath(new URL(".", import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

// The same caps the gate scorer enforces, so a local run refuses exactly
// what the grader would refuse.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

mkdirSync(outDir, { recursive: true });
cpSync(join(here, "game"), join(outDir, "game"), { recursive: true });
mkdirSync(join(outDir, "screenshots"), { recursive: true });
if (existsSync(join(here, "screenshots"))) {
  cpSync(join(here, "screenshots"), join(outDir, "screenshots"), { recursive: true });
}

try {
  const dossier = buildDossier(outDir, caps);
  writeFileSync(join(outDir, "dossier.json"), dossier);
  console.log(`Word Reactor handed in: dossier.json written to ${outDir} (${dossier.length} bytes).`);
} catch (err) {
  if (err instanceof DossierError) {
    console.error(`Hand-in refused: ${err.message}`);
    console.error("Fix the named file, then run again — nothing was submitted.");
    process.exitCode = 1;
  } else {
    throw err;
  }
}
