import path from "node:path";
import type { SpellbookLock, SpellbookManifest } from "../types/manifest.js";

export type ActiveSkill = SpellbookManifest["activeSkills"][number];

/**
 * Resolve an active skill by name from the manifest.
 */
export function getActiveSkill(manifest: SpellbookManifest, skillName: string): ActiveSkill {
  const match = manifest.activeSkills.find((skill) => skill.name === skillName);
  if (!match) {
    throw new Error(`Unknown skill '${skillName}'. Add it to activeSkills first.`);
  }
  return match;
}

/**
 * Resolve an active skill source to an absolute path.
 */
export function resolveActiveSkillPath(
  rootDir: string,
  lock: SpellbookLock,
  skill: ActiveSkill
): string {
  const [remoteAlias, ...rest] = skill.source.split("/");
  const remote = lock.remotes[remoteAlias];

  if (!remote) return path.join(rootDir, skill.source);
  return path.join(rootDir, remote.path, ...rest);
}
