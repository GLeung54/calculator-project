import { useEffectEvent, useLayoutEffect, useRef, useState } from "react";
import type { MouseEvent } from "react";
import {
  displayed,
  emptyEntry,
  erase,
  insert,
  isExpressionText,
  restore,
  submit,
  updateFromInput,
  type Edit,
} from "./state";

const keypad = [
  { key: "Delete", label: "Delete", face: "⌫ Delete", style: "utility" },
  { key: "Clear", label: "Clear", style: "utility" },
  {
    key: "power",
    label: "Power",
    face: (
      <>
        x<sup>y</sup>
      </>
    ),
    style: "advanced",
    disabled: true,
  },
  {
    key: "root",
    label: "Root",
    face: (
      <>
        <sup>y</sup>√x
      </>
    ),
    style: "advanced",
    disabled: true,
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
  const input = useRef<HTMLInputElement>(null);
  const pendingCaret = useRef<number | null>(null);
  const pointerType = useRef("");

  const answer = state.mode === "answer";
  const error = state.mode === "entry" ? state.error : undefined;
  const value = displayed(state);

  useLayoutEffect(() => {
    if (pendingCaret.current === null) return;
    input.current?.setSelectionRange(
      pendingCaret.current,
      pendingCaret.current,
    );
    pendingCaret.current = null;
  }, [state]);

  function selection() {
    return {
      start: input.current?.selectionStart ?? value.length,
      end: input.current?.selectionEnd ?? value.length,
    };
  }

  function apply(edit: Edit | undefined) {
    if (!edit) return;
    pendingCaret.current = edit.caret;
    setState(edit.state);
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

    if (submitKey) {
      event.preventDefault();
      setState(submit);
    } else if (deleteKey) {
      event.preventDefault();
      apply(erase(state, selection()));
    } else if (
      !fromDisplay ||
      (key.length === 1 && (answer || !isExpressionText(key)))
    ) {
      event.preventDefault();
      apply(insert(state, selection(), key));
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
      apply(erase(state, selection()));
    } else {
      apply(insert(state, selection(), key));
    }
    if (mouse) input.current?.focus();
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
              title={state.expression.text}
              onClick={() => {
                apply({
                  state: restore(state),
                  caret: state.expression.text.length,
                });
                input.current?.focus();
              }}
            >
              {state.expression.text}
            </button>
          )}
        </div>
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
          onPaste={(event) => {
            event.preventDefault();
            if (answer) return;
            const text = event.clipboardData.getData("text/plain");
            if (text)
              apply(insert(state, selection(), text.replace(/\r\n?|\n/g, " ")));
          }}
          onChange={(event) => {
            const { value, selectionStart } = event.currentTarget;
            apply(
              updateFromInput(state, value, selectionStart ?? value.length),
            );
          }}
        />
        <p id="calculation-error" className="error" role="alert">
          {error?.message}
        </p>
        <div className="visually-hidden" role="status">
          {answer ? `Result: ${value}` : ""}
        </div>
      </div>

      <div className="memory" role="group" aria-label="Calculator memory">
        {["Store", "Recall", "Clear Memory"].map((label) => (
          <button key={label} type="button" disabled>
            {label}
          </button>
        ))}
      </div>

      <div className="keypad" role="group" aria-label="Calculator keypad">
        {keypad.map(({ key, label, face, style, disabled }) => (
          <button
            key={key}
            className={style}
            type="button"
            aria-label={label}
            disabled={disabled}
            onPointerDown={(event) => {
              pointerType.current = event.pointerType;
              if (event.pointerType === "mouse") event.preventDefault();
            }}
            onClick={(event) => press(key, event)}
          >
            {face ?? key}
          </button>
        ))}
      </div>
    </main>
  );
}
