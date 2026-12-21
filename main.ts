// WICKWING hand-in (Node 22+, standard library only): the game is this
// directory's game/ folder — plain static files a desktop browser loads
// offline (game/index.html plus its ES modules, no library, no network).
// This program copies game/ and screenshots/ beside it to /output and
// writes /output/dossier.json, the summary the judge reads, with the
// vendored make.fun library.
//
// Outside the grader's container, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DOSSIER_MAX_BYTES, DOSSIER_MAX_IMAGES, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// The scorer's own caps: only text_max_bytes shapes the dossier bytes; the
// others refuse an entry the scorer would refuse (more than 4 screenshots
// or one over 256 KiB; more than 993 files in game/ or 48 MiB of game
// files; a path under game/ over 1000 bytes).
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
  console.log('WICKWING handed in: game/, screenshots/ and dossier.json written to', out);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(`main.ts: no dossier.json written: ${err.message}`);
  console.error(refusalHints(out, caps));
  process.exitCode = 1;
}

// When buildDossier refuses, name the likely cap offenders locally so the
// entry can be fixed before submit instead of after. Reads only directory
// listings and file sizes under the output's game/ and screenshots/.
import { lstatSync, readdirSync } from 'node:fs';

function refusalHints(dir: string, caps: DossierCaps): string {
  const hints: string[] = [];
  const n = (v: number): string => v.toLocaleString('en-US');

  const shotsDir = join(dir, 'screenshots');
  const maxShots = Math.min(caps.screenshots?.max ?? DOSSIER_MAX_IMAGES, DOSSIER_MAX_IMAGES);
  const maxShotBytes = Math.min(caps.screenshots?.max_bytes ?? DOSSIER_MAX_BYTES, DOSSIER_MAX_BYTES);
  if (existsSync(shotsDir)) {
    const shots = readdirSync(shotsDir, { withFileTypes: true })
      .filter((e) => e.isFile() && !e.name.startsWith('.'))
      .map((e) => e.name)
      .sort();
    if (shots.length === 0) hints.push('screenshots/ holds no image (the first by name is the cover)');
    if (shots.length > maxShots) hints.push(`screenshots/ has ${n(shots.length)} files (max ${n(maxShots)}): ${shots.join(', ')}`);
    for (const name of shots) {
      const bytes = lstatSync(join(shotsDir, name)).size;
      if (bytes > maxShotBytes) hints.push(`screenshots/${name} is ${n(bytes)} bytes (max ${n(maxShotBytes)})`);
    }
  } else {
    hints.push('screenshots/ is missing');
  }

  const gameDir = join(dir, 'game');
  if (!existsSync(join(gameDir, 'index.html'))) {
    hints.push('game/index.html is missing (the page a browser opens, at game/ root)');
  }
  let entries = 0;
  let totalBytes = 0;
  const stack = [''];
  while (stack.length > 0) {
    const rel = stack.pop()!;
    let listing;
    try {
      listing = readdirSync(join(gameDir, rel), { withFileTypes: true });
    } catch {
      continue;
    }
    for (const entry of listing) {
      const path = rel === '' ? entry.name : `${rel}/${entry.name}`;
      entries++;
      if (entry.isDirectory()) stack.push(path);
      else if (entry.isFile()) totalBytes += lstatSync(join(gameDir, path)).size;
      else hints.push(`game/${path} is a link or special file (game/ holds plain files only)`);
    }
  }
  if (caps.game_max_files !== undefined && entries > caps.game_max_files) {
    hints.push(`game/ has ${n(entries)} files and directories (max ${n(caps.game_max_files)})`);
  }
  if (caps.game_max_bytes !== undefined && totalBytes > caps.game_max_bytes) {
    hints.push(`game/ files come to ${n(totalBytes)} bytes (max ${n(caps.game_max_bytes)})`);
  }

  return hints.length > 0
    ? hints.map((hint) => `  dossier hint: ${hint}`).join('\n')
    : '  dossier hint: no cap offender found locally; see the refusal above';
}
