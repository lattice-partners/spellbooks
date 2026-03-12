import { z } from "incur";
import {
  createDefaultLock,
  createDefaultManifest,
  ensureSpellbookDirectories,
  readLock,
  readManifest,
  writeLock,
  writeManifest
} from "../lib/manifest.js";
import { logStep } from "../lib/log.js";

export const initCommand = {
  description: "Initialize a spell book in the current directory.",
  options: z.object({
    force: z.boolean().optional().describe("Overwrite existing spellbook files.")
  }),
  async run(c: any) {
    const cwd = process.cwd();
    logStep("init", `starting in ${cwd}`);
    await ensureSpellbookDirectories(cwd);

    const existingManifest = await readManifest(cwd);
    const existingLock = await readLock(cwd);
    const shouldOverwrite = Boolean(c.options.force);

    if (!existingManifest || shouldOverwrite) {
      await writeManifest(cwd, existingManifest ?? createDefaultManifest());
    }

    if (!existingLock || shouldOverwrite) {
      await writeLock(cwd, existingLock ?? createDefaultLock());
    }

    logStep("init", "completed");
    return c.ok(
      {
        created: {
          manifest: ".spellbook.json",
          lock: ".spellbook.lock.json",
          patches: ".spellbook/patches"
        },
        overwritten: shouldOverwrite
      },
      {
        cta: {
          commands: [
            { command: "add <url>", description: "Add your first skill source." },
            { command: "status", description: "Check current spellbook state." }
          ]
        }
      }
    );
  }
};
