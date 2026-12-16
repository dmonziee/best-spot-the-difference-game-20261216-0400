// Twin Lanterns — Spot the Difference: the hand-in program for this make.fun entry.
//
// The game itself is the static site under game/ (index.html plus plain scripts and a
// stylesheet, no build step, no network). This program's only job is to hand it in:
// copy game/ and screenshots/ from beside this file into the output directory
// (/output in the grader, $MAKEFUN_OUTPUT_DIR anywhere else) and write the
// dossier.json the judge reads, using the vendored make.fun library.
//
// When the library refuses the entry it stops at the first problem it meets, which
// makes fixing one thing at a time slow. So on a refusal this program also walks the
// copied folders itself and prints every problem it can find, each with the measured
// value beside the cap it breaks, before exiting nonzero. The grader keeps a run's
// output to itself, so that report is for local runs: fix everything it lists, run
// again, and only submit once a local run writes dossier.json cleanly.
//
// Run it locally with:  MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, lstatSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, INDEX_HTML_MAX_BYTES } from './vendor/makefun-game.ts';
import type { DossierCaps } from './vendor/makefun-game.ts';

const entryRoot = dirname(fileURLToPath(import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Mirror the two folders the entry is made of. screenshots/ may be absent while the
// game is still being made; the dossier step below is what refuses an entry with
// no screenshots, so an empty folder is created either way.
mkdirSync(outputDir, { recursive: true });
cpSync(join(entryRoot, 'game'), join(outputDir, 'game'), { recursive: true });
mkdirSync(join(outputDir, 'screenshots'), { recursive: true });
if (existsSync(join(entryRoot, 'screenshots'))) {
  cpSync(join(entryRoot, 'screenshots'), join(outputDir, 'screenshots'), { recursive: true });
}

// The caps the scorer enforces: 160 KiB of source text in the dossier, at most four
// screenshots of 256 KiB each, and game/ held to 993 entries, 48 MiB in total and
// 1,000 bytes per path, so the whole output stays inside the platform's own limits.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  const dossier = buildDossier(outputDir, caps);
  writeFileSync(join(outputDir, 'dossier.json'), dossier);
  console.log(`dossier.json written to ${join(outputDir, 'dossier.json')} (${dossier.length} bytes)`);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  const problems = refusalReport(outputDir);
  console.error(
    `main.ts: entry refused, no dossier.json written ` +
      `(${problems.length} problem${problems.length === 1 ? '' : 's'} found):`,
  );
  for (const problem of problems) console.error(`  ${problem}`);
  console.error(`  buildDossier stopped at: ${err.message}`);
  process.exitCode = 1;
}

/** A count with thousands separators, so big byte totals stay readable. */
function commas(n: number): string {
  return n.toLocaleString('en-US');
}

/**
 * Every reason the copied entry breaks the caps or the shape rules, measured against
 * the limits above. This mirrors what buildDossier checks about the folder tree and
 * the screenshots; it cannot see everything the library checks (the dossier's own
 * text budget, for one), which is why the library's message is printed too.
 */
function refusalReport(out: string): string[] {
  const found: string[] = [];
  checkGameTree(join(out, 'game'), found);
  checkScreenshots(join(out, 'screenshots'), found);
  if (found.length === 0) {
    found.push('no folder-level problem found; the refusal is in the dossier text itself (see below)');
  }
  return found;
}

/** Walk game/ once, tallying entries and bytes and noting anything out of shape. */
function checkGameTree(gameDir: string, found: string[]): void {
  if (!existsSync(gameDir) || !lstatSync(gameDir).isDirectory()) {
    found.push('game/ is missing or not a directory (the playable static site lives there)');
    return;
  }

  let entries = 0;
  let totalBytes = 0;
  const longPaths: string[] = [];
  const oddFiles: string[] = [];
  // Per top-level folder, how much of the entry count and byte total it accounts
  // for, so an over-cap report can name where the bulk sits.
  const bulk = new Map<string, { entries: number; bytes: number }>();
  let indexBytes: number | null = null;
  let indexIsDirectory = false;

  const walk = (rel: string): void => {
    let listing;
    try {
      listing = readdirSync(rel === '' ? gameDir : join(gameDir, rel), { withFileTypes: true });
    } catch {
      found.push(`game/${rel} cannot be read`);
      return;
    }
    for (const entry of listing) {
      const path = rel === '' ? entry.name : `${rel}/${entry.name}`;
      entries += 1;
      const top = path.split('/')[0]!;
      const tally = bulk.get(top) ?? { entries: 0, bytes: 0 };
      tally.entries += 1;
      bulk.set(top, tally);

      const pathBytes = Buffer.byteLength(path);
      if (pathBytes > caps.game_path_max_bytes!) {
        longPaths.push(
          `game/${path} has a ${commas(pathBytes)}-byte path (cap ${commas(caps.game_path_max_bytes!)})`,
        );
      }

      const stat = lstatSync(join(gameDir, path));
      if (stat.isDirectory()) {
        if (path === 'index.html') indexIsDirectory = true;
        walk(path);
      } else if (stat.isFile()) {
        totalBytes += stat.size;
        tally.bytes += stat.size;
        if (path === 'index.html') indexBytes = stat.size;
      } else {
        // Symlinks, sockets, devices: the dossier holds plain files and folders only.
        oddFiles.push(`game/${path} is a symbolic link or special file, not a plain file`);
      }
    }
  };
  walk('');

  const heaviest = (key: 'entries' | 'bytes'): string =>
    [...bulk.entries()]
      .sort((a, b) => b[1][key] - a[1][key])
      .slice(0, 3)
      .map(([top, tally]) => `game/${top} (${commas(tally[key])})`)
      .join(', ');

  if (entries > caps.game_max_files!) {
    found.push(
      `game/ holds ${commas(entries)} files and folders (cap ${commas(caps.game_max_files!)}); ` +
        `the most sit under ${heaviest('entries')}`,
    );
  }
  if (totalBytes > caps.game_max_bytes!) {
    found.push(
      `game/ files total ${commas(totalBytes)} bytes (cap ${commas(caps.game_max_bytes!)}); ` +
        `the heaviest parts are ${heaviest('bytes')}`,
    );
  }
  found.push(...longPaths.slice(0, 5));
  if (longPaths.length > 5) found.push(`... and ${longPaths.length - 5} more over-long paths under game/`);
  found.push(...oddFiles.slice(0, 5));
  if (oddFiles.length > 5) found.push(`... and ${oddFiles.length - 5} more links or special files under game/`);

  if (indexIsDirectory) {
    found.push('game/index.html is a directory, not the page a browser opens');
  } else if (indexBytes === null) {
    found.push('game/index.html is missing (the page a browser opens, at the root of game/)');
  } else if (indexBytes > INDEX_HTML_MAX_BYTES) {
    found.push(
      `game/index.html is ${commas(indexBytes)} bytes (cap ${commas(INDEX_HTML_MAX_BYTES)})`,
    );
  }
}

/** Check screenshots/ the way the dossier reads it: plain files, cover first by name. */
function checkScreenshots(shotsDir: string, found: string[]): void {
  if (!existsSync(shotsDir) || !lstatSync(shotsDir).isDirectory()) {
    found.push('screenshots/ is missing or not a directory (it holds the game renders, cover first)');
    return;
  }

  const names = readdirSync(shotsDir, { withFileTypes: true })
    .filter((entry) => entry.isFile() && !entry.name.startsWith('.'))
    .map((entry) => entry.name)
    .sort();

  if (names.length === 0) {
    found.push('screenshots/ holds no image (the first by name is the cover)');
  }
  if (names.length > caps.screenshots!.max!) {
    found.push(
      `screenshots/ holds ${names.length} files (cap ${caps.screenshots!.max}): ${names.join(', ')}`,
    );
  }

  const pngMagic = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  for (const name of names) {
    if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) {
      found.push(
        `screenshots/${name} has an unusable name (letters, digits and . _ - only, ` +
          '1 to 128 characters, never starting with . or -)',
      );
    }
    const file = join(shotsDir, name);
    const size = lstatSync(file).size;
    if (size > caps.screenshots!.max_bytes!) {
      found.push(
        `screenshots/${name} is ${commas(size)} bytes (cap ${commas(caps.screenshots!.max_bytes!)})`,
      );
    }
    const head = readFileSync(file).subarray(0, 8);
    const isPng = head.equals(pngMagic);
    const isJpeg = head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff;
    if (!isPng && !isJpeg) {
      found.push(`screenshots/${name} is neither a PNG nor a JPEG (keep only renders in screenshots/)`);
    }
  }
}
