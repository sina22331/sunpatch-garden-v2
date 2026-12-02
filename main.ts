// main.ts — Sunpatch Garden v2's hand-in program (Node 22, standard
// library only). It copies game/ and screenshots/ from beside this file to
// /output and writes /output/dossier.json with the vendored make.fun
// library, the summary the judge reads. Outside the grader's container,
// MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//
// The copy is deterministic on purpose: the same entry always hands in the
// same bytes, so the grader's two runs agree.

import {
  cpSync, existsSync, lstatSync, mkdirSync, openSync, closeSync,
  readSync, readdirSync, writeFileSync,
} from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  buildDossier, DossierError, DOSSIER_MAX_BYTES, DOSSIER_MAX_IMAGES,
  GAME_PATH_MAX_BYTES, INDEX_HTML_MAX_BYTES, type DossierCaps,
} from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Gate caps, the same numbers the gate itself enforces.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function isDir(path: string): boolean {
  try {
    return lstatSync(path).isDirectory();
  } catch {
    return false;
  }
}

function isFile(path: string): boolean {
  try {
    return lstatSync(path).isFile();
  } catch {
    return false;
  }
}

const PNG_HEAD = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

function imageKind(path: string): 'png' | 'jpeg' | null {
  const head = Buffer.alloc(8);
  const fd = openSync(path, 'r');
  try {
    readSync(fd, head, 0, 8, 0);
  } finally {
    closeSync(fd);
  }
  if (head.equals(PNG_HEAD)) return 'png';
  if (head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff) return 'jpeg';
  return null;
}

// Walk the output the way the gate does and name every problem, so a
// refusal tells the maker what to fix instead of just failing.
function findProblems(dir: string): string[] {
  const problems: string[] = [];
  const gameDir = join(dir, 'game');
  if (!isDir(gameDir)) return ['game/ is missing or not a directory'];
  let entries = 0;
  let bytes = 0;
  let indexBytes: number | undefined;
  const stack = [''];
  while (stack.length > 0) {
    const rel = stack.pop() as string;
    const full = rel === '' ? gameDir : join(gameDir, rel);
    let listing;
    try {
      listing = readdirSync(full, { withFileTypes: true });
    } catch {
      problems.push(`game/${rel === '' ? '' : `${rel}/`} cannot be read`);
      continue;
    }
    for (const entry of listing) {
      const path = rel === '' ? entry.name : `${rel}/${entry.name}`;
      if (Buffer.byteLength(path) > GAME_PATH_MAX_BYTES) {
        problems.push(`game/${path} is over ${GAME_PATH_MAX_BYTES} bytes long`);
      }
      entries += 1;
      const target = join(gameDir, path);
      const stat = lstatSync(target);
      if (stat.isDirectory()) stack.push(path);
      else if (stat.isFile()) {
        bytes += stat.size;
        if (path === 'index.html') indexBytes = stat.size;
      } else {
        problems.push(`game/${path} is a symbolic link or special file`);
      }
    }
  }
  if (entries > 993) problems.push(`game/ has ${entries} files and directories (max 993)`);
  if (bytes > 50331648) problems.push(`game/'s files come to ${bytes} bytes (max 48 MiB)`);
  if (indexBytes === undefined) problems.push('game/index.html is missing');
  else if (indexBytes > INDEX_HTML_MAX_BYTES) {
    problems.push(`game/index.html is ${indexBytes} bytes (max ${INDEX_HTML_MAX_BYTES})`);
  }

  const shotsDir = join(dir, 'screenshots');
  if (!isDir(shotsDir)) {
    problems.push('screenshots/ is missing or not a directory');
    return problems;
  }
  const shots = readdirSync(shotsDir, { withFileTypes: true })
    .filter((entry) => entry.isFile() && !entry.name.startsWith('.'))
    .map((entry) => entry.name)
    .sort();
  if (shots.length === 0) problems.push('screenshots/ holds no image');
  if (shots.length > DOSSIER_MAX_IMAGES) {
    problems.push(`screenshots/ has ${shots.length} files (max ${DOSSIER_MAX_IMAGES})`);
  }
  for (const name of shots) {
    if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) {
      problems.push(`screenshots/${name}: bad name (letters, digits, . _ -, 1-128 chars)`);
    }
    const path = join(shotsDir, name);
    if (lstatSync(path).size > DOSSIER_MAX_BYTES) {
      problems.push(`screenshots/${name} is over ${DOSSIER_MAX_BYTES} bytes`);
    }
    if (imageKind(path) === null) {
      problems.push(`screenshots/${name} is neither a PNG nor a JPEG`);
    }
  }
  return problems;
}

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error('main.ts: no dossier.json written, buildDossier refuses this entry:');
  for (const line of findProblems(out)) console.error(`  ${line}`);
  console.error(`(buildDossier stopped at the first it met: ${err.message})`);
  process.exitCode = 1;
}
