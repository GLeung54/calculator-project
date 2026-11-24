import { expressionSource } from "./clipboard";
import {
  evaluate,
  exceedsPowerNesting,
  isSingleOperand,
  type CarriedOperand,
  type Expression,
  type Evaluation,
} from "./engine";

type Result = Extract<Evaluation, { kind: "result" }>;
type Failure = Extract<Evaluation, { kind: "error" }>;
const pasteFormatError = {
  message:
    "Paste one plain value or calculator expression. Use a decimal point and omit spreadsheet or thousands separators.",
} as const;

export type CalculatorState =
  | {
      mode: "entry";
      expression: Expression;
      error?: Failure | typeof pasteFormatError;
    }
  | { mode: "answer"; expression: Expression; result: Result };

export type Selection = { start: number; end: number };

export const emptyEntry = (): CalculatorState => ({
  mode: "entry",
  expression: { text: "" },
});

export function displayed(state: CalculatorState): string {
  return state.mode === "answer" ? state.result.display : state.expression.text;
}

export function submit(state: CalculatorState): CalculatorState {
  if (state.mode === "answer") return state;

  const evaluation = evaluate(state.expression);
  if (evaluation.kind === "result")
    return { mode: "answer", expression: state.expression, result: evaluation };
  if (evaluation.kind === "error") return { ...state, error: evaluation };
  return state;
}

export function restore(state: CalculatorState): CalculatorState {
  return { mode: "entry", expression: state.expression };
}

function replace(
  expression: Expression,
  selection: Selection,
  inserted: string,
): Expression {
  const { start, end } = selection;
  const { text, carried } = expression;
  const updated = text.slice(0, start) + inserted + text.slice(end);
  const offset = inserted.length - (end - start);
  const retained = carried?.flatMap((operand) => {
    if (start < operand.end && end > operand.start) return [];
    const shifted =
      end <= operand.start
        ? {
            ...operand,
            start: operand.start + offset,
            end: operand.end + offset,
          }
        : operand;

    // A number fragment adjoining an operand edits its visible literal.
    const touchesNumber =
      /[\d.e]/i.test(updated[shifted.start - 1] ?? "") ||
      /[\d.e]/i.test(updated[shifted.end] ?? "");
    return touchesNumber ? [] : [shifted];
  });
  return retained?.length
    ? { text: updated, carried: retained }
    : { text: updated };
}

export type Edit = { state: CalculatorState; caret: number };

export function recallOperand(
  state: CalculatorState,
  selection: Selection,
  stored: Pick<Result, "display" | "value"> & { source?: string },
): Edit | undefined {
  if (state.mode !== "entry") return;
  const text = state.expression.text;
  const { start, end } = trimmedSelection(text, selection.start, selection.end);
  const previous = text.slice(0, start).trimEnd();
  const following = text.slice(end).trimStart();
  if (
    (previous &&
      (!/[+−×÷*/(,^-]$/.test(previous) || /e[+−-]$/i.test(previous))) ||
    (following && !/^[+−×÷*/^),-]/.test(following)) ||
    (start !== end && !isSingleOperand(text.slice(start, end)))
  )
    return;

  const expression = replace(state.expression, { start, end }, stored.display);
  const operand: CarriedOperand = {
    start,
    end: start + stored.display.length,
    value: stored.value,
    ...(stored.source === undefined ? {} : { source: stored.source }),
  };
  expression.carried = [...(expression.carried ?? []), operand].sort(
    (a, b) => a.start - b.start,
  );
  if (exceedsPowerNesting(expression)) return;
  return { state: { mode: "entry", expression }, caret: operand.end };
}

export const isExpressionText = (text: string): boolean =>
  /^[\d\s.eort,+−×÷*/()^-]*$/i.test(text);

const displaySymbols: Record<string, string> = {
  "*": "×",
  "/": "÷",
  "-": "−",
};

export function canEnterExponent(text: string, caret: number): boolean {
  const prefix = text.slice(0, caret);
  const mantissa = /(?:\d+(?:\.\d*)?|\.\d+)$/.exec(prefix);
  if (!mantissa) return false;
  const before = prefix.slice(0, mantissa.index);
  return !/(?:[.\w]|e[+−-])$/i.test(before);
}

