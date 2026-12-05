import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-board.ts';

const require = createRequire(import.meta.url);
const RadarModel = require('./dashboard/model.js');

const here = fileURLToPath(new URL('.', import.meta.url));
const TEXT_MAX_BYTES = 65_536;
const SCREENSHOT_CAPS = { max: 4, max_bytes: 524_288 };
const IMAGE_NAME = /^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/;

function arg(name: string, fallback: string): string {
  const at = process.argv.indexOf(`--${name}`);
  if (at >= 0 && at + 1 < process.argv.length) return process.argv[at + 1]!;
  const withEquals = process.argv.find((a) => a.startsWith(`--${name}=`));
  return withEquals === undefined ? fallback : withEquals.slice(name.length + 3);
}

const prepOnly = process.argv.includes('--prep-only');
const inputArg = arg('input', '/input');
const inputFile = inputArg.endsWith('.json') ? inputArg : join(inputArg, 'snapshot.json');
if (!existsSync(inputFile)) {
  process.stderr.write(`token radar: no snapshot at ${inputFile}\n`);
  process.exit(2);
}

const out = arg('output', process.env.MAKEFUN_OUTPUT_DIR ?? '/output');
const snapshot = JSON.parse(readFileSync(inputFile, 'utf8'));
const radar = RadarModel.buildFullModel(snapshot);

const board = radar.rows.map((r: any) => ({
  rank: r.rank,
  slug: r.slug,
  name: r.name,
  category: r.category,
  sector: r.sector,
  tier: r.tier,
  chains: r.chains,
  tvl_usd: r.tvl_usd,
  change_7d: r.change_7d,
  listed_at: r.listed_at,
  implied_value_usd: r.implied_value_usd,
  p25_usd: r.p25_usd,
  p75_usd: r.p75_usd,
  tge_odds: r.tge_odds,
  farm_verdict: r.farm.verdict,
  net_ev_usd_10k: r.farm.netEv,
  alpha_per_hr_10k: r.farm.alphaPerHr,
  farm_steps: r.farm_steps
}));

const dataPayload = {
  version: radar.version,
  as_of: radar.as_of,
  floor_usd: radar.floor_usd,
  counts: radar.counts,
  modelParams: radar.modelParams,
  cv: radar.cv,
  tgeStats: radar.tgeStats,
  rows: radar.rows
};

mkdirSync(out, { recursive: true });
writeFileSync(join(out, 'board.json'), `${JSON.stringify({ rows: board })}\n`);
writeFileSync(join(out, 'data.js'), `window.RADAR_DATA = ${JSON.stringify(dataPayload)};\n`);

function copyFiles(from: string, to: string): string[] {
  if (!existsSync(from)) return [];
  mkdirSync(to, { recursive: true });
  const copied: string[] = [];
  for (const name of readdirSync(from).sort()) {
    if (name.startsWith('.')) continue;
    const p = join(from, name);
    if (!statSync(p).isFile()) continue;
    copyFileSync(p, join(to, name));
    copied.push(name);
  }
  return copied;
}

const dashFiles = copyFiles(join(here, 'dashboard'), join(out, 'dashboard'));
const dashBytes = dashFiles.reduce((s, n) => s + statSync(join(out, 'dashboard', n)).size, 0);

if (prepOnly) {
  process.stdout.write(
    `prep-only (${radar.version}): ${board.length} rows | watchlist ${radar.counts.watchlist}/40 | ` +
    `LOO ${radar.cv.looMedFactor}x (MAE ${radar.cv.looLogMae} vs ${radar.cv.baseLooLogMae}) | ` +
    `WF ${radar.cv.wfMedFactor}x vs ${radar.cv.baseWfMedFactor}x | dashboard ${dashBytes} B\n`
  );
  process.exit(0);
}

const shots = copyFiles(join(here, 'screenshots'), join(out, 'screenshots'));
if (shots.length < 3) {
  process.stderr.write(`token radar: screenshots/ holds ${shots.length} image(s); require 3\n`);
  process.exit(1);
}
for (const name of shots) {
  if (!IMAGE_NAME.test(name)) {
    process.stderr.write(`token radar: invalid screenshot name ${name}\n`);
    process.exit(1);
  }
}

writeFileSync(
  join(out, 'dossier.json'),
  buildDossier(out, {
    text_max_bytes: TEXT_MAX_BYTES,
    screenshots: SCREENSHOT_CAPS,
    dashboard: { max_files: 400, max_bytes: 4_194_304 }
  })
);

process.stdout.write(
  `token radar (${radar.version}): ${snapshot.protocols.length} protocols -> ${board.length} scored, ` +
  `dashboard ${dashFiles.length} files (${dashBytes} B), ${shots.length} screenshots\n`
);
