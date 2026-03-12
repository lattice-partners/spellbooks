import { z } from "incur";
import { logStep } from "../lib/log.js";
import { readLock, readManifest, writeLock, writeManifest } from "../lib/manifest.js";
import { readSpellbookDefinition } from "../lib/spellbooks.js";

export const castCommand = {
  description: "Install a predefined spellbook bundle of skills.",
  args: z.object({
    spellbook: z.string().describe("Spellbook name to cast.")
  }),
  async run(c: any) {
    const cwd = process.cwd();
    const manifest = await readManifest(cwd);
    const lock = await readLock(cwd);
    if (!manifest || !lock) {
      throw new Error("Missing .spellbook.json or .spellbook.lock.json. Run `spellbook init` first.");
    }

    const spellbook = await readSpellbookDefinition(cwd, c.args.spellbook);
    logStep("cast", `applying spellbook ${spellbook.name} with ${spellbook.skills.length} skills`);

    const byName = new Map(manifest.activeSkills.map((skill) => [skill.name, skill]));
    for (const skill of spellbook.skills) {
      const normalizedSkillPath = skill.skillPath.replace(/^\/+/, "");
      const source = `${skill.remote}/${normalizedSkillPath}`;
      byName.set(skill.name, {
        name: skill.name,
        source
      });

      if (!lock.skills[skill.name]) {
        lock.skills[skill.name] = {
          source,
          state: "pure"
        };
      }
    }

    manifest.activeSkills = [...byName.values()].sort((a, b) => a.name.localeCompare(b.name));
    manifest.spellbook = spellbook.name;
    lock.generatedAt = new Date().toISOString();

    await writeManifest(cwd, manifest);
    await writeLock(cwd, lock);

    return c.ok(
      {
        spellbook: spellbook.name,
        installed: spellbook.skills.map((skill) => skill.name).sort()
      },
      {
        cta: {
          commands: [
            {
              command: "bind cursor",
              description: "Bind spellbook skills into Cursor."
            },
            { command: "status", description: "Inspect skill states after spellbook install." }
          ]
        }
      }
    );
  }
};
