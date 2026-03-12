import { z } from "incur";
import path from "node:path";
import { addSubmodule, assertGitRepo, checkoutCommit, getHeadCommit } from "../lib/git.js";
import { logStep } from "../lib/log.js";
import {
  createDefaultLock,
  createDefaultManifest,
  ensureSpellbookDirectories,
  readLock,
  readManifest,
  writeLock,
  writeManifest
} from "../lib/manifest.js";
import { deriveRemoteAlias } from "../lib/remotes.js";

export const addCommand = {
  description: "Add a skill source remote to the spellbook.",
  args: z.object({
    url: z.string().describe("Git repository URL.")
  }),
  options: z.object({
    name: z.string().optional().describe("Optional alias for the remote."),
    commit: z.string().optional().describe("Optional commit SHA to pin.")
  }),
  async run(c: any) {
    const cwd = process.cwd();
    logStep("add", `validating git repository: ${cwd}`);
    await assertGitRepo(cwd);
    await ensureSpellbookDirectories(cwd);

    const alias = c.options.name ?? deriveRemoteAlias(c.args.url);
    const relativePath = path.posix.join("imported", alias);

    logStep("add", `adding submodule ${alias} from ${c.args.url}`);
    await addSubmodule({
      cwd,
      url: c.args.url,
      relativePath
    });

    if (c.options.commit) {
      logStep("add", `checking out commit ${c.options.commit}`);
      await checkoutCommit({
        cwd,
        relativePath,
        commit: c.options.commit
      });
    }

    const manifest = (await readManifest(cwd)) ?? createDefaultManifest();
    const lock = (await readLock(cwd)) ?? createDefaultLock();
    const commit = await getHeadCommit(cwd, relativePath);

    manifest.remotes[alias] = {
      url: c.args.url
    };

    lock.remotes[alias] = {
      url: c.args.url,
      commit,
      path: relativePath
    };
    lock.generatedAt = new Date().toISOString();

    await writeManifest(cwd, manifest);
    await writeLock(cwd, lock);

    logStep("add", `remote ${alias} added at ${commit}`);
    return c.ok(
      {
        added: alias,
        path: relativePath,
        commit
      },
      {
        cta: {
          commands: [
            { command: "bind cursor", description: "Bind skills into Cursor." },
            { command: "bind claude", description: "Bind skills into Claude Code." },
            { command: "status", description: "Inspect current spellbook state." }
          ]
        }
      }
    );
  }
};
