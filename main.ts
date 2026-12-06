// Entrypoint for token-radar-01 (radar-v8, Node 22, standard library only).
// Shares dashboard/model.js identically with the static dashboard, emits board.json,
// data.js, dashboard/audit.json, copies dashboard/ and screenshots/, and writes dossier.json.

import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-board.ts';

const ROOT_DIR = fileURLToPath(new URL('.', import.meta.url));
const require = createRequire(import.meta.url);
const RadarModel = require('./dashboard/model.js');

const TEXT_MAX_BYTES = 65_536;
const SCREENSHOT_CAPS = { max: 4, max_bytes: 524_288 };
const DASHBOARD_CAPS = { max_files: 400, max_bytes: 4_194_304 };

function byCodeUnit(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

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

const snapshot = JSON.parse(readFileSync(inputFile, 'utf8'));
const { board, payload, audit } = RadarModel.buildRadar(snapshot);
const issue: string | null = RadarModel.verifyBoardIntegrity(board, snapshot);
if (issue !== null) {
  process.stderr.write(`token-radar: gate validation failed: ${issue}\n`);
  process.exit(1);
}

mkdirSync(outDir, { recursive: true });
writeFileSync(join(outDir, 'board.json'), `${JSON.stringify({ rows: board })}\n`);
writeFileSync(join(outDir, 'data.js'), `window.TOKEN_RADAR=${JSON.stringify(payload)};\n`);

const dashFiles = copyDirDeterministic(join(ROOT_DIR, 'dashboard'), join(outDir, 'dashboard'));
writeFileSync(join(outDir, 'dashboard', 'audit.json'), `${JSON.stringify(audit)}\n`);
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
    `token-radar-v8: ${payload.counts.total} -> ${payload.counts.ranked} ranked (${payload.counts.watchlist} wl + ${payload.counts.early} early), ${payload.counts.live} live, ${payload.counts.excluded} set-aside\n` +
      `token-radar-v8: LOO95=${payload.validation.val_final.loo_medf}x (MAE ${payload.validation.val_final.loo_mae}x vs ${payload.validation.val_starter.loo_mae}x), WF${payload.validation.wf_val_n}=${payload.validation.val_final.wf_mae}x, placebo_pass=${payload.placebo_control.passed} (${payload.placebo_control.val_seeds_failed}/12 & ${payload.placebo_control.odds_seeds_failed}/12)\n` +
      `token-radar-v8: dossier.json ${dossier.length} bytes (${dashFiles.length + 1} dashboard files, ${shotFiles.length} screenshots)\n`,
  );
} else {
  process.stdout.write(`token-radar-v8: prep-only wrote board.json, data.js, and dashboard/audit.json to ${outDir}\n`);
}
