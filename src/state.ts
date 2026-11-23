import { evaluate, type Expression, type Evaluation } from "./engine";

type Result = Extract<Evaluation, { kind: "result" }>;
type Failure = Extract<Evaluation, { kind: "error" }>;

export type CalculatorState =
  | { mode: "entry"; expression: Expression; error?: Failure }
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
  if (!carried) return { text: updated };

  let shifted = carried;
  if (end <= carried.start) {
    const offset = inserted.length - (end - start);
    shifted = {
      ...carried,
      start: carried.start + offset,
      end: carried.end + offset,
    };
  } else if (start < carried.end) {
    return { text: updated };
  }

  // A number fragment adjoining the answer edits the whole visible literal.
  const touchesNumber =
    /[\d.]/.test(updated[shifted.start - 1] ?? "") ||
    /[\d.]/.test(updated[shifted.end] ?? "");
  return touchesNumber
    ? { text: updated }
    : { text: updated, carried: shifted };
}

export type Edit = { state: CalculatorState; caret: number };

export const isExpressionText = (text: string): boolean =>
  /^[\d\s.+−×÷*/()-]*$/.test(text);

const displaySymbols: Record<string, string> = {
  "*": "×",
  "/": "÷",
  "-": "−",
};

export function insert(
  state: CalculatorState,
  selection: Selection,
  text: string,
): Edit | undefined {
  if (!isExpressionText(text)) return;
  const formatted = text.replace(/[*/-]/g, (symbol) => displaySymbols[symbol]);
  if (state.mode === "entry") {
    return {
      state: {
        mode: "entry",
        expression: replace(state.expression, selection, formatted),
      },
      caret: selection.start + formatted.length,
    };
  }

  const { display, value } = state.result;
  if (text === ".") {
    const entry = /^−?\d+$/.test(display) ? display + "." : display;
    return {
      state: { mode: "entry", expression: { text: entry } },
      caret: entry.length,
    };
  }

  if (formatted === "(" || /^[+−×÷]$/.test(formatted)) {
    const prefix = formatted === "(" ? "(" : "";
    const entry = prefix ? prefix + display : display + formatted;
    return {
      state: {
        mode: "entry",
        expression: {
          text: entry,
          carried: {
            start: prefix.length,
            end: prefix.length + display.length,
            value,
          },
        },
      },
      caret: entry.length,
    };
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
