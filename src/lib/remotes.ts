/**
 * Derive a stable alias from a git URL.
 */
export function deriveRemoteAlias(url: string): string {
  const cleaned = url.replace(/\/+$/, "");
  const lastSegment = cleaned.split("/").at(-1) ?? "remote";
  return lastSegment.replace(/\.git$/, "").replace(/[^a-zA-Z0-9-_]/g, "-");
}
