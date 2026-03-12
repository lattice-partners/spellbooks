import { lstat, mkdir, readlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { bindFilesystemTool } from "../src/lib/bindings.js";
import type { SpellbookLock, SpellbookManifest } from "../src/types/manifest.js";
import { makeWorkspaceTemp } from "./helpers.js";

function buildFixture(): { manifest: SpellbookManifest; lock: SpellbookLock } {
  return {
    manifest: {
      version: "1.0.0",
      remotes: {},
      activeSkills: [{ name: "demo-skill", source: "handmade/demo-skill" }],
      handmade: ["demo-skill"]
    },
    lock: {
      version: "1.0.0",
      generatedAt: new Date().toISOString(),
      remotes: {},
      skills: {
        "demo-skill": { source: "handmade/demo-skill", state: "pure" }
      }
    }
  };
}

describe("bindings", () => {
  it("creates relative symlink for cursor mode", async () => {
    const root = await makeWorkspaceTemp("spellbook-bind");
    const skillDir = path.join(root, "handmade", "demo-skill");
    await mkdir(skillDir, { recursive: true });
    await writeFile(path.join(skillDir, "SKILL.md"), "---\nname: demo-skill\n---\n", "utf8");

    const { manifest, lock } = buildFixture();
    const result = await bindFilesystemTool({
      tool: "cursor",
      rootDir: root,
      manifest,
      lock,
      copyMode: false,
      targetDirOverride: path.join(root, "cursor-skills")
    });

    const linkPath = path.join(result.targetDir, "demo-skill");
    const stat = await lstat(linkPath);
    expect(stat.isSymbolicLink()).toBe(true);

    const target = await readlink(linkPath);
    expect(path.isAbsolute(target)).toBe(false);
  });

  it("copies files when copy mode is enabled", async () => {
    const root = await makeWorkspaceTemp("spellbook-bind-copy");
    const skillDir = path.join(root, "handmade", "demo-skill");
    await mkdir(skillDir, { recursive: true });
    await writeFile(path.join(skillDir, "SKILL.md"), "---\nname: demo-skill\n---\n", "utf8");

    const { manifest, lock } = buildFixture();
    const result = await bindFilesystemTool({
      tool: "cursor",
      rootDir: root,
      manifest,
      lock,
      copyMode: true,
      targetDirOverride: path.join(root, "cursor-skills")
    });

    const copiedPath = path.join(result.targetDir, "demo-skill", "SKILL.md");
    const stat = await lstat(copiedPath);
    expect(stat.isFile()).toBe(true);
  });
});
