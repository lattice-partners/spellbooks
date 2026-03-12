import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import {
  type SpellbookLock,
  type SpellbookManifest,
  spellbookLockSchema,
  spellbookManifestSchema
} from "../types/manifest.js";

export const SPELLBOOK_MANIFEST_FILE = ".spellbook.json";
export const SPELLBOOK_LOCK_FILE = ".spellbook.lock.json";

export type SpellbookPaths = {
  rootDir: string;
  manifestPath: string;
  lockPath: string;
  patchesDir: string;
  importedDir: string;
  handmadeDir: string;
};

/**
 * Resolve the canonical filesystem locations used by spellbook.
 */
export function resolveSpellbookPaths(rootDir: string): SpellbookPaths {
  return {
    rootDir,
    manifestPath: path.join(rootDir, SPELLBOOK_MANIFEST_FILE),
    lockPath: path.join(rootDir, SPELLBOOK_LOCK_FILE),
    patchesDir: path.join(rootDir, ".spellbook", "patches"),
    importedDir: path.join(rootDir, "imported"),
    handmadeDir: path.join(rootDir, "handmade")
  };
}

/**
 * Create a default manifest that captures user intent.
 */
export function createDefaultManifest(): SpellbookManifest {
  return spellbookManifestSchema.parse({});
}

/**
 * Create a default lockfile that captures resolved state.
 */
export function createDefaultLock(): SpellbookLock {
  return spellbookLockSchema.parse({});
}

/**
 * Read and validate `.spellbook.json` from disk.
 * Returns null when the file is not present.
 */
export async function readManifest(rootDir: string): Promise<SpellbookManifest | null> {
  const { manifestPath } = resolveSpellbookPaths(rootDir);

  try {
    const raw = await readFile(manifestPath, "utf8");
    return spellbookManifestSchema.parse(JSON.parse(raw));
  } catch (error) {
    if (isMissingFileError(error)) return null;
    throw error;
  }
}

/**
 * Read and validate `.spellbook.lock.json` from disk.
 * Returns null when the file is not present.
 */
export async function readLock(rootDir: string): Promise<SpellbookLock | null> {
  const { lockPath } = resolveSpellbookPaths(rootDir);

  try {
    const raw = await readFile(lockPath, "utf8");
    return spellbookLockSchema.parse(JSON.parse(raw));
  } catch (error) {
    if (isMissingFileError(error)) return null;
    throw error;
  }
}

/**
 * Persist a manifest with stable formatting.
 */
export async function writeManifest(rootDir: string, manifest: SpellbookManifest): Promise<void> {
  const { manifestPath } = resolveSpellbookPaths(rootDir);
  const parsed = spellbookManifestSchema.parse(manifest);
  await writeFile(manifestPath, `${JSON.stringify(parsed, null, 2)}\n`, "utf8");
}

/**
 * Persist a lockfile with stable formatting.
 */
export async function writeLock(rootDir: string, lock: SpellbookLock): Promise<void> {
  const { lockPath } = resolveSpellbookPaths(rootDir);
  const parsed = spellbookLockSchema.parse(lock);
  await writeFile(lockPath, `${JSON.stringify(parsed, null, 2)}\n`, "utf8");
}

/**
 * Ensure core spellbook directories exist.
 */
export async function ensureSpellbookDirectories(rootDir: string): Promise<void> {
  const { patchesDir, importedDir, handmadeDir } = resolveSpellbookPaths(rootDir);
  await mkdir(patchesDir, { recursive: true });
  await mkdir(importedDir, { recursive: true });
  await mkdir(handmadeDir, { recursive: true });
}

function isMissingFileError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as { code?: string }).code === "ENOENT"
  );
}
