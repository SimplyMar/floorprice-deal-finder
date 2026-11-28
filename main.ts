import * as fs from 'node:fs';
import * as path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-frontend.ts';

const REPO_ROOT = fileURLToPath(new URL('.', import.meta.url));
const OUT_ROOT = process.env.MAKEFUN_OUTPUT_DIR || '/output';

const GATE_CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  app_max_files: 993,
  app_max_bytes: 16777216,
};

function mirrorFolder(name: string): void {
  const from = path.join(REPO_ROOT, name);
  const to = path.join(OUT_ROOT, name);
  fs.mkdirSync(to, { recursive: true });
  if (fs.existsSync(from)) {
    fs.cpSync(from, to, { recursive: true });
  }
}

function generateDossierOutput(): void {
  fs.mkdirSync(OUT_ROOT, { recursive: true });
  mirrorFolder('app');
  mirrorFolder('screenshots');
  const serialized = buildDossier(OUT_ROOT, GATE_CAPS);
  fs.writeFileSync(path.join(OUT_ROOT, 'dossier.json'), serialized, { mode: 0o644 });
}

generateDossierOutput();
