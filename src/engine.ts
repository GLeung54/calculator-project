import Decimal from "decimal.js";

// Retain guard digits across the supported 199-decade input span and leave
// headroom under decimal.js's precision limit for logarithms and powers.
const WorkingDecimal = Decimal.clone({
  precision: 256,
  rounding: Decimal.ROUND_HALF_EVEN,
  toExpNeg: -20,
  toExpPos: 16,
});

const limits = {
  length: 512,
  operations: 20,
  nesting: 10,
  powerNesting: 2,
} as const;
const significantDigits = 16;
const minimumMagnitude = new WorkingDecimal("1e-99");
const maximumMagnitude = new WorkingDecimal("1e100");

export type CarriedOperand = {
  start: number;
  end: number;
  value: Decimal;
  source?: string;
};

export type Expression = { text: string; carried?: readonly CarriedOperand[] };

type ErrorCode =
  | "syntax"
  | "divisionByZero"
  | "length"
  | "operations"
  | "nesting"
  | "powerNesting"
  | "inputRange"
  | "range"
  | "precision"
  | "powerDomain"
  | "rootDomain"
  | "rootIndex";

const errorMessages: Record<ErrorCode, string> = {
  syntax: "Invalid expression. Check the numbers, operators, and parentheses.",
  divisionByZero: "Cannot divide by zero. Change the divisor and try again.",
  length: "Use at most 512 characters in an expression.",
  operations: "Use at most 20 operations in an expression.",
  nesting: "Use at most 10 levels of nested parentheses or root calls.",
  powerNesting:
    "Use at most 2 nested power levels. Evaluate an inner power separately, then use its result.",
  inputRange:
    "Input is out of range. Use zero or a magnitude from 1e−99 up to, but below, 1e100.",
  range:
    "Result is out of range. Use zero or a magnitude from 1e−99 up to, but below, 1e100.",
  precision: "Use at most 16 significant digits in each number.",
  powerDomain:
    "Power is outside the real-number domain. Use a positive exponent for zero and an integer exponent for a negative base.",
  rootDomain:
    "Root is outside the real-number domain. Use an odd index for a negative radicand.",
  rootIndex: "Use a whole-number root index of at least 2.",
};

class CalculationError extends Error {
  constructor(readonly code: ErrorCode) {
    super(errorMessages[code]);
  }
}

type Operator = "+" | "-" | "*" | "/" | "^";
type Node =
  | { kind: "number"; value: Decimal }
  | { kind: "negate"; operand: Node }
  | { kind: "binary"; operator: Operator; left: Node; right: Node }
  | { kind: "root"; index: Node; radicand: Node };

const normalizeOperator = (character: string) =>
  ({ "−": "-", "×": "*", "÷": "/" })[character] ?? character;

class Parser {
  private position = 0;
  private operations = 0;
  private nesting = 0;
  private carriedIndex = 0;

  constructor(
    private readonly expression: Expression,
    private readonly editing = false,
  ) {}

  parse(operandOnly = false): Node {
    const node = operandOnly ? this.signedOperand() : this.sum();
    if (this.peek() !== "") throw new CalculationError("syntax");
    return node;
  }

  private peek(): string {
    const { text } = this.expression;
    while (/\s/.test(text[this.position] ?? "")) this.position++;
    return normalizeOperator(text[this.position] ?? "");
  }

  private consumeOperator(length = 1): void {
    if (!this.editing && ++this.operations > limits.operations)
      throw new CalculationError("operations");
    this.position += length;
  }

  private expect(character: string): void {
    if (this.editing && this.peek() === "") return;
    if (this.peek() !== character) throw new CalculationError("syntax");
    this.position++;
  }

  private openGroup(): void {
    this.expect("(");
    if (!this.editing && ++this.nesting > limits.nesting)
      throw new CalculationError("nesting");
  }

  private closeGroup(): void {
    this.expect(")");
    if (!this.editing) this.nesting--;
  }

