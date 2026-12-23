const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

function walk(dir, errors) {
  if (!fs.existsSync(dir)) return;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory() && entry.name !== "node_modules") walk(full, errors);
    if (entry.isFile() && (entry.name.endsWith(".js") || entry.name === "ecosystem.config.js")) {
      try { new vm.Script(fs.readFileSync(full, "utf8"), { filename: full }); }
      catch (error) { errors.push(`${full}: ${error.message}`); }
    }
  }
}
const errors = [];
walk(process.cwd(), errors);
if (errors.length) {
  console.error(errors.join("\n"));
  process.exit(1);
}
console.log("JavaScript syntax check passed.");
