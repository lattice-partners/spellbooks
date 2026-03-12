import { logStep } from "../lib/log.js";
import { readLock, readManifest } from "../lib/manifest.js";

export const statusCommand = {
  description: "Show spellbook status and skill states.",
  async run(c: any) {
    const cwd = process.cwd();
    const manifest = await readManifest(cwd);
    const lock = await readLock(cwd);
    if (!manifest || !lock) {
      throw new Error("No spellbook state found. Run `spellbook init` first.");
    }

    const pure: string[] = [];
    const modified: string[] = [];
    const ejected: string[] = [];

    for (const skill of manifest.activeSkills) {
      const state = lock.skills[skill.name]?.state ?? "pure";
      if (state === "modified") modified.push(skill.name);
      else if (state === "ejected") ejected.push(skill.name);
      else pure.push(skill.name);
    }

    pure.sort();
    modified.sort();
    ejected.sort();

    logStep("status", `pure=${pure.length} modified=${modified.length} ejected=${ejected.length}`);
    return c.ok({
      remotes: Object.keys(lock.remotes).sort(),
      pure,
      modified,
      ejected
    });
  }
};
