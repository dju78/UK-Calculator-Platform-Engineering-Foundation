import { test } from "node:test";
import assert from "node:assert/strict";
import { fractionCalculator, fractionCalculation, parseFraction } from "../packages/calculation-engine/src/math/fractions.js";
import { nextShift, readShiftRows, validateShiftRows, formatShiftRows } from "../apps/web/src/components/calculators/shiftRows.js";
import { PRIORITY_SEO_METADATA } from "../apps/web/src/lib/calculator-seo-metadata.js";
import { PRIORITY_FALLBACK_CONTENT } from "../apps/web/src/lib/calculator-fallback-content.js";

test("fraction operations produce exact simplified results and matching explanation", () => {
  const cases = [
    ["1/2", "1/3", "+", "5/6", 0.83333333],
    ["3/4", "1/8", "-", "5/8", 0.625],
    ["2/3", "3/5", "*", "2/5", 0.4],
    ["3/4", "2/5", "/", "15/8", 1.875],
    ["-1/2", "1/4", "+", "-1/4", -0.25],
    ["1/-2", "1/2", "+", "0", 0],
    ["2", "3/4", "-", "5/4", 1.25],
  ] as const;
  for (const [a, b, op, fraction, decimal] of cases) {
    assert.deepEqual(fractionCalculator({ a, b, op }), { fraction, decimal });
    const detail = fractionCalculation({ a, b, op });
    assert.ok(detail.steps.some(step => step.endsWith(fraction + ".")));
  }
  assert.match(fractionCalculation({ a: "1/2", b: "1/3", op: "+" }).steps[0], /common denominator 6/);
});

test("fraction validation rejects malformed or undefined arithmetic", () => {
  for (const invalid of ["", "1.5", "1/2/3", "abc", "3cats", "1/4.5", "9007199254740992/3"]) {
    assert.throws(() => parseFraction(invalid));
  }
  assert.throws(() => parseFraction("1/0"), /Denominator cannot be zero/);
  assert.throws(() => fractionCalculator({ a: "1/2", b: "0", op: "/" }), /Divide by zero/);
  assert.throws(() => fractionCalculator({ a: "1/2", b: "1/3", op: "%" }), /Unknown operator/);
});

test("fraction intermediate arithmetic remains exact for large safe-integer operands", () => {
  assert.equal(fractionCalculator({ a: "9007199254740991/2", b: "9007199254740991/3", op: "*" }).fraction, "81129638414606663681390495662081/6");
});

test("time card rows preserve the existing engine contract and friendly exports", () => {
  const rows = readShiftRows('[{"day":"Monday","start":"22:00","end":"06:00","break_minutes":45}]');
  assert.deepEqual(validateShiftRows(rows), [{ day: "Monday", start: "22:00", end: "06:00", break_minutes: 45 }]);
  assert.equal(nextShift(rows)?.day, "Tuesday");
  assert.match(formatShiftRows(JSON.stringify(rows)), /Monday: 22:00–06:00 \(45 min unpaid break\)/);
  assert.deepEqual(readShiftRows("not JSON"), []);
  assert.deepEqual(readShiftRows("[null]"), []);
});

test("time card rejects duplicate days, invalid times and excess breaks", () => {
  const row = { day: "Monday", start: "09:00", end: "10:00", break_minutes: 30 } as const;
  assert.throws(() => validateShiftRows([]), /one and seven/);
  assert.throws(() => validateShiftRows([row, row]), /different day/);
  assert.throws(() => validateShiftRows([{ ...row, start: "24:00" }]), /valid start/);
  assert.throws(() => validateShiftRows([{ ...row, break_minutes: 61 }]), /longer than the shift/);
  assert.throws(() => validateShiftRows([{ ...row, break_minutes: -1 }]), /non-negative/);
  assert.throws(() => validateShiftRows([{ ...row, break_minutes: "" }]), /non-negative/);
});

test("target pages retain site branding and use accurate distinct metadata", () => {
  const entries = ["DAT-009", "MAT-006", "FIN-002"].map(id => PRIORITY_SEO_METADATA[id]);
  assert.equal(new Set(entries.map(e => e.title)).size, 3);
  for (const entry of entries) {
    assert.ok(entry.title.includes("UK Calculator Platform"));
    assert.ok(entry.title.length <= 70, entry.title);
    assert.ok(entry.description.length >= 110 && entry.description.length <= 165, entry.description);
  }
  assert.match(entries[2].description, /interest rate/);
  assert.doesNotMatch(entries[2].description, /representative APRs/);
  assert.equal(PRIORITY_FALLBACK_CONTENT["MAT-006"].workedExample.outputs[0].value, "5/6");
  assert.equal(PRIORITY_FALLBACK_CONTENT["DAT-009"].workedExample.outputs.find(o => o.key === "total_pay")?.value, 768.75);
});
