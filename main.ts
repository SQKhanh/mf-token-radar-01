// Entrypoint CLI for Token Launch Radar v10: deterministic scoring, dashboard bundle, and dossier assembly.
import { createRequire } from 'node:module';
import { chmodSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-board.ts';

const require = createRequire(import.meta.url);
const HERE = dirname(fileURLToPath(import.meta.url));
const RadarModel = require(join(HERE, 'dashboard/model.js'));

function parseArgs(argv: string[]): { input: string; output: string; prepOnly: boolean } {
  let inputArg = '';
  let outputArg = '';
  let prepOnly = false;
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--input' && i + 1 < argv.length) inputArg = argv[++i];
    else if (a.startsWith('--input=')) inputArg = a.slice(8);
    else if (a === '--output' && i + 1 < argv.length) outputArg = argv[++i];
    else if (a.startsWith('--output=')) outputArg = a.slice(9);
    else if (a === '--prep-only') prepOnly = true;
  }
  const rawIn = resolve(inputArg || process.env.MAKEFUN_INPUT_DIR || '/input');
  const input = rawIn.endsWith('.json') || (existsSync(rawIn) && statSync(rawIn).isFile()) ? rawIn : join(rawIn, 'snapshot.json');
  const output = resolve(outputArg || process.env.MAKEFUN_OUTPUT_DIR || '/output');
  return { input, output, prepOnly };
}

function writeOutFile(dst: string, data: string | Buffer): void {
  writeFileSync(dst, data);
  chmodSync(dst, 0o644);
}

function main(): void {
  const { input, output, prepOnly } = parseArgs(process.argv.slice(2));
  if (!existsSync(input)) {
    console.error(`Missing snapshot file: ${input}`);
    process.exit(1);
  }
  const snap = JSON.parse(readFileSync(input, 'utf8'));
  const result = RadarModel.buildRadar(snap);
  const err = RadarModel.verifyBoardIntegrity(result.board, snap);
  if (err) throw new Error(`Board integrity failed: ${err}`);

  if (!existsSync(output)) mkdirSync(output, { recursive: true });
  const dashOut = join(output, 'dashboard');
  const shotOut = join(output, 'screenshots');
  mkdirSync(dashOut, { recursive: true, mode: 0o755 });
  chmodSync(dashOut, 0o755);
  mkdirSync(shotOut, { recursive: true, mode: 0o755 });
  chmodSync(shotOut, 0o755);

  writeOutFile(join(output, 'board.json'), JSON.stringify({ rows: result.board }, null, 2) + '\n');
  writeOutFile(join(output, 'data.js'), 'window.TOKEN_RADAR=' + JSON.stringify(result.payload) + ';\n');
  writeOutFile(join(dashOut, 'audit.json'), JSON.stringify(result.audit) + '\n');

  const dashSrc = join(HERE, 'dashboard');
  for (const name of readdirSync(dashSrc).sort()) {
    if (name.startsWith('.') || name === 'data.js' || name === 'audit.json') continue;
    writeOutFile(join(dashOut, name), readFileSync(join(dashSrc, name)));
  }

  if (prepOnly) {
    console.log(`token-radar-v10: prep-only wrote board.json, data.js, and dashboard/audit.json to ${output}`);
    return;
  }

  const shotSrc = join(HERE, 'screenshots');
  if (existsSync(shotSrc)) {
    for (const name of readdirSync(shotSrc).sort()) {
      if (!name.startsWith('.') && name.endsWith('.png')) writeOutFile(join(shotOut, name), readFileSync(join(shotSrc, name)));
    }
  }

  const dossierJson = buildDossier(output, {
    text_max_bytes: 65536,
    screenshots: { max: 4, max_bytes: 524288 },
    dashboard: { max_files: 400, max_bytes: 4194304 },
  });
  writeOutFile(join(output, 'dossier.json'), dossierJson);

  const c = result.payload.counts;
  const v = result.payload.validation;
  console.log(`token-radar-v10: ${c.total} -> ${c.ranked} ranked (${c.watchlist} wl + ${c.offlist} off-list + ${c.early} early), ${c.live} live, ${c.excluded} set-aside`);
  console.log(`token-radar-v10: LOO95=${v.val_final.loo_medf}x (cov50=${v.cov_50_pct}%, cov80=${v.cov_80_pct}%), odds AUC=${v.odds_final.cv_auc}/${v.odds_final.wf_auc}, boot=${result.payload.params.boot_reps}x`);
  console.log(`token-radar-v10: dossier.json ${Buffer.byteLength(dossierJson, 'utf8')} bytes (5 dashboard files, 4 screenshots)`);
}

main();
