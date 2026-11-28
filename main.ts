import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-frontend.ts';

const PROJECT_ROOT = fileURLToPath(new URL('.', import.meta.url));
const DEST_DIR = process.env.MAKEFUN_OUTPUT_DIR || '/output';

const SUBMISSION_LIMITS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  app_max_files: 993,
  app_max_bytes: 16777216,
};

function buildSubmission(): void {
  mkdirSync(DEST_DIR, { recursive: true });
  cpSync(join(PROJECT_ROOT, 'app'), join(DEST_DIR, 'app'), { recursive: true });

  const shotSource = join(PROJECT_ROOT, 'screenshots');
  const shotTarget = join(DEST_DIR, 'screenshots');
  mkdirSync(shotTarget, { recursive: true });
  if (existsSync(shotSource)) {
    cpSync(shotSource, shotTarget, { recursive: true });
  }

  const dossierPayload = buildDossier(DEST_DIR, SUBMISSION_LIMITS);
  writeFileSync(join(DEST_DIR, 'dossier.json'), dossierPayload, { mode: 0o644 });
}

buildSubmission();
