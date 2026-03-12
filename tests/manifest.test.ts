import { readFile } from "node:fs/promises";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  createDefaultLock,
  createDefaultManifest,
  readLock,
  readManifest,
  writeLock,
  writeManifest
} from "../src/lib/manifest.js";
import { makeWorkspaceTemp } from "./helpers.js";

describe("manifest persistence", () => {
  it("writes and reads manifest with stable defaults", async () => {
    const root = await makeWorkspaceTemp("spellbook-manifest");
    const manifest = createDefaultManifest();
    manifest.remotes.vercel = { url: "https://github.com/vercel-labs/agent-skills" };
    manifest.activeSkills.push({
      name: "react-ui-patterns",
      source: "vercel/skills/react-ui-patterns"
    });

    await writeManifest(root, manifest);
    const loaded = await readManifest(root);

    expect(loaded).not.toBeNull();
    expect(loaded?.activeSkills[0]?.name).toBe("react-ui-patterns");
  });

  it("writes and reads lockfile invariants", async () => {
    const root = await makeWorkspaceTemp("spellbook-lock");
    const lock = createDefaultLock();
    lock.remotes.vercel = {
      url: "https://github.com/vercel-labs/agent-skills",
      commit: "abc123",
      path: "imported/vercel"
    };
    lock.skills["react-ui-patterns"] = {
      source: "vercel/skills/react-ui-patterns",
      state: "pure"
    };

    await writeLock(root, lock);
    const loaded = await readLock(root);

    expect(loaded).not.toBeNull();
    expect(loaded?.remotes.vercel?.commit).toBe("abc123");

    const raw = await readFile(path.join(root, ".spellbook.lock.json"), "utf8");
    expect(raw.endsWith("\n")).toBe(true);
  });
});
