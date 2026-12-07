// Entrypoint CLI for Token Launch Radar v10: deterministic scoring, dashboard bundle, and dossier assembly.
import { createRequire } from 'node:module';
import { mkdirSync, readdirSync, readFileSync, writeFileSync, copyFileSync, existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-board.ts';

const require = createRequire(import.meta.url);
const HERE = dirname(fileURLToPath(import.meta.url));
const RadarModel = require(join(HERE, 'dashboard/model.js'));

function parseArgs(argv: string[]): { input: string; output: string; prepOnly: boolean } {
  let input = '';
  let output = '';
  let prepOnly = false;
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--input' && i + 1 < argv.length) input = argv[++i];
    else if (a === '--output' && i + 1 < argv.length) output = argv[++i];
    else if (a === '--prep-only') prepOnly = true;
  }
  if (!input || !output) {
    console.error('Usage: node main.ts --input <snapshot.json> --output <dir> [--prep-only]');
    process.exit(1);
  }
  return { input: resolve(input), output: resolve(output), prepOnly };
}

function main(): void {
  const { input, output, prepOnly } = parseArgs(process.argv.slice(2));
  const snap = JSON.parse(readFileSync(input, 'utf8'));
  const result = RadarModel.buildRadar(snap);
  const err = RadarModel.verifyBoardIntegrity(result.board, snap);
  if (err) throw new Error(`Board integrity failed: ${err}`);

  const dashOut = join(output, 'dashboard');
  const shotOut = join(output, 'screenshots');
  mkdirSync(dashOut, { recursive: true });
  mkdirSync(shotOut, { recursive: true });

  writeFileSync(join(output, 'board.json'), JSON.stringify({ rows: result.board }, null, 2) + '\n', 'utf8');
  writeFileSync(join(output, 'data.js'), 'window.TOKEN_RADAR=' + JSON.stringify(result.payload) + ';\n', 'utf8');
  writeFileSync(join(dashOut, 'audit.json'), JSON.stringify(result.audit) + '\n', 'utf8');

  const dashSrc = join(HERE, 'dashboard');
  for (const name of readdirSync(dashSrc).sort()) {
    if (name === 'data.js' || name === 'audit.json') continue;
    copyFileSync(join(dashSrc, name), join(dashOut, name));
  }

  if (prepOnly) {
    console.log(`token-radar-v10: prep-only wrote board.json, data.js, and dashboard/audit.json to ${output}`);
    return;
  }

  const shotSrc = join(HERE, 'screenshots');
  if (existsSync(shotSrc)) {
    for (const name of readdirSync(shotSrc).sort()) {
      if (name.endsWith('.png')) copyFileSync(join(shotSrc, name), join(shotOut, name));
    }
  }

  const dossierJson = buildDossier(output, { text_max_bytes: 65536 });
  writeFileSync(join(output, 'dossier.json'), dossierJson, 'utf8');

  const c = result.payload.counts;
  const v = result.payload.validation;
  console.log(`token-radar-v10: ${c.total} -> ${c.ranked} ranked (${c.watchlist} wl + ${c.offlist} off-list + ${c.early} early), ${c.live} live, ${c.excluded} set-aside`);
  console.log(`token-radar-v10: LOO95=${v.val_final.loo_medf}x (cov50=${v.cov_50_pct}%, cov80=${v.cov_80_pct}%), odds AUC=${v.odds_final.cv_auc}/${v.odds_final.wf_auc}, boot=${result.payload.params.boot_reps}x`);
  console.log(`token-radar-v10: dossier.json ${Buffer.byteLength(dossierJson, 'utf8')} bytes (5 dashboard files, 4 screenshots)`);
}

main();
