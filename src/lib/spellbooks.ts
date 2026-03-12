import { readFile } from "node:fs/promises";
import path from "node:path";
import { z } from "zod";

const spellbookDefinitionSchema = z.object({
  name: z.string(),
  description: z.string().optional(),
  skills: z.array(
    z.object({
      name: z.string(),
      remote: z.string(),
      skillPath: z.string()
    })
  )
});

export type SpellbookDefinition = z.infer<typeof spellbookDefinitionSchema>;

/**
 * Load and validate a local spellbook definition.
 */
export async function readSpellbookDefinition(
  rootDir: string,
  spellbookName: string
): Promise<SpellbookDefinition> {
  const spellbookPath = path.join(rootDir, "spellbooks", `${spellbookName}.json`);
  const raw = await readFile(spellbookPath, "utf8");
  return spellbookDefinitionSchema.parse(JSON.parse(raw));
}
