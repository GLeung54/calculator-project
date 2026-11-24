import { evaluate, type Expression } from "./engine";

export function plainCalculatorText(text: string): string {
  return text.replace(/−/g, "-").replace(/×/g, "*").replace(/÷/g, "/");
}

export function expressionSource(expression: Expression): string | undefined {
  if (!expression.carried?.length) return plainCalculatorText(expression.text);
  let source = "";
  let offset = 0;
  for (const operand of expression.carried) {
    const exact =
      operand.value.sd() <= 16 ? operand.value.toString() : operand.source;
    if (exact === undefined) return;
    source += expression.text.slice(offset, operand.start) + "(" + exact + ")";
    offset = operand.end;
  }
  source += expression.text.slice(offset);

  // Expanded operands must fit back into the same calculator.
  const result = evaluate({ text: plainCalculatorText(source) });
  const original = evaluate(expression);
  if (original.kind === "result") {
    if (result.kind !== "result" || !result.value.eq(original.value)) return;
  } else if (
    result.kind === "error" &&
    ["length", "operations", "nesting", "powerNesting"].includes(result.code)
  ) {
    return;
  }
  return plainCalculatorText(source);
}
