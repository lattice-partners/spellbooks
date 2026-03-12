import { describe, expect, it } from "vitest";
import { assertGitRepo, getHeadCommit, runGit } from "../src/lib/git.js";
import { makeWorkspaceTemp } from "./helpers.js";

describe("git helpers", () => {
  it("fails assertGitRepo outside a worktree", async () => {
    const root = await makeWorkspaceTemp("spellbook-git-empty");
    await expect(assertGitRepo(root)).rejects.toThrow();
  });

  it("executes git command wrappers and surfaces failures", async () => {
    const root = await makeWorkspaceTemp("spellbook-git");
    const version = await runGit(["--version"], root);
    expect(version.startsWith("git version")).toBe(true);

    await expect(getHeadCommit(root, ".")).rejects.toThrow();
  });
});
