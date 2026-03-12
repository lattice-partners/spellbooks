import { cp, lstat, mkdir, readFile, symlink, unlink, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import type { SpellbookLock, SpellbookManifest } from "../types/manifest.js";

type BindTool = "cursor" | "claude" | "codex";

function getTargetDir(tool: Exclude<BindTool, "claude">, rootDir: string): string {
  if (tool === "cursor") return path.join(rootDir, ".cursor", "skills");
  const codexHome = process.env["CODEX_HOME"] ?? path.join(os.homedir(), ".codex");
  return path.join(codexHome, "skills");
}

function resolveSkillSource(
  rootDir: string,
  lock: SpellbookLock,
  source: string
): { absoluteSource: string; existsInLock: boolean } {
  const [remoteAlias, ...rest] = source.split("/");
  const remote = lock.remotes[remoteAlias];
  if (!remote) {
    return {
      absoluteSource: path.join(rootDir, source),
      existsInLock: false
    };
  }

  return {
    absoluteSource: path.join(rootDir, remote.path, ...rest),
    existsInLock: true
  };
}

async function safeReplace(targetPath: string): Promise<void> {
  try {
    await lstat(targetPath);
    await unlink(targetPath);
  } catch (error) {
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      (error as { code?: string }).code === "ENOENT"
    ) {
      return;
    }
    throw error;
  }
}

/**
 * Bind active skills into Cursor or Codex using symlink/copy mode.
 */
export async function bindFilesystemTool(params: {
  tool: Exclude<BindTool, "claude">;
  rootDir: string;
  manifest: SpellbookManifest;
  lock: SpellbookLock;
  copyMode: boolean;
  targetDirOverride?: string;
}): Promise<{ bound: string[]; unresolvedSources: string[]; targetDir: string }> {
  const targetDir = params.targetDirOverride ?? getTargetDir(params.tool, params.rootDir);
  await mkdir(targetDir, { recursive: true });

  const bound: string[] = [];
  const unresolvedSources: string[] = [];

  for (const skill of params.manifest.activeSkills) {
    const { absoluteSource, existsInLock } = resolveSkillSource(params.rootDir, params.lock, skill.source);
    if (!existsInLock) unresolvedSources.push(skill.name);

    const targetPath = path.join(targetDir, skill.name);
    await safeReplace(targetPath);

    if (params.copyMode) {
      await cp(absoluteSource, targetPath, { recursive: true });
    } else if (params.tool === "cursor") {
      const relativeTarget = path.relative(path.dirname(targetPath), absoluteSource);
      await symlink(relativeTarget, targetPath, "junction");
    } else {
      await symlink(absoluteSource, targetPath, "junction");
    }

    bound.push(skill.name);
  }

  bound.sort();
  unresolvedSources.sort();
  return { bound, unresolvedSources, targetDir };
}

/**
 * Bind active skills for Claude Code by updating CLAUDE.md references.
 */
export async function bindClaude(params: {
  rootDir: string;
  manifest: SpellbookManifest;
}): Promise<{ file: string; count: number }> {
  const claudePath = path.join(params.rootDir, "CLAUDE.md");
  let existing = "";
  try {
    existing = await readFile(claudePath, "utf8");
  } catch (error) {
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      (error as { code?: string }).code === "ENOENT"
    ) {
      existing = "";
    } else {
      throw error;
    }
  }

  const header = "## Skills\n";
  const lines = params.manifest.activeSkills
    .map((skill) => `- ${skill.name} -> ${skill.source}/SKILL.md`)
    .sort();
  const block = `${header}${lines.join("\n")}\n`;

  const next = existing.includes(header)
    ? `${existing.trimEnd()}\n\n${block}`
    : `${existing.trimEnd()}\n\n${block}`.trimStart();

  await writeFile(claudePath, `${next.trimEnd()}\n`, "utf8");
  return { file: claudePath, count: lines.length };
}
