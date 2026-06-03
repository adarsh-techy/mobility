/**
 * Patches metro's package.json to expose internal paths that @expo/cli imports.
 * Metro added a strict "exports" map that blocked these imports. This runs
 * automatically after every npm install via the "postinstall" script.
 */
const fs = require("fs");
const path = require("path");

const metroPkgPath = path.join(__dirname, "..", "node_modules", "metro", "package.json");

if (!fs.existsSync(metroPkgPath)) {
  console.log("[patch-metro] metro/package.json not found, skipping.");
  process.exit(0);
}

const pkg = JSON.parse(fs.readFileSync(metroPkgPath, "utf8"));

if (!pkg.exports) {
  console.log("[patch-metro] metro has no exports field, nothing to patch.");
  process.exit(0);
}

const MISSING_EXPORTS = [
  "./src/lib/TerminalReporter",
  "./src/lib/formatBundlingError",
  "./src/lib/logToConsole",
  "./src/lib/isResolvedDependency",
  "./src/Server",
  "./src/DeltaBundler",
];

let patched = false;
for (const key of MISSING_EXPORTS) {
  if (!pkg.exports[key]) {
    // Map to the .js file
    pkg.exports[key] = key + ".js";
    patched = true;
  }
}

if (patched) {
  fs.writeFileSync(metroPkgPath, JSON.stringify(pkg, null, 2) + "\n");
  console.log("[patch-metro] Patched metro/package.json exports.");
} else {
  console.log("[patch-metro] No patches needed.");
}
