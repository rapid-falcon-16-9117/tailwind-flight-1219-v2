// Flight game entrypoint.
//
// Copies the playable game and its screenshots into the output directory,
// then builds dossier.json describing the submission. Deterministic:
// sorted traversal, no network, no timestamps.
//
// The output root itself is never deleted, renamed, or chmod'ed; only
// subdirectories and files created inside it get explicit modes. Source
// files may be read-only (0444) in the grading environment, so every
// file is copied by reading its bytes and writing a fresh file with mode
// 0644 instead of preserving source modes.

import {
  chmodSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { buildDossier } from './vendor/makefun-game.ts';

const repoRoot: string = resolve(dirname(fileURLToPath(import.meta.url)));
const outputDir: string = process.env.MAKEFUN_OUTPUT_DIR || '/output';

const DIR_MODE = 0o755;
const FILE_MODE = 0o644;

function ensureDir(dir: string): void {
  mkdirSync(dir, { recursive: true, mode: DIR_MODE });
  chmodSync(dir, DIR_MODE);
}

function copyTree(srcDir: string, destDir: string): void {
  ensureDir(destDir);
  const entries: string[] = readdirSync(srcDir).sort();
  for (const entry of entries) {
    const srcPath: string = join(srcDir, entry);
    const destPath: string = join(destDir, entry);
    const stats = statSync(srcPath);
    if (stats.isDirectory()) {
      copyTree(srcPath, destPath);
    } else if (stats.isFile()) {
      const data: Buffer = readFileSync(srcPath);
      writeFileSync(destPath, data, { mode: FILE_MODE });
      chmodSync(destPath, FILE_MODE);
    }
  }
}

function main(): void {
  // Create the output root if needed, but never delete, rename, or
  // chmod the root itself.
  mkdirSync(outputDir, { recursive: true });

  copyTree(join(repoRoot, 'game'), join(outputDir, 'game'));
  copyTree(join(repoRoot, 'screenshots'), join(outputDir, 'screenshots'));

  const dossier: unknown = buildDossier(repoRoot, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
  });
  // buildDossier returns the dossier as raw bytes; write them verbatim.
  // (Stringifying a Uint8Array would produce an index-keyed object.)
  // Fall back to text / JSON for other return shapes.
  let dossierData: Buffer;
  if (dossier instanceof Uint8Array) {
    dossierData = Buffer.from(dossier);
  } else if (typeof dossier === 'string') {
    dossierData = Buffer.from(dossier, 'utf8');
  } else {
    dossierData = Buffer.from(
      `${JSON.stringify(dossier, null, 2)}\n`,
      'utf8',
    );
  }

  // Fail loudly rather than emit an oversized dossier the grader would
  // reject: 1572864 bytes (1.5 MiB) is the hard ceiling.
  const MAX_DOSSIER_BYTES = 1572864;
  if (dossierData.byteLength > MAX_DOSSIER_BYTES) {
    throw new Error(
      `dossier.json is ${dossierData.byteLength} bytes, exceeding the ` +
        `${MAX_DOSSIER_BYTES}-byte limit`,
    );
  }

  const dossierPath: string = join(outputDir, 'dossier.json');
  writeFileSync(dossierPath, dossierData, { mode: FILE_MODE });
  chmodSync(dossierPath, FILE_MODE);
}

main();
