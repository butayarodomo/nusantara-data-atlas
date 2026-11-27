/**
 * Nusantara Data Atlas — Competition Submission Entrypoint (Node 22 stdlib only)
 *
 * Stages the offline static site (`app/`) and verified captures (`screenshots/`)
 * into `/output` (or `process.env.MAKEFUN_OUTPUT_DIR` locally) and emits the
 * canonical `dossier.json` artifact via the unchanged `vendor/makefun-frontend.ts`.
 */

import { cpSync, existsSync, mkdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-frontend.ts';

const GATE_DOSSIER_CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  app_max_files: 993,
  app_max_bytes: 16777216,
} as const;

function ensureSourceDir(path: string, label: string): void {
  if (!existsSync(path) || !statSync(path).isDirectory()) {
    throw new Error(`Nusantara Data Atlas: missing required directory ${label} at ${path}`);
  }
}

function stageStaticSite(repoRoot: string, outputDir: string): void {
  const appSrc = join(repoRoot, 'app');
  const shotsSrc = join(repoRoot, 'screenshots');
  ensureSourceDir(appSrc, 'app/');
  ensureSourceDir(shotsSrc, 'screenshots/');

  mkdirSync(outputDir, { recursive: true });
  cpSync(appSrc, join(outputDir, 'app'), { recursive: true });

  const shotsDest = join(outputDir, 'screenshots');
  mkdirSync(shotsDest, { recursive: true });
  cpSync(shotsSrc, shotsDest, { recursive: true });
}

function main(): void {
  const repoRoot = fileURLToPath(new URL('.', import.meta.url));
  const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

  stageStaticSite(repoRoot, outputDir);
  const dossierBytes = buildDossier(outputDir, GATE_DOSSIER_CAPS);
  writeFileSync(join(outputDir, 'dossier.json'), dossierBytes);
}

main();