function supportsInsertedLetters(
  text: string,
  selection: Selection,
  inserted: string,
): boolean {
  if (!/[a-z]/i.test(inserted)) return true;
  const updated =
    text.slice(0, selection.start) + inserted + text.slice(selection.end);
  const end = selection.start + inserted.length;
  for (const { 0: word, index } of updated.matchAll(/[a-z]+/gi)) {
    if (index >= end) break;
    if (index + word.length <= selection.start) continue;
    const token = word.toLowerCase();
    if ("root".startsWith(token)) continue;
    if (token === "e" && canEnterExponent(updated, index)) continue;
    return false;
  }
  return true;
}

export function insert(
  state: CalculatorState,
  selection: Selection,
  text: string,
): Edit | undefined {
  if (!isExpressionText(text)) return;
  const formatted = text
    .toLowerCase()
    .replace(/[*/-]/g, (symbol) => displaySymbols[symbol]);
  if (state.mode === "entry") {
    if (!supportsInsertedLetters(state.expression.text, selection, formatted))
      return;
    const expression = replace(state.expression, selection, formatted);
    if (exceedsPowerNesting(expression)) return;
    return {
      state: {
        mode: "entry",
        expression,
      },
      caret: selection.start + formatted.length,
    };
  }

  const { display, value } = state.result;
  if (text === ".") {
    const [coefficient, exponent] = display.split("e");
    const mantissa = coefficient.includes(".")
      ? coefficient
      : coefficient + ".";
    const entry = exponent === undefined ? mantissa : mantissa + "e" + exponent;
    return {
      state: { mode: "entry", expression: { text: entry } },
      caret: mantissa.length,
    };
  }

  if (formatted === "(" || /^[+−×÷^]$/.test(formatted)) {
    const source = expressionSource(state.expression);
    const prefix = formatted === "(" ? "(" : "";
    const entry = prefix ? prefix + display : display + formatted;
    return {
      state: {
        mode: "entry",
        expression: {
          text: entry,
          carried: [
            {
              start: prefix.length,
              end: prefix.length + display.length,
              value,
              ...(source === undefined ? {} : { source }),
            },
          ],
        },
      },
      caret: entry.length,
    };
  }
}

function commasMatchRootCalls(text: string): boolean {
  const groups: boolean[] = [];
  for (const [token] of text.matchAll(/(?:root\s*)?\(|[,)]/gi)) {
    if (token === ")") groups.pop();
    else if (token === ",") {
      if (!groups.at(-1)) return false;
      groups[groups.length - 1] = false;
    } else groups.push(token !== "(");
  }
  return true;
}

export function paste(
  state: Extract<CalculatorState, { mode: "entry" }>,
  selection: Selection,
  text: string,
): Edit | { error: typeof pasteFormatError } | undefined {
  if (text === "") return;
  const original = state.expression.text;
  const proposed =
    original.slice(0, selection.start) + text + original.slice(selection.end);
  if (
    /[\t\r\n\u2028\u2029]|\d\s+\d/.test(text) ||
    !isExpressionText(text) ||
    !supportsInsertedLetters(original, selection, text) ||
    (text.includes(",") && !commasMatchRootCalls(proposed))
  ) {
    return { error: pasteFormatError };
  }
  return insert(state, selection, text);
}

function trimmedSelection(text: string, start: number, end: number): Selection {
  while (start < end && /\s/.test(text[start])) start++;
  while (end > start && /\s/.test(text[end - 1])) end--;
  return { start, end };
}

