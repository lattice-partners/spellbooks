import { z } from "zod";

/**
 * Canonical schema for user-authored spellbook configuration.
 * This file captures intent (what should be tracked and activated).
 */
export const spellbookManifestSchema = z.object({
  version: z.string().default("1.0.0"),
  remotes: z
    .record(
      z.string(),
      z.object({
        url: z.string(),
        branch: z.string().optional()
      })
    )
    .default({}),
  activeSkills: z
    .array(
      z.object({
        name: z.string(),
        source: z.string(),
        localPatch: z.string().optional()
      })
    )
    .default([]),
  handmade: z.array(z.string()).default([]),
  spellbook: z.string().optional()
});

/**
 * Lockfile schema for deterministic installs.
 * This file captures resolved commit SHAs and concrete source paths.
 */
export const spellbookLockSchema = z.object({
  version: z.string().default("1.0.0"),
  generatedAt: z.string().default(() => new Date().toISOString()),
  remotes: z
    .record(
      z.string(),
      z.object({
        url: z.string(),
        commit: z.string(),
        path: z.string()
      })
    )
    .default({}),
  skills: z
    .record(
      z.string(),
      z.object({
        source: z.string(),
        state: z.enum(["pure", "modified", "ejected"]),
        patchPath: z.string().optional()
      })
    )
    .default({})
});

export type SpellbookManifest = z.infer<typeof spellbookManifestSchema>;
export type SpellbookLock = z.infer<typeof spellbookLockSchema>;
export type SpellState = "pure" | "modified" | "ejected";
