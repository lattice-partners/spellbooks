import { z } from "incur";
import path from "node:path";
import { getHeadCommit, updateSubmoduleRemote } from "../lib/git.js";
import { logStep } from "../lib/log.js";
import { readLock, readManifest, writeLock } from "../lib/manifest.js";
import { applyPatchToSkill } from "../lib/patches.js";
import { resolveActiveSkillPath } from "../lib/skills.js";

export const syncCommand = {
  description: "Sync upstream remotes and reapply patches.",
  options: z.object({
    skill: z.string().optional().describe("Sync only one skill.")
  }),
  async run(c: any) {
    const cwd = process.cwd();
    const manifest = await readManifest(cwd);
    const lock = await readLock(cwd);
    if (!manifest || !lock) {
      throw new Error("Missing .spellbook.json or .spellbook.lock.json. Run `spellbook init` first.");
    }

    const updatedRemotes: string[] = [];
    for (const [alias, remote] of Object.entries(lock.remotes)) {
      logStep("sync", `updating remote ${alias}`);
      await updateSubmoduleRemote(cwd, remote.path);
      lock.remotes[alias].commit = await getHeadCommit(cwd, remote.path);
      updatedRemotes.push(alias);
    }

    const conflicts: Array<{ skill: string; patch: string }> = [];
    const candidateSkills = c.options.skill
      ? manifest.activeSkills.filter((skill: { name: string }) => skill.name === c.options.skill)
      : manifest.activeSkills;

    for (const skill of candidateSkills) {
      const skillState = lock.skills[skill.name];
      if (skillState?.state !== "modified" || !skillState.patchPath) continue;

      const patchPath = path.join(cwd, skillState.patchPath);
      const skillDir = resolveActiveSkillPath(cwd, lock, skill);
      try {
        logStep("sync", `applying patch for ${skill.name}`);
        await applyPatchToSkill(skillDir, patchPath);
      } catch {
        conflicts.push({ skill: skill.name, patch: skillState.patchPath });
      }
    }

    lock.generatedAt = new Date().toISOString();
    await writeLock(cwd, lock);

    if (conflicts.length > 0) {
      return c.error({
        code: "PATCH_CONFLICT",
        message: "Patch conflicts detected during sync.",
        cta: {
          commands: [
            { command: "status", description: "Inspect skill states and conflict scope." },
            { command: "reset <skill>", description: "Discard local patch for one conflicted skill." }
          ]
        }
      });
    }

    return c.ok(
      {
        updatedRemotes: updatedRemotes.sort(),
        conflicts: []
      },
      {
        cta: {
          commands: [{ command: "status", description: "Verify post-sync spellbook state." }]
        }
      }
    );
  }
};
