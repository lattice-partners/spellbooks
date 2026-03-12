import { execFile } from "node:child_process";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);

/**
 * Run a git command and return stdout.
 */
export async function runGit(args: string[], cwd: string): Promise<string> {
  const { stdout } = await execFileAsync("git", args, { cwd });
  return stdout.trim();
}

/**
 * Ensure the provided directory is inside a git worktree.
 */
export async function assertGitRepo(cwd: string): Promise<void> {
  try {
    const output = await runGit(["rev-parse", "--is-inside-work-tree"], cwd);
    if (output !== "true") throw new Error("Not inside a git worktree.");
  } catch {
    throw new Error("spellbook requires a git repository for submodule operations.");
  }
}

/**
 * Add a submodule path, or no-op if it already exists.
 */
export async function addSubmodule(params: {
  cwd: string;
  url: string;
  relativePath: string;
}): Promise<void> {
  await runGit(["submodule", "add", params.url, params.relativePath], params.cwd);
}

/**
 * Return the current commit SHA for the given submodule path.
 */
export async function getHeadCommit(cwd: string, relativePath: string): Promise<string> {
  return runGit(["-C", relativePath, "rev-parse", "HEAD"], cwd);
}

/**
 * Checkout a specific commit inside a submodule path.
 */
export async function checkoutCommit(params: {
  cwd: string;
  relativePath: string;
  commit: string;
}): Promise<void> {
  await runGit(["-C", params.relativePath, "checkout", params.commit], params.cwd);
}

/**
 * Update a submodule to its remote-tracked HEAD.
 */
export async function updateSubmoduleRemote(cwd: string, relativePath: string): Promise<void> {
  await runGit(["submodule", "update", "--remote", "--", relativePath], cwd);
}

/**
 * Discard local edits in a git directory.
 */
export async function restoreDirectory(cwd: string): Promise<void> {
  await runGit(["-C", cwd, "checkout", "--", "."], cwd);
}
