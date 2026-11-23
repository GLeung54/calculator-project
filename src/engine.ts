import Decimal from "decimal.js";

// Retain guard digits through basic operations and round only for display.
const WorkingDecimal = Decimal.clone({
  precision: 1100,
  rounding: Decimal.ROUND_HALF_EVEN,
});

const limits = { length: 512, operations: 20, nesting: 10 } as const;

export type CarriedOperand = {
  start: number;
  end: number;
  value: Decimal;
};

export type Expression = { text: string; carried?: CarriedOperand };

type ErrorCode =
  "syntax" | "divisionByZero" | "length" | "operations" | "nesting" | "range";

const errorMessages: Record<ErrorCode, string> = {
  syntax: "Invalid expression. Check the numbers, operators, and parentheses.",
  divisionByZero: "Cannot divide by zero. Change the divisor and try again.",
  length: "Use at most 512 characters in an expression.",
  operations: "Use at most 20 operations in an expression.",
  nesting: "Use at most 10 levels of nested parentheses.",
  range: "The result is outside the calculator’s working range.",
};

class CalculationError extends Error {
  constructor(readonly code: ErrorCode) {
    super(errorMessages[code]);
  }
}

type Operator = "+" | "-" | "*" | "/";
type Node =
  | { kind: "number"; value: Decimal }
  | { kind: "negate"; operand: Node }
  | { kind: "binary"; operator: Operator; left: Node; right: Node };

const normalizeOperator = (character: string) =>
  ({ "−": "-", "×": "*", "÷": "/" })[character] ?? character;

class Parser {
  private position = 0;
  private operations = 0;
  private nesting = 0;

  constructor(private readonly expression: Expression) {}

  parse(): Node {
    const node = this.sum();
    if (this.peek() !== "") throw new CalculationError("syntax");
    return node;
  }

  private peek(): string {
    const { text } = this.expression;
    while (/\s/.test(text[this.position] ?? "")) this.position++;
    return normalizeOperator(text[this.position] ?? "");
  }

  private consumeOperator(): void {
    if (++this.operations > limits.operations)
      throw new CalculationError("operations");
    this.position++;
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
    const { carried } = this.expression;
    if (carried?.start === this.position) {
      this.position = carried.end;
      return { kind: "number", value: carried.value };
    }
    if (character === "+" || character === "-") {
      this.consumeOperator();
      const operand = this.signedOperand();
      return character === "-" ? { kind: "negate", operand } : operand;
    }
    if (character === "(") {
      if (++this.nesting > limits.nesting)
        throw new CalculationError("nesting");
      this.position++;
      const node = this.sum();
      if (this.peek() !== ")") throw new CalculationError("syntax");
      this.position++;
      this.nesting--;
      return node;
    }

    const end =
      carried && carried.start > this.position ? carried.start : undefined;
    const literal = /^(?:\d+(?:\.\d*)?|\.\d+)/.exec(
      this.expression.text.slice(this.position, end),
    )?.[0];
    if (!literal) throw new CalculationError("syntax");
    this.position += literal.length;
    return { kind: "number", value: new WorkingDecimal(literal) };
  }
}

function calculate(node: Node): Decimal {
  switch (node.kind) {
    case "number":
      return node.value;
    case "negate":
      return calculate(node.operand).negated();
    case "binary": {
      const left = calculate(node.left);
      const right = calculate(node.right);
      switch (node.operator) {
        case "+":
          return left.plus(right);
        case "-":
          return left.minus(right);
        case "*":
          return left.times(right);
        case "/":
          if (right.isZero()) throw new CalculationError("divisionByZero");
          return left.dividedBy(right);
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

    const value = calculate(new Parser(expression).parse());
    if (!value.isFinite()) throw new CalculationError("range");
    const rounded = value.toSignificantDigits(16);
    // Keep ordinary decimal results editable within the expression length limit.
    const display =
      Math.abs(rounded.e) < limits.length - 17
        ? rounded.toFixed()
        : rounded.toString();
    return { kind: "result", value, display: display.replace(/-/g, "−") };
  } catch (error) {
    if (!(error instanceof CalculationError)) throw error;
    return { kind: "error", code: error.code, message: error.message };
  }
}
