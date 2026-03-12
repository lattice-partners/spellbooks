import { z } from "incur";
import { rm } from "node:fs/promises";
import path from "node:path";
import { restoreDirectory } from "../lib/git.js";
import { logStep } from "../lib/log.js";
import { readLock, readManifest, writeLock, writeManifest } from "../lib/manifest.js";
import { getActiveSkill, resolveActiveSkillPath } from "../lib/skills.js";

export const resetCommand = {
  description: "Reset a skill to its upstream state.",
  args: z.object({
    skill: z.string().describe("Skill name to reset.")
  }),
  async run(c: any) {
    const cwd = process.cwd();
    const manifest = await readManifest(cwd);
    const lock = await readLock(cwd);
    if (!manifest || !lock) {
      throw new Error("Missing .spellbook.json or .spellbook.lock.json. Run `spellbook init` first.");
    }

    const skill = getActiveSkill(manifest, c.args.skill);
    const skillDir = resolveActiveSkillPath(cwd, lock, skill);

    logStep("reset", `discarding local edits for ${c.args.skill}`);
    await restoreDirectory(skillDir);

    if (skill.localPatch) {
      await rm(path.join(cwd, skill.localPatch), { force: true });
      delete skill.localPatch;
    }

    lock.skills[c.args.skill] = {
      source: skill.source,
      state: "pure"
    };
    lock.generatedAt = new Date().toISOString();

    await writeManifest(cwd, manifest);
    await writeLock(cwd, lock);

    return c.ok({
      reset: c.args.skill,
      state: "pure"
    });
  }
};
