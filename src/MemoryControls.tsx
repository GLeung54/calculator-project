import { useState, type PointerEventHandler } from "react";
import { expressionSource } from "./clipboard";
import {
  recallOperand,
  type CalculatorState,
  type Edit,
  type Selection,
} from "./state";

type StoredAnswer = Pick<
  Extract<CalculatorState, { mode: "answer" }>["result"],
  "display" | "value"
> & { source?: string };

export function MemoryControls({
  state,
  answerText,
  selection,
  onRecall,
  onPointerDown,
}: {
  state: CalculatorState;
  answerText: string;
  selection: () => Selection;
  onRecall: (edit: Edit) => void;
  onPointerDown: PointerEventHandler<HTMLButtonElement>;
}) {
  const [stored, setStored] = useState<StoredAnswer | null>(null);
  const [notice, setNotice] = useState<{
    state: CalculatorState;
    message: string;
  } | null>(null);
  const message = notice?.state === state ? notice.message : "";

  function store() {
    if (state.mode !== "answer") {
      setNotice({
        state,
        message: "Evaluate the current expression before storing its answer.",
      });
      return;
    }
    setStored({
      display: answerText,
      value: state.result.value,
      source: expressionSource(state.expression),
    });
    setNotice({ state, message: "Answer stored." });
  }

  function recall() {
    if (!stored) {
      setNotice({ state, message: "Memory is empty. Store an answer first." });
      return;
    }
    const edit = recallOperand(state, selection(), stored);
    if (!edit) {
      setNotice({
        state,
        message:
          "Recall where a value is expected, or select a value to replace.",
      });
      return;
    }
    setNotice(null);
    onRecall(edit);
  }

  function clear() {
    setStored(null);
    setNotice({ state, message: "Memory cleared." });
  }

  return (
    <div className="memory-panel" role="group" aria-label="Calculator memory">
      <div className="memory">
        <button type="button" onPointerDown={onPointerDown} onClick={store}>
          Store
        </button>
        <button type="button" onPointerDown={onPointerDown} onClick={recall}>
          Recall
        </button>
        <button type="button" onPointerDown={onPointerDown} onClick={clear}>
          Clear Memory
        </button>
      </div>
      <p className="memory-feedback" aria-live="polite">
        {stored && <span>Memory set</span>}
        {stored && message && " · "}
        {message}
      </p>
    </div>
  );
}