  private sum(): Node {
    return this.chain(() => this.product(), "+", "-");
  }

  private product(): Node {
    return this.chain(() => this.signedOperand(), "*", "/");
  }

  private chain(operand: () => Node, first: Operator, second: Operator): Node {
    let left = operand();
    let operator = this.peek();
    while (operator === first || operator === second) {
      this.consumeOperator();
      left = { kind: "binary", operator, left, right: operand() };
      operator = this.peek();
    }
    return left;
  }

  private signedOperand(): Node {
    const character = this.peek();
    if (
      this.expression.carried?.[this.carriedIndex]?.start !== this.position &&
      (character === "+" || character === "-")
    ) {
      this.consumeOperator();
      const operand = this.signedOperand();
      return character === "-" ? { kind: "negate", operand } : operand;
    }
    return this.power();
  }

  private power(): Node {
    const left = this.primary();
    if (this.peek() !== "^") return left;
    this.consumeOperator();
    return { kind: "binary", operator: "^", left, right: this.signedOperand() };
  }

  private primary(): Node {
    const character = this.peek();
    const { text } = this.expression;
    const carried = this.expression.carried?.[this.carriedIndex];
    if (carried?.start === this.position) {
      this.position = carried.end;
      this.carriedIndex++;
      return { kind: "number", value: carried.value };
    }
    if (character === "(") {
      this.openGroup();
      const node = this.sum();
      this.closeGroup();
      return node;
    }
    if (text.slice(this.position, this.position + 4).toLowerCase() === "root") {
      this.consumeOperator("root".length);
      this.openGroup();
      const radicand = this.sum();
      this.expect(",");
      const index = this.sum();
      this.closeGroup();
      return { kind: "root", index, radicand };
    }

    const end =
      carried && carried.start > this.position ? carried.start : undefined;
    const remaining = text.slice(this.position, end);
    if (this.editing) {
      // Treat empty operands and unfinished literals as placeholders so a
      // power can be checked before its exponent has been entered.
      const draft =
        /^(?:(?:\d+(?:\.\d*)?|\.\d*)(?:e[+−-]?\d*)?|r(?:o(?:o)?)?(?![a-z]))/i.exec(
          remaining,
        );
      this.position += draft?.[0].length ?? 0;
      return { kind: "number", value: new WorkingDecimal(0) };
    }
    const match = /^(\d+(?:\.\d*)?|\.\d+)(?:e[+−-]?\d+)?/i.exec(remaining);
    if (!match) throw new CalculationError("syntax");
    const [literal, significand] = match;
    this.position += literal.length;
    return { kind: "number", value: parseNumber(literal, significand) };
  }
}

export function isSingleOperand(text: string): boolean {
  if (!/[\d.)]$/.test(text) || text.length > limits.length) return false;
  try {
    new Parser({ text }, true).parse(true);
    return true;
  } catch (error) {
    if (!(error instanceof CalculationError)) throw error;
    return false;
  }
}

function inRange(value: Decimal): boolean {
  if (!value.isFinite()) return false;
  const magnitude = value.abs();
  return (
    value.isZero() ||
    (magnitude.gte(minimumMagnitude) && magnitude.lt(maximumMagnitude))
  );
}

function parseNumber(literal: string, significand: string): Decimal {
  const digits = significand.replace(".", "").replace(/^0+/, "");
  if (digits.length > significantDigits)
    throw new CalculationError("precision");
  if (digits.length === 0) return new WorkingDecimal(0);
  const value = new WorkingDecimal(literal.replace("−", "-"));
  if (value.isZero() || !inRange(value))
    throw new CalculationError("inputRange");
  return value;
}

function requireRepresentable(value: Decimal, nonzero = false): Decimal {
  if (!value.isFinite() || (nonzero && value.isZero()))
    throw new CalculationError("range");
  return value;
}

