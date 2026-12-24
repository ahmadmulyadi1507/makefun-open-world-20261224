// main.ts — hand-in program for Kasemen Vale (best-open-world-game-20261224-0000).
// Copies game/ and screenshots/ from this repository into the output
// directory and writes dossier.json with the kit's buildDossier.
// Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output.

import { cpSync, existsSync, mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier } from "./vendor/makefun-game.ts";

const repoRoot = dirname(fileURLToPath(import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";

function copyTree(name: string): void {
  const from = join(repoRoot, name);
  if (!existsSync(from)) {
    throw new Error(`missing ${name}/ in repository`);
  }
  cpSync(from, join(outputDir, name), { recursive: true });
}

function main(): void {
  mkdirSync(outputDir, { recursive: true });
  copyTree("game");
  copyTree("screenshots");
  const dossier = buildDossier(outputDir, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 50331648,
  });
  writeFileSync(join(outputDir, "dossier.json"), dossier);
  console.log(`Kasemen Vale handed in: game/ + screenshots/ + dossier.json -> ${outputDir}`);
}

main();
