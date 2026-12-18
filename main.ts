// main.ts — hands Tidebound Duels in: copies game/ and screenshots/
// from this repository to the output directory and writes
// dossier.json with the kit's buildDossier, byte for byte.

import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const repoDir = dirname(fileURLToPath(import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';

mkdirSync(outDir, { recursive: true });
// Clear the contents, never the directory itself: in the grader
// /output is a mount point and removing it would fail.
for (const entry of readdirSync(outDir)) {
  rmSync(join(outDir, entry), { recursive: true, force: true });
}

for (const part of ['game', 'screenshots']) {
  const from = join(repoDir, part);
  if (!existsSync(from)) throw new Error(`missing ${part}/ in repository`);
  cpSync(from, join(outDir, part), { recursive: true });
}

const dossier = buildDossier(outDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 48 * 1024 * 1024,
  game_path_max_bytes: 1000,
});
writeFileSync(join(outDir, 'dossier.json'), dossier);
console.log(`tidebound-duels: wrote game/, screenshots/ and dossier.json (${dossier.length} bytes) to ${outDir}`);
