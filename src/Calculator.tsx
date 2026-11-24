import { useEffectEvent, useLayoutEffect, useRef, useState } from "react";
import type { CSSProperties, MouseEvent, PointerEvent } from "react";
import { announceAnswer } from "./answer-format";
import { useAnswerFit } from "./answer-fit";
import { expressionSource, plainCalculatorText } from "./clipboard";
import { hasMathNotation, MathNotation } from "./MathNotation";
import { MemoryControls } from "./MemoryControls";
import { offsetAtPoint, placeMathCaret } from "./math-selection";
import {
  canEnterExponent,
  displayed,
  emptyEntry,
  erase,
  insert,
  insertRoot,
  isExpressionText,
  paste,
  restore,
  rootFields,
  submit,
  updateFromInput,
  type Edit,
  type Selection,
} from "./state";

const keypad = [
  { key: "Delete", label: "Delete", face: "⌫ Delete", style: "utility" },
  { key: "Clear", label: "Clear", style: "utility" },
  {
    key: "^",
    label: "Power",
    face: (
      <>
        x<sup>y</sup>
      </>
    ),
    style: "advanced",
  },
  {
    key: "root",
    label: "Root",
    face: "ʸ√x",
    style: "advanced root-key",
  },
  { key: "(", label: "Open parenthesis", style: "group" },
  { key: ")", label: "Close parenthesis", style: "group" },
  { key: "÷", label: "Divide", style: "operator" },
  { key: "×", label: "Multiply", style: "operator" },
  { key: "7" },
  { key: "8" },
  { key: "9" },
  { key: "−", label: "Subtract", style: "operator" },
  { key: "4" },
  { key: "5" },
  { key: "6" },
  { key: "+", label: "Add", style: "operator" },
  { key: "1" },
  { key: "2" },
  { key: "3" },
  { key: "0", style: "zero" },
  { key: ".", label: "Decimal point" },
  { key: "=", label: "Equals", style: "equals" },
];

