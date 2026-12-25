import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

/**
 * These fields are labelled "(%)" while the engine expects a decimal fraction.
 * Without a 0.01 scale, a reader typing 0.5 for 0.5% was charged a 50% fee: the
 * default pension projection fell from about £311,567 to £9,564.
 */
const FRACTION_FIELDS: Record<string, string[]> = {
  "INV-001": ["fee"], "INV-003": ["r"], "INV-006": ["r"], "INV-007": ["r"],
  "INV-014": ["fee"], "INV-015": ["nominal"], "ISA-001": ["fee"],
  "PEN-001": ["fee"], "PEN-002": ["fee"],
  "PRO-016": ["vacancy"], "PRO-018": ["vacancy"], "PRO-019": ["vacancy", "growth"]
};

test("percentage fields convert what the reader types into the engine's units", () => {
  const source = fs.readFileSync(
    path.join(process.cwd(), "apps/web/src/components/calculators/fieldMappings.ts"), "utf8"
  );
  for (const [id, names] of Object.entries(FRACTION_FIELDS)) {
    const start = source.indexOf(`"${id}": [`);
    assert.ok(start >= 0, `${id} has no field definitions`);
    const block = source.slice(start, source.indexOf("\n  ],", start));
    for (const name of names) {
      const line = block.split("\n").find((l) => l.includes(`name: "${name}"`));
      assert.ok(line, `${id}.${name} is missing`);
      assert.match(line, /scale: 0\.01/, `${id}.${name} is a percentage without a scale`);
    }
  }
});
