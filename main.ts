import { chmodSync, copyFileSync, existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const REPO_ROOT = fileURLToPath(new URL('.', import.meta.url));
const OUTPUT_DIR = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const GATE_CAPS: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function ensureDir(dirPath: string): void {
  mkdirSync(dirPath, { recursive: true, mode: 0o755 });
  try {
    chmodSync(dirPath, 0o755);
  } catch {
    // Ignore permission errors on platforms without POSIX modes.
  }
}

function copyTreePublic(srcDir: string, dstDir: string): void {
  ensureDir(dstDir);
  for (const entry of readdirSync(srcDir, { withFileTypes: true })) {
    const srcPath = join(srcDir, entry.name);
    const dstPath = join(dstDir, entry.name);
    if (entry.isDirectory()) {
      copyTreePublic(srcPath, dstPath);
    } else if (entry.isFile()) {
      copyFileSync(srcPath, dstPath);
      try {
        chmodSync(dstPath, 0o644);
      } catch {
        // Ignore on non-POSIX filesystems.
      }
    }
  }
}

function validateRepositoryLayout(): void {
  const indexHtml = join(REPO_ROOT, 'game', 'index.html');
  if (!existsSync(indexHtml)) {
    throw new Error(`Missing required game entrypoint: ${indexHtml}`);
  }
}

function packageSubmission(): void {
  validateRepositoryLayout();
  ensureDir(OUTPUT_DIR);
  copyTreePublic(join(REPO_ROOT, 'game'), join(OUTPUT_DIR, 'game'));

  const shotsSrc = join(REPO_ROOT, 'screenshots');
  const shotsDst = join(OUTPUT_DIR, 'screenshots');
  ensureDir(shotsDst);
  if (existsSync(shotsSrc)) {
    copyTreePublic(shotsSrc, shotsDst);
  }

  try {
    const dossierBytes = buildDossier(OUTPUT_DIR, GATE_CAPS);
    const dossierPath = join(OUTPUT_DIR, 'dossier.json');
    writeFileSync(dossierPath, dossierBytes, { mode: 0o644 });
    try {
      chmodSync(dossierPath, 0o644);
    } catch {
      // Ignore on non-POSIX filesystems.
    }
    if (process.env.MAKEFUN_OUTPUT_DIR) {
      console.log(`WordGraft dossier written (${dossierBytes.byteLength} bytes) -> ${dossierPath}`);
    }
  } catch (err) {
    if (err instanceof DossierError) {
      console.error(`Dossier build failed: ${err.message}`);
      process.exitCode = 1;
      return;
    }
    throw err;
  }
}

packageSubmission();