function operandBefore(text: string, caret: number): Selection | undefined {
  const prefix = text.slice(0, caret).trimEnd();
  const end = prefix.length;
  let start: number | undefined;

  if (prefix.endsWith(")")) {
    let depth = 1;
    for (let offset = end - 2; offset >= 0; offset--) {
      if (prefix[offset] === ")") depth++;
      if (prefix[offset] === "(" && --depth === 0) {
        start = /root\s*$/i.exec(prefix.slice(0, offset))?.index ?? offset;
        break;
      }
    }
  } else if (!/[\d.e]/i.test(text[end] ?? "")) {
    for (const match of prefix.matchAll(
      /(?:\d+(?:\.\d*)?|\.\d+)(?:e[+−-]?\d+)?/gi,
    )) {
      if (
        match.index + match[0].length === end &&
        !/[.\w]/.test(prefix[match.index - 1] ?? "")
      ) {
        start = match.index;
      }
    }
  }
  if (start === undefined) return;

  // Include unary signs while leaving a preceding binary + or − in place.
  let sign = prefix.slice(0, start).trimEnd().length - 1;
  while (sign >= 0 && /[+−-]/.test(prefix[sign])) {
    const before = prefix.slice(0, sign).trimEnd();
    if (before && !/[+−×÷*/(,^-]$/.test(before)) break;
    start = sign;
    sign = before.length - 1;
  }
  return { start, end };
}

export function insertRoot(
  state: CalculatorState,
  selection: Selection,
  requireOperand = false,
): Edit | undefined {
  const source =
    state.mode === "answer" ? expressionSource(state.expression) : undefined;
  const expression: Expression =
    state.mode === "answer"
      ? {
          text: state.result.display,
          carried: [
            {
              start: 0,
              end: state.result.display.length,
              value: state.result.value,
              ...(source === undefined ? {} : { source }),
            },
          ],
        }
      : state.expression;

  const { text } = expression;
  const operand =
    state.mode === "answer"
      ? { start: 0, end: text.length }
      : selection.start === selection.end
        ? operandBefore(text, selection.start)
        : trimmedSelection(text, selection.start, selection.end);
  if (requireOperand && (!operand || operand.start === operand.end)) return;
  const { start, end } = operand ?? selection;

  const closed = replace(expression, { start: end, end }, ", )");
  const rooted = replace(closed, { start, end: start }, "root(");
  if (exceedsPowerNesting(rooted)) return;
  return {
    state: { mode: "entry", expression: rooted },
    caret:
      operand && start < end ? end + "root(, ".length : start + "root(".length,
  };
}

export function rootFields(text: string, caret: number) {
  if (!text.includes("root")) return;
  const groups: { opening: number; root: boolean; comma?: number }[] = [];
  for (const match of text.matchAll(/(?:root\s*)?\(|[,)]/g)) {
    const token = match[0];
    const offset = match.index;
    if (token.endsWith("(")) {
      groups.push({ opening: offset + token.length - 1, root: token !== "(" });
    } else if (token === ",") {
      const group = groups.at(-1);
      if (group?.root) group.comma ??= offset;
    } else {
      const group = groups.pop();
      if (
        group?.comma !== undefined &&
        caret > group.opening &&
        caret <= offset
      ) {
        return {
          radicand: trimmedSelection(text, group.opening + 1, group.comma),
          index: trimmedSelection(text, group.comma + 1, offset),
          comma: group.comma,
          closing: offset,
        };
      }
    }
  }
}

export function erase(
  state: CalculatorState,
  selection: Selection,
): Edit | undefined {
  if (state.mode === "answer") {
    const text = state.result.display.slice(0, -1);
    return {
      state: { mode: "entry", expression: { text } },
      caret: text.length,
    };
  }

  const { start, end } = selection;
  if (end === 0) return;
  return insert(state, { start: start === end ? start - 1 : start, end }, "");
}

export function updateFromInput(
  state: CalculatorState,
  nextText: string,
  caret: number,
): Edit | undefined {
  if (state.mode === "answer") return;
  const { text } = state.expression;
  let end = text.length;
  let nextEnd = nextText.length;
  // Prefer a change at the browser's insertion point when characters repeat.
  while (
    end > 0 &&
    nextEnd > caret &&
    text[end - 1] === nextText[nextEnd - 1]
  ) {
    end--;
    nextEnd--;
  }
  let start = 0;
  while (start < Math.min(end, nextEnd) && text[start] === nextText[start])
    start++;
  const edit = insert(state, { start, end }, nextText.slice(start, nextEnd));
  return edit && { ...edit, caret };
}
