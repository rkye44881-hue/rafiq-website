// Rebuilds manual.js and conversations.js from content/assistant/ (Pages Functions cannot read files at runtime).
// Edit the .txt / .md files, then run: node functions/_lib/make-manual.js
const fs = require("fs"), path = require("path");
const dir = path.join(__dirname, "../../content/assistant");
function build(src, out, what) {
  fs.writeFileSync(path.join(__dirname, out),
    `// Generated from content/assistant/${src} (${what}). Edit the source file, then run: node functions/_lib/make-manual.js\nexport default ` +
    JSON.stringify(fs.readFileSync(path.join(dir, src), "utf8")) + ";\n");
}
build("manual-ar.txt", "manual.js", "the owner's AI employee manual");
build("conversations-en.md", "conversations.js", "rules and cases from the owner's real customer chats");
