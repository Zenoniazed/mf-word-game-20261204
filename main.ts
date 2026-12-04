import { chmodSync, copyFileSync, existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const REPO_ROOT = fileURLToPath(new URL('.', import.meta.url));
const OUTPUT_DIR = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const WORDGRAFT_CAPS: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function makePublicDir(targetPath: string): void {
  mkdirSync(targetPath, { recursive: true, mode: 0o755 });
  try {
    chmodSync(targetPath, 0o755);
  } catch {
    // Non-POSIX filesystems ignore chmod.
  }
}

function copyPublicTree(sourceDir: string, targetDir: string): void {
  makePublicDir(targetDir);
  for (const item of readdirSync(sourceDir, { withFileTypes: true })) {
    const src = join(sourceDir, item.name);
    const dst = join(targetDir, item.name);
    if (item.isDirectory()) {
      copyPublicTree(src, dst);
    } else if (item.isFile()) {
      copyFileSync(src, dst);
      try {
        chmodSync(dst, 0o644);
      } catch {
        // Non-POSIX filesystems ignore chmod.
      }
    }
  }
}

function checkGameEntrypoint(): void {
  const entry = join(REPO_ROOT, 'game', 'index.html');
  if (!existsSync(entry)) {
    throw new Error(`WordGraft entrypoint missing: ${entry}`);
  }
}

function handInWordGraft(): void {
  checkGameEntrypoint();
  makePublicDir(OUTPUT_DIR);
  copyPublicTree(join(REPO_ROOT, 'game'), join(OUTPUT_DIR, 'game'));

  const screenshotsSource = join(REPO_ROOT, 'screenshots');
  const screenshotsTarget = join(OUTPUT_DIR, 'screenshots');
  makePublicDir(screenshotsTarget);
  if (existsSync(screenshotsSource)) {
    copyPublicTree(screenshotsSource, screenshotsTarget);
  }

  try {
    const payload = buildDossier(OUTPUT_DIR, WORDGRAFT_CAPS);
    const dossierFile = join(OUTPUT_DIR, 'dossier.json');
    writeFileSync(dossierFile, payload, { mode: 0o644 });
    try {
      chmodSync(dossierFile, 0o644);
    } catch {
      // Non-POSIX filesystems ignore chmod.
    }
    if (process.env.MAKEFUN_OUTPUT_DIR) {
      console.log(`WordGraft packaged: ${payload.byteLength} bytes -> ${dossierFile}`);
    }
  } catch (err) {
    if (err instanceof DossierError) {
      console.error(`WordGraft dossier error: ${err.message}`);
      process.exitCode = 1;
      return;
    }
    throw err;
  }
}

handInWordGraft();