function power(base: Decimal, exponent: Decimal): Decimal {
  if (
    (base.isZero() && exponent.lte(0)) ||
    (base.lt(0) && !exponent.isInteger())
  )
    throw new CalculationError("powerDomain");

  return requireRepresentable(base.pow(exponent), !base.isZero());
}

function root(radicand: Decimal, index: Decimal): Decimal {
  if (!index.isInteger() || index.lt(2))
    throw new CalculationError("rootIndex");
  const negative = radicand.lt(0);
  if (negative && index.mod(2).isZero())
    throw new CalculationError("rootDomain");
  if (index.eq(2)) return radicand.sqrt();
  if (index.eq(3)) return radicand.cbrt();
  if (radicand.isZero()) return new WorkingDecimal(0);

  const magnitude = radicand.abs();
  const approximation = magnitude.ln().div(index).exp();
  // Verify an exact candidate so a perfect root can cancel in later arithmetic.
  const candidate = approximation.toSignificantDigits(128);
  const value = candidate.pow(index).eq(magnitude) ? candidate : approximation;
  return negative ? value.negated() : value;
}

function checkPowerNesting(node: Node, depth = 0): void {
  switch (node.kind) {
    case "number":
      return;
    case "negate":
      return checkPowerNesting(node.operand, depth);
    case "root":
      checkPowerNesting(node.radicand, depth);
      return checkPowerNesting(node.index, depth);
    case "binary": {
      const nextDepth = depth + (node.operator === "^" ? 1 : 0);
      if (nextDepth > limits.powerNesting)
        throw new CalculationError("powerNesting");
      checkPowerNesting(node.left, nextDepth);
      return checkPowerNesting(node.right, nextDepth);
    }
  }
}

export function exceedsPowerNesting(expression: Expression): boolean {
  const text = expression.text;
  const first = text.indexOf("^");
  const second = text.indexOf("^", first + 1);
  if (first < 0 || second < 0 || text.indexOf("^", second + 1) < 0)
    return false;
  // Bound recursion on pasted drafts without applying the evaluation budgets
  // for operations or groups before the structural power check.
  if (text.replace(/\s/g, "").length > limits.length) return false;
  try {
    checkPowerNesting(new Parser(expression, true).parse());
    return false;
  } catch (error) {
    if (!(error instanceof CalculationError)) throw error;
    return error.code === "powerNesting";
  }
}

function calculate(node: Node): Decimal {
  switch (node.kind) {
    case "number":
      return node.value;
    case "negate":
      return calculate(node.operand).negated();
    case "root":
      return root(calculate(node.radicand), calculate(node.index));
    case "binary": {
      const left = calculate(node.left);
      const right = calculate(node.right);
      switch (node.operator) {
        case "+":
          return left.plus(right);
        case "-":
          return left.minus(right);
        case "*":
          return requireRepresentable(
            left.times(right),
            !left.isZero() && !right.isZero(),
          );
        case "/":
          if (right.isZero()) throw new CalculationError("divisionByZero");
          return requireRepresentable(left.dividedBy(right), !left.isZero());
        case "^":
          return power(left, right);
      }
    }
  }
}

export type Evaluation =
  | { kind: "blank" }
  | { kind: "result"; value: Decimal; display: string }
  | { kind: "error"; code: ErrorCode; message: string };

export function evaluate(expression: Expression): Evaluation {
  try {
    if (expression.text.length > limits.length)
      throw new CalculationError("length");
    if (expression.text.trim() === "") return { kind: "blank" };

    const parsed = new Parser(expression).parse();
    checkPowerNesting(parsed);
    const value = calculate(parsed);
    const rounded = value.toSignificantDigits(significantDigits);
    if (!inRange(value) || !inRange(rounded))
      throw new CalculationError("range");
    const display = rounded.toString().replace("e+", "e").replace(/-/g, "−");
    return { kind: "result", value, display };
  } catch (error) {
    if (!(error instanceof CalculationError)) throw error;
    return { kind: "error", code: error.code, message: error.message };
  }
}
