import * as nodeFs from 'node:fs';
import * as nodePath from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-frontend.ts';

const WORK_ROOT = fileURLToPath(new URL('.', import.meta.url));
const DEST_DIR = process.env.MAKEFUN_OUTPUT_DIR || '/output';

const DOSSIER_LIMITS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  app_max_files: 993,
  app_max_bytes: 16777216,
};

function copyAssetTree(folderName: string): void {
  const srcDir = nodePath.join(WORK_ROOT, folderName);
  const dstDir = nodePath.join(DEST_DIR, folderName);
  nodeFs.mkdirSync(dstDir, { recursive: true });
  if (nodeFs.existsSync(srcDir)) {
    nodeFs.cpSync(srcDir, dstDir, { recursive: true });
  }
}

function emitFloorpriceDossier(): void {
  nodeFs.mkdirSync(DEST_DIR, { recursive: true });
  copyAssetTree('app');
  copyAssetTree('screenshots');
  const dossierJson = buildDossier(DEST_DIR, DOSSIER_LIMITS);
  const outFile = nodePath.join(DEST_DIR, 'dossier.json');
  nodeFs.writeFileSync(outFile, dossierJson, { mode: 0o644 });
}

emitFloorpriceDossier();
