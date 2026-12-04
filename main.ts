// Entrypoint for token-radar-01 (Node 22, standard library only).
// Reads /input/snapshot.json, scores pre-token protocols via Empirical Bayes comps,
// writes /output/board.json, /output/data.js, copies dashboard/ and screenshots/,
// and emits canonical /output/dossier.json via vendor/makefun-board.ts.

import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildRadarOutput, byCodeUnit, parseSnapshot, validateBoard } from './lib/radar.ts';
import { buildDossier } from './vendor/makefun-board.ts';

const ROOT_DIR = fileURLToPath(new URL('.', import.meta.url));
const TEXT_MAX_BYTES = 65_536;
const SCREENSHOT_CAPS = { max: 4, max_bytes: 524_288 };
const DASHBOARD_CAPS = { max_files: 400, max_bytes: 4_194_304 };

function readArg(name: string, fallback: string): string {
  const flag = `--${name}`;
  const idx = process.argv.indexOf(flag);
  if (idx >= 0 && idx + 1 < process.argv.length) return process.argv[idx + 1]!;
  const eq = process.argv.find((a) => a.startsWith(`${flag}=`));
  return eq !== undefined ? eq.slice(flag.length + 1) : fallback;
}

function hasFlag(name: string): boolean {
  return process.argv.includes(`--${name}`);
}

function copyDirDeterministic(srcDir: string, dstDir: string): string[] {
  if (!existsSync(srcDir)) return [];
  mkdirSync(dstDir, { recursive: true });
  const entries = readdirSync(srcDir)
    .filter((name) => !name.startsWith('.'))
    .sort(byCodeUnit);
  const copied: string[] = [];
  for (const name of entries) {
    const srcPath = join(srcDir, name);
    const st = statSync(srcPath);
    if (st.isDirectory()) {
      const sub = copyDirDeterministic(srcPath, join(dstDir, name));
      for (const s of sub) copied.push(`${name}/${s}`);
    } else if (st.isFile()) {
      copyFileSync(srcPath, join(dstDir, name));
      copied.push(name);
    }
  }
  return copied;
}

const inputArg = readArg('input', '/input');
const inputFile = inputArg.endsWith('.json') ? inputArg : join(inputArg, 'snapshot.json');
if (!existsSync(inputFile)) {
  process.stderr.write(`token-radar: missing snapshot at ${inputFile}\n`);
  process.exit(2);
}

const outDir = readArg('output', process.env.MAKEFUN_OUTPUT_DIR ?? '/output');
const prepOnly = hasFlag('prep-only');

const snapshot = parseSnapshot(readFileSync(inputFile, 'utf8'));
const { board, payload } = buildRadarOutput(snapshot);
const issue = validateBoard(board, snapshot);
if (issue !== null) {
  process.stderr.write(`token-radar: gate validation failed: ${issue}\n`);
  process.exit(1);
}

mkdirSync(outDir, { recursive: true });
writeFileSync(join(outDir, 'board.json'), `${JSON.stringify({ rows: board })}\n`);
writeFileSync(join(outDir, 'data.js'), `window.TOKEN_RADAR=${JSON.stringify(payload)};\n`);

const dashFiles = copyDirDeterministic(join(ROOT_DIR, 'dashboard'), join(outDir, 'dashboard'));
const shotFiles = copyDirDeterministic(join(ROOT_DIR, 'screenshots'), join(outDir, 'screenshots'));

if (!prepOnly) {
  if (dashFiles.length === 0) {
    process.stderr.write('token-radar: expected dashboard files under dashboard/\n');
    process.exit(1);
  }
  if (shotFiles.length < 3 || shotFiles.length > 4) {
    process.stderr.write(`token-radar: expected 3..4 screenshots, found ${shotFiles.length}\n`);
    process.exit(1);
  }
  const dossier = buildDossier(outDir, {
    text_max_bytes: TEXT_MAX_BYTES,
    screenshots: SCREENSHOT_CAPS,
    dashboard: DASHBOARD_CAPS,
  });
  writeFileSync(join(outDir, 'dossier.json'), dossier);
  process.stdout.write(
    `token-radar: ${payload.counts.total} protocols -> ${payload.counts.ranked} ranked (${payload.counts.watchlist} wl + ${payload.counts.expanded} exp + ${payload.counts.early} early), ${payload.counts.live} live (${payload.counts.live_entities} entities), ${payload.counts.excluded} excluded\n` +
      `token-radar: LOO R2=${payload.validation.loo_r2} (flat=${payload.validation.flat_r2}), MdAPE=${payload.validation.loo_mdape_pct}%, P(tok) AUC=${payload.validation.odds_cv_auc}, verdicts=${payload.counts.verdict_strong}/${payload.counts.verdict_selective}/${payload.counts.verdict_skip}\n` +
      `token-radar: wrote board.json, data.js, ${dashFiles.length} dashboard files, ${shotFiles.length} screenshots, dossier.json (${dossier.length} bytes)\n`,
  );
} else {
  process.stdout.write(
    `token-radar: prep-only wrote board.json, data.js, and ${dashFiles.length} dashboard files to ${outDir}\n`,
  );
}
