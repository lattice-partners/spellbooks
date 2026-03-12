import { mkdir, mkdtemp } from "node:fs/promises";
import path from "node:path";

/**
 * Create an isolated temporary directory within the workspace.
 * This avoids sandbox restrictions on system temp locations.
 */
export async function makeWorkspaceTemp(prefix: string): Promise<string> {
  const base = path.join(process.cwd(), ".tmp-tests");
  await mkdir(base, { recursive: true });
  return mkdtemp(path.join(base, `${prefix}-`));
}
