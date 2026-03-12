import { z } from "incur";
import { cp, mkdir } from "node:fs/promises";
import path from "node:path";
import { logStep } from "../lib/log.js";
import { readLock, readManifest, writeLock, writeManifest } from "../lib/manifest.js";
import { getActiveSkill, resolveActiveSkillPath } from "../lib/skills.js";

export const ejectCommand = {
  description: "Eject a skill to handmade and stop upstream tracking.",
  args: z.object({
    skill: z.string().describe("Skill name to eject.")
  }),
  async run(c: any) {
    const cwd = process.cwd();
    const manifest = await readManifest(cwd);
    const lock = await readLock(cwd);
    if (!manifest || !lock) {
      throw new Error("Missing .spellbook.json or .spellbook.lock.json. Run `spellbook init` first.");
    }

    const skill = getActiveSkill(manifest, c.args.skill);
    const sourceDir = resolveActiveSkillPath(cwd, lock, skill);
    const relativeTarget = path.join("handmade", c.args.skill);
    const targetDir = path.join(cwd, relativeTarget);

    logStep("eject", `copying ${sourceDir} -> ${targetDir}`);
    await mkdir(path.dirname(targetDir), { recursive: true });
    await cp(sourceDir, targetDir, { recursive: true });

    skill.source = relativeTarget;
    manifest.handmade = [...new Set([...manifest.handmade, c.args.skill])].sort();

    lock.skills[c.args.skill] = {
      source: relativeTarget,
      state: "ejected"
    };
    lock.generatedAt = new Date().toISOString();

    await writeManifest(cwd, manifest);
    await writeLock(cwd, lock);

    return c.ok({
      ejected: c.args.skill,
      location: relativeTarget
    });
  }
};
