#!/usr/bin/env node
/** Write placeholder chapter stubs for Book 3 Soft drafts organization */
const { mkdirSync, writeFileSync, existsSync } = require("fs");
const { join } = require("path");

const sof = JSON.parse(
  require("fs").readFileSync(
    join(__dirname, "../content/planning/snowflake/sof/overview.json"),
    "utf8",
  ),
);

const actsDir = join(__dirname, "../content/manuscripts/sof/acts");
mkdirSync(actsDir, { recursive: true });

for (const act of sof.acts) {
  const lines = [
    `# ${act.title}`,
    "",
    `Book 3 · Stone of Fire · ${act.id}`,
    "",
    "| Chapter | Title | Status | Words |",
    "| --- | --- | --- | --- |",
  ];
  for (const ch of act.chapters) {
    lines.push(
      `| ${ch.id} | ${ch.title} | ${ch.status} | ${ch.words} |`,
    );
    const draftPath = join(
      __dirname,
      "../content/manuscripts/sof/drafts",
      `${ch.id}-${ch.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}.md`,
    );
    if (!existsSync(draftPath) && ch.id !== "c04") {
      writeFileSync(
        draftPath,
        `# ${ch.title}\n\n> Status: ${ch.status}. Seed stub — replace from Prism/Drive.\n\n## Purpose\n(Pull from Studio Book 3 outline.)\n\n## Draft\n\n_[awaiting manuscript]_\n`,
      );
    }
  }
  writeFileSync(join(actsDir, `${act.id}.md`), lines.join("\n") + "\n");
}

console.log("Book 3 act/chapter stubs organized under manuscripts/sof/");
