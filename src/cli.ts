#!/usr/bin/env node
import { Cli } from "incur";
import { addCommand } from "./commands/add.js";
import { bindCommand } from "./commands/bind.js";
import { castCommand } from "./commands/cast.js";
import { ejectCommand } from "./commands/eject.js";
import { freezeCommand } from "./commands/freeze.js";
import { initCommand } from "./commands/init.js";
import { resetCommand } from "./commands/reset.js";
import { statusCommand } from "./commands/status.js";
import { syncCommand } from "./commands/sync.js";

const cli = Cli.create("spellbook", {
  description: "Manage declarative AI agent skill configurations."
})
  .command("init", initCommand)
  .command("add", addCommand)
  .command("bind", bindCommand)
  .command("status", statusCommand)
  .command("sync", syncCommand)
  .command("freeze", freezeCommand)
  .command("reset", resetCommand)
  .command("eject", ejectCommand)
  .command("cast", castCommand);

cli.serve();
