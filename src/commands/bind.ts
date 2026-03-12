import { z } from "incur";
import { bindClaude, bindFilesystemTool } from "../lib/bindings.js";
import { logStep } from "../lib/log.js";
import { readLock, readManifest } from "../lib/manifest.js";

export const bindCommand = {
  description: "Bind active skills into a target tool.",
  args: z.object({
    tool: z.enum(["cursor", "claude", "codex"]).describe("Target tool.")
  }),
  options: z.object({
    copy: z.boolean().optional().describe("Use copy mode instead of symlinks.")
  }),
  async run(c: any) {
    const cwd = process.cwd();
    const manifest = await readManifest(cwd);
    const lock = await readLock(cwd);
    if (!manifest || !lock) {
      throw new Error("Missing .spellbook.json or .spellbook.lock.json. Run `spellbook init` first.");
    }

    logStep("bind", `binding ${manifest.activeSkills.length} skills to ${c.args.tool}`);
    if (c.args.tool === "claude") {
      const result = await bindClaude({
        rootDir: cwd,
        manifest
      });
      return c.ok(
        {
          tool: c.args.tool,
          bound: result.count,
          file: result.file
        },
        {
          cta: {
            commands: [{ command: "status", description: "Verify skill states and bindings." }]
          }
        }
      );
    }

    const result = await bindFilesystemTool({
      tool: c.args.tool,
      rootDir: cwd,
      manifest,
      lock,
      copyMode: Boolean(c.options.copy)
    });

    return c.ok(
      {
        tool: c.args.tool,
        mode: c.options.copy ? "copy" : "symlink",
        bound: result.bound,
        targetDir: result.targetDir,
        unresolvedSources: result.unresolvedSources
      },
      {
        cta: {
          commands: [{ command: "status", description: "Verify skill states and bindings." }]
        }
      }
    );
  }
};
