/** Exact rational arithmetic for the fraction calculator and its worked solution. */
export function parseFraction(value: unknown): [number, number] {
  const match = typeof value === "string" && /^\s*([+-]?\d+)\s*(?:\/\s*([+-]?\d+)\s*)?$/.exec(value);
  if (!match) throw new Error("Enter a whole number or a fraction such as 3/4.");
  const num = Number(match[1]);
  const den = Number(match[2] ?? 1);
  if (!Number.isSafeInteger(num) || !Number.isSafeInteger(den)) {
    throw new Error("Use whole numbers within the supported integer range.");
  }
  if (den === 0) throw new Error("Denominator cannot be zero");
  return den < 0 ? [-num, -den] : [num, den];
}

function gcd(a: bigint, b: bigint): bigint {
  a = a < BigInt(0) ? -a : a;
  b = b < BigInt(0) ? -b : b;
  while (b !== BigInt(0)) [a, b] = [b, a % b];
  return a;
}

export function fractionCalculation(inputs: Record<string, unknown>) {
  const [a, b] = parseFraction(inputs.a).map(BigInt);
  const [c, d] = parseFraction(inputs.b).map(BigInt);
  const steps: string[] = [];
  let numerator: bigint;
  let denominator: bigint;
  switch (inputs.op) {
    case "+":
    case "-": {
      const common = (b / gcd(b, d)) * d;
      const left = a * (common / b);
      const right = c * (common / d);
      numerator = inputs.op === "+" ? left + right : left - right;
      denominator = common;
      steps.push(`Use the common denominator ${common}: ${a}/${b} becomes ${left}/${common}, and ${c}/${d} becomes ${right}/${common}.`);
      steps.push(`${inputs.op === "+" ? "Add" : "Subtract"} the numerators: (${left} ${inputs.op} ${right})/${common} = ${numerator}/${denominator}.`);
      break;
    }
    case "*":
      numerator = a * c;
      denominator = b * d;
      steps.push(`Multiply the numerators and denominators: (${a} × ${c})/(${b} × ${d}) = ${numerator}/${denominator}.`);
      break;
    case "/":
      if (c === BigInt(0)) throw new Error("Divide by zero");
      numerator = a * d;
      denominator = b * c;
      steps.push(`Invert the second fraction and multiply: ${a}/${b} × ${d}/${c} = ${numerator}/${denominator}.`);
      break;
    default:
      throw new Error("Unknown operator");
  }
  if (denominator < BigInt(0)) {
    numerator = -numerator;
    denominator = -denominator;
  }
  const divisor = gcd(numerator, denominator);
  numerator /= divisor;
  denominator /= divisor;
  const fraction = denominator === BigInt(1) ? String(numerator) : `${numerator}/${denominator}`;
  const decimal = Number((Number(numerator) / Number(denominator)).toFixed(8));
  steps.push(divisor === BigInt(1) ? `Simplified result: ${fraction}.` : `Divide numerator and denominator by ${divisor}: ${fraction}.`);
  steps.push(`Decimal (rounded to 8 places if needed): ${decimal}.`);
  return { fraction, decimal, steps };
}

export function fractionCalculator(inputs: Record<string, unknown>) {
  const { fraction, decimal } = fractionCalculation(inputs);
  return { fraction, decimal };
}
