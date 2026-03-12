import { execFile } from "node:child_process";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);

/**
 * Capture git diff output for the provided skill directory.
 */
export async function captureSkillPatch(skillDir: string): Promise<string> {
  const { stdout } = await execFileAsync("git", ["-C", skillDir, "diff", "--", "."], {
    cwd: skillDir
  });
  return stdout;
}

/**
 * Persist patch contents to `.spellbook/patches`.
 */
export async function savePatch(rootDir: string, skillName: string, patchContent: string): Promise<string> {
  const patchDir = path.join(rootDir, ".spellbook", "patches");
  await mkdir(patchDir, { recursive: true });
  const patchPath = path.join(patchDir, `${skillName}.patch`);
  await writeFile(patchPath, patchContent, "utf8");
  return patchPath;
}

/**
 * Apply a patch file inside the skill directory using git apply.
 */
export async function applyPatchToSkill(skillDir: string, patchPath: string): Promise<void> {
  await execFileAsync("git", ["-C", skillDir, "apply", patchPath], { cwd: skillDir });
}

/**
 * Read a patch file and return true when it contains content.
 */
export async function hasPatchContent(patchPath: string): Promise<boolean> {
  const raw = await readFile(patchPath, "utf8");
  return raw.trim().length > 0;
}
