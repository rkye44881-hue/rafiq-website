// Rebuilds manual.js from content/assistant/manual-ar.txt (Pages Functions cannot read files at runtime).
const fs = require("fs"), path = require("path");
const src = path.join(__dirname, "../../content/assistant/manual-ar.txt");
fs.writeFileSync(path.join(__dirname, "manual.js"),
  "// Generated from content/assistant/manual-ar.txt (the owner's AI employee manual). Edit the .txt, then run: node functions/_lib/make-manual.js\nexport default " + JSON.stringify(fs.readFileSync(src, "utf8")) + ";\n");
