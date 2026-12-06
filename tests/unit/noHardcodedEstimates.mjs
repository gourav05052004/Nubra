import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const TARGET_DIRS = [
  path.join(ROOT, "src", "components"),
  path.join(ROOT, "src", "pages"),
];

function collectFiles(dir) {
  const results = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...collectFiles(full));
    } else if (entry.name.endsWith(".tsx")) {
      results.push(full);
    }
  }
  return results;
}

const files = TARGET_DIRS.flatMap(collectFiles);
assert.ok(files.length > 0, "Expected component/page files to scan");

const violations = [];

for (const file of files) {
  const rel = path.relative(ROOT, file);
  const content = fs.readFileSync(file, "utf8");
  const lines = content.split("\n");

  lines.forEach((line, idx) => {
    // Allow ₹0 (idle shares baseline / platform fee placeholder)
    const rupeeMatches = [...line.matchAll(/₹\s*[1-9][\d,]*/g)];
    if (rupeeMatches.length > 0) {
      violations.push(
        `${rel}:${idx + 1}: hardcoded rupee estimate (${rupeeMatches
          .map((m) => m[0])
          .join(", ")})`
      );
    }

    if (line.includes("[VERIFY")) {
      violations.push(`${rel}:${idx + 1}: inline [VERIFY] found in UI`);
    }
    if (
      line.includes("[wordmark placeholder]") ||
      line.includes("NUBRA [placeholder]")
    ) {
      violations.push(`${rel}:${idx + 1}: raw wordmark placeholder found`);
    }
  });
}

assert.deepEqual(
  violations,
  [],
  `Hardcoded estimates or raw placeholders found:\n${violations.join("\n")}`
);

console.log(`PASS: Scanned ${files.length} UI files — 0 hardcoded estimates, 0 raw [VERIFY]/wordmark placeholders.`);