export function Calculator() {
  const [state, setState] = useState(emptyEntry);
  const [copyNotice, setCopyNotice] = useState<{
    state: typeof state;
    message: string;
    failed: boolean;
  }>();
  const activeCopyNotice = copyNotice?.state === state ? copyNotice : undefined;
  const [visibleSelection, setVisibleSelection] = useState<Selection>({
    start: 0,
    end: 0,
  });
  const input = useRef<HTMLInputElement>(null);
  const entryBox = useRef<HTMLDivElement>(null);
  const mathView = useRef<HTMLDivElement>(null);
  const dragAnchor = useRef<number | null>(null);
  const pendingCaret = useRef<number | null>(null);
  const pointerType = useRef("");

  const answer = state.mode === "answer";
  const error = state.mode === "entry" ? state.error : undefined;
  const answerFit = useAnswerFit(
    answer ? state.result.display : undefined,
    entryBox,
  );
  const value = answerFit?.format.text ?? displayed(state);
  // Manual result edits start from the visible text; operations keep the working value.
  const editingState =
    answer && value !== state.result.display
      ? { ...state, result: { ...state.result, display: value } }
      : state;
  const formatted = hasMathNotation(value);
  const caret = visibleSelection.start;
  const fields = answer ? undefined : rootFields(value, caret);
  const previous = state.expression.text;
  const previousFormatted = answer && hasMathNotation(previous);

  useLayoutEffect(() => {
    if (pendingCaret.current === null) return;
    input.current?.setSelectionRange(
      pendingCaret.current,
      pendingCaret.current,
    );
    pendingCaret.current = null;
  }, [state]);

  useLayoutEffect(() => {
    if (mathView.current && input.current) {
      const field = input.current;
      const edge =
        field.selectionDirection === "backward"
          ? field.selectionStart
          : field.selectionEnd;
      placeMathCaret(mathView.current, edge ?? value.length, !answer);
    }
  }, [state, visibleSelection, value, answer, answerFit?.scale]);

  function selection() {
    return {
      start: input.current?.selectionStart ?? value.length,
      end: input.current?.selectionEnd ?? value.length,
    };
  }

  function apply(edit: Edit | undefined) {
    if (!edit) return;
    pendingCaret.current = edit.caret;
    setVisibleSelection({ start: edit.caret, end: edit.caret });
    setState(edit.state);
  }

  function selectField(range: Selection) {
    input.current?.focus({ preventScroll: true });
    input.current?.setSelectionRange(range.start, range.end);
    setVisibleSelection(range);
  }

  function selectMathPoint(event: PointerEvent<HTMLInputElement>) {
    if (!mathView.current || event.button !== 0) return;
    event.preventDefault();
    const offset = offsetAtPoint(
      mathView.current,
      event.clientX,
      event.clientY,
      value.length,
    );
    const range = selection();
    const anchor = event.shiftKey
      ? event.currentTarget.selectionDirection === "backward"
        ? range.end
        : range.start
      : offset;
    if (event.pointerType !== "touch") {
      dragAnchor.current = anchor;
      event.currentTarget.setPointerCapture(event.pointerId);
    }
    selectMathRange(anchor, offset);
  }

  function selectMathRange(anchor: number, offset: number) {
    const start = Math.min(anchor, offset);
    const end = Math.max(anchor, offset);
    input.current?.focus({ preventScroll: true });
    input.current?.setSelectionRange(
      start,
      end,
      offset < anchor ? "backward" : "forward",
    );
    setVisibleSelection({ start, end });
  }

  function advanceRoot(key: string, shift = false): boolean {
    if (answer) return false;
    const range = selection();
    const root = rootFields(value, range.start);
    if (!root) return false;

    if ((key === "," || (key === "Tab" && !shift)) && range.end <= root.comma) {
      selectField(root.index);
      return true;
    }
    if (
      key === ")" &&
      range.start === range.end &&
      (range.start === root.closing || range.start === root.index.end)
    ) {
      selectField({ start: root.closing + 1, end: root.closing + 1 });
      return true;
    }
    return false;
  }

  const handleKeyboardEntry = useEffectEvent((event: KeyboardEvent) => {
    if (
      event.defaultPrevented ||
      event.isComposing ||
      event.altKey ||
      event.ctrlKey ||
      event.metaKey
    )
      return;

    const field = input.current;
    if (!field) return;

    const { key } = event;
    const submitKey = key === "Enter" || key === "=";
    const deleteKey = key === "Backspace" || key === "Delete";
    const fromDisplay = event.target === field;
    if (!fromDisplay) {
      // Some previews suppress autofocus. Accept keys delivered to the page
      // while leaving focused controls and browser shortcuts alone.
      const owner = field.ownerDocument;
      const active = owner.activeElement;
      if (active !== owner.body && active !== owner.documentElement) return;
      const target = event.target;
      if (
        target !== owner.body &&
        target !== owner.documentElement &&
        target !== owner
      )
        return;
      const entryKey = key.length === 1 && key !== " " && isExpressionText(key);
      if (!submitKey && !deleteKey && !entryKey) return;
      field.focus({ preventScroll: true });
    }

    const rootShortcut =
      key.toLowerCase() === "r"
        ? insertRoot(editingState, selection(), true)
        : undefined;
    if (rootShortcut) {
      event.preventDefault();
      apply(rootShortcut);
    } else if (fromDisplay && advanceRoot(key, event.shiftKey)) {
      event.preventDefault();
    } else if (submitKey) {
      event.preventDefault();
      setState(submit);
    } else if (deleteKey) {
      event.preventDefault();
      apply(erase(editingState, selection()));
    } else if (
      !fromDisplay ||
      (key.length === 1 &&
        (answer || key === "^" || /[a-z]/i.test(key) || !isExpressionText(key)))
    ) {
      event.preventDefault();
      apply(insert(editingState, selection(), key));
    }
  });

  useLayoutEffect(() => {
    const owner = input.current?.ownerDocument;
    const onKeyDown = (event: KeyboardEvent) => handleKeyboardEntry(event);
    owner?.addEventListener("keydown", onKeyDown);
    return () => owner?.removeEventListener("keydown", onKeyDown);
  }, []);

  function press(key: string, event: MouseEvent<HTMLButtonElement>) {
    const mouse = event.detail > 0 && pointerType.current === "mouse";
    if (key === "=") {
      setState(submit);
    } else if (key === "Clear") {
      apply({ state: emptyEntry(), caret: 0 });
    } else if (key === "Delete") {
      apply(erase(editingState, selection()));
    } else if (key === "root") {
      apply(insertRoot(editingState, selection()));
      input.current?.focus();
    } else if (!advanceRoot(key)) {
      apply(insert(editingState, selection(), key));
    }
    if (mouse) input.current?.focus();
  }

  function keepSelection(event: PointerEvent<HTMLButtonElement>) {
    pointerType.current = event.pointerType;
    if (event.pointerType === "mouse") event.preventDefault();
  }

  async function copy(text: string | undefined, label: string) {
    if (text === undefined) {
      setCopyNotice({
        state,
        message:
          "Cannot copy the expression at full precision within the calculator limits. You can copy the answer.",
        failed: true,
      });
      return;
    }
    try {
      await navigator.clipboard.writeText(text);
      setCopyNotice({ state, message: `${label} copied.`, failed: false });
    } catch {
      setCopyNotice({
        state,
        message:
          "Could not copy. Use your browser’s copy command on the display.",
        failed: true,
      });
    }
  }

  return (
    <main className="calculator" aria-labelledby="calculator-title">
      <h1 id="calculator-title" className="visually-hidden">
        Calculator
      </h1>

      <div className="display">
        <div className="previous-line">
          {answer && (
            <button
              className="previous"
              type="button"
              aria-label={`Edit previous expression: ${state.expression.text}`}
              title={previousFormatted ? undefined : previous}
              onClick={() => {
                apply({
                  state: restore(state),
                  caret: state.expression.text.length,
                });
                input.current?.focus();
              }}
            >
              {previousFormatted ? (
                <span className="math-history" aria-hidden="true">
                  <MathNotation
                    text={previous}
                    carried={state.expression.carried}
                  />
                </span>
              ) : (
                previous
              )}
            </button>
          )}
          {!answer && (
            <button
              type="button"
              className="exponent-entry"
              aria-label="Scientific exponent"
              disabled={!canEnterExponent(value, caret)}
              onPointerDown={keepSelection}
              onClick={(event) => press("e", event)}
            >
              EXP
            </button>
          )}
        </div>
        <div
          className={formatted ? "entry-wrap math-entry" : "entry-wrap"}
          ref={entryBox}
        >
          {answerFit?.samples}
          {formatted && (
            <div
              className={
                answer ? "math-viewport answer-notation" : "math-viewport"
              }
              style={
                answerFit
                  ? ({ "--answer-scale": answerFit.scale } as CSSProperties)
                  : undefined
              }
              aria-hidden="true"
              ref={mathView}
            >
              <div className="math-content">
                {answerFit?.format.approximate && "≈"}
                <MathNotation
                  text={value}
                  selection={visibleSelection}
                  carried={answer ? undefined : state.expression.carried}
                />
                {visibleSelection.start === visibleSelection.end && (
                  <span className="math-caret" />
                )}
              </div>
            </div>
          )}
          <input
            ref={input}
            className="entry"
            type="text"
            aria-label={answer ? "Result" : "Expression"}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? "calculation-error" : undefined}
            autoFocus
            autoComplete="off"
            autoCapitalize="off"
            spellCheck={false}
            inputMode="none"
            readOnly={answer}
            value={value}
            onCopy={(event) => {
              const { start, end } = selection();
              if (start === end) return;
              event.preventDefault();
              const text =
                !answer && start === 0 && end === value.length
                  ? expressionSource(state.expression)
                  : plainCalculatorText(value.slice(start, end));
              if (text !== undefined) {
                event.clipboardData.setData("text/plain", text);
              } else {
                setCopyNotice({
                  state,
                  message:
                    "Cannot copy the expression at full precision within the calculator limits.",
                  failed: true,
                });
              }
            }}
            onSelect={() => setVisibleSelection(selection())}
            onPointerDown={formatted ? selectMathPoint : undefined}
            onPointerMove={
              formatted
                ? (event) => {
                    if (dragAnchor.current !== null && mathView.current) {
                      const offset = offsetAtPoint(
                        mathView.current,
                        event.clientX,
                        event.clientY,
                        value.length,
                      );
                      selectMathRange(dragAnchor.current, offset);
                    }
                  }
                : undefined
            }
            onLostPointerCapture={() => {
              dragAnchor.current = null;
            }}
            onPaste={(event) => {
              event.preventDefault();
              if (state.mode === "answer") return;
              const edit = paste(
                state,
                selection(),
                event.clipboardData.getData("text/plain"),
              );
              if (edit && "error" in edit)
                setState({ ...state, error: edit.error });
              else apply(edit);
            }}
            onChange={(event) => {
              const { value, selectionStart } = event.currentTarget;
              apply(
                updateFromInput(state, value, selectionStart ?? value.length),
              );
            }}
          />
        </div>
        {fields && (
          <div className="root-fields" role="group" aria-label="Root positions">
            <button type="button" onClick={() => selectField(fields.index)}>
              Index
            </button>
            <button type="button" onClick={() => selectField(fields.radicand)}>
              Radicand
            </button>
          </div>
        )}
        <p id="calculation-error" className="error" role="alert">
          {error?.message ??
            (activeCopyNotice?.failed ? activeCopyNotice.message : "")}
        </p>
        <div className="visually-hidden" role="status">
          {answerFit ? announceAnswer(answerFit.format) : ""}
        </div>
      </div>

      <MemoryControls
        state={state}
        answerText={value}
        selection={selection}
        onRecall={(edit) => {
          apply(edit);
          input.current?.focus({ preventScroll: true });
        }}
        onPointerDown={keepSelection}
      />

      <div className="keypad" role="group" aria-label="Calculator keypad">
        {keypad.map(({ key, label, face, style }) => (
          <button
            key={key}
            className={style}
            type="button"
            aria-label={label}
            onPointerDown={keepSelection}
            onClick={(event) => press(key, event)}
          >
            {face ?? key}
          </button>
        ))}
      </div>
      {value && (
        <div className="clipboard-actions" role="group" aria-label="Clipboard">
          {answer && (
            <button
              type="button"
              onClick={() => void copy(plainCalculatorText(value), "Answer")}
            >
              Copy Answer
            </button>
          )}
          <button
            type="button"
            onClick={() =>
              void copy(expressionSource(state.expression), "Expression")
            }
          >
            Copy Expression
          </button>
        </div>
      )}
      {activeCopyNotice && !activeCopyNotice.failed && (
        <p className="clipboard-feedback" role="status">
          {activeCopyNotice.message}
        </p>
      )}
    </main>
  );
}
