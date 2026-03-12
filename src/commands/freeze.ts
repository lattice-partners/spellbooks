import { z } from "incur";
import path from "node:path";
import { logStep } from "../lib/log.js";
import { readLock, readManifest, writeLock, writeManifest } from "../lib/manifest.js";
import { captureSkillPatch, savePatch } from "../lib/patches.js";
import { getActiveSkill, resolveActiveSkillPath } from "../lib/skills.js";

export const freezeCommand = {
  description: "Freeze local skill edits into a patch file.",
  args: z.object({
    skill: z.string().describe("Skill name to freeze.")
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

    logStep("freeze", `capturing diff for ${c.args.skill}`);
    const patchContent = await captureSkillPatch(skillDir);
    if (!patchContent.trim()) {
      throw new Error(`No local changes detected for '${c.args.skill}'.`);
    }

    const absolutePatchPath = await savePatch(cwd, c.args.skill, patchContent);
    const localPatch = path.relative(cwd, absolutePatchPath);

    skill.localPatch = localPatch;
    lock.skills[c.args.skill] = {
      source: skill.source,
      state: "modified",
      patchPath: localPatch
    };
    lock.generatedAt = new Date().toISOString();

    await writeManifest(cwd, manifest);
    await writeLock(cwd, lock);

    return c.ok({
      frozen: c.args.skill,
      patch: localPatch
    });
  }
};
