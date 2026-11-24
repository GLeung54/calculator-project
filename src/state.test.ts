import { describe, expect, it } from "vitest";
import {
  displayed,
  insert,
  insertRoot,
  restore,
  submit,
  type CalculatorState,
} from "./state";

const entry = (text: string): CalculatorState => ({
  mode: "entry",
  expression: { text },
});
const append = (state: CalculatorState, text: string): CalculatorState => {
  const end = displayed(state).length;
  return insert(state, { start: end, end }, text)!.state;
};

describe("AC-56 power entry", () => {
  it.each(["2^2^2", "((2^2)^2)", "2^root(2^2, 2)"])(
    "blocks an extra power after %s",
    (text) => {
      expect(
        insert(entry(text), { start: text.length, end: text.length }, "^"),
      ).toBeUndefined();
    },
  );

  it("rejects a pasted third level and accepts separate powers", () => {
    const original = entry("42");
    const selection = { start: 0, end: 2 };
    expect(insert(original, selection, "2^(2^(2^2))")).toBeUndefined();
    const separate = insert(original, selection, "2^3+2^2+2^1");
    expect(displayed(submit(separate!.state))).toBe("14");
  });
});

describe("carried answers", () => {
  it("AC-42 starts a fresh operation count and treats a negative answer as one operand", () => {
    const additions = "+1".repeat(20);
    const longSum = submit(entry("1" + additions));
    expect(displayed(submit(append(append(longSum, "+"), "1")))).toBe("22");

    const negative = submit(entry("1-3"));
    const continued = append(append(negative, "+"), additions.slice(1));
    expect(submit(continued)).toMatchObject({
      mode: "answer",
      result: { display: "18" },
    });
    expect(submit(entry("−2" + additions))).toMatchObject({
      mode: "entry",
      error: { code: "operations" },
    });
  });

  it("REQ-11 keeps the carried operand when grouping and restoring", () => {
    const answer = submit(entry("1-3"));
    const continued = append(append(answer, "("), "+1".repeat(20) + ")");
    const nextAnswer = submit(continued);
    expect(displayed(nextAnswer)).toBe("18");
    expect(submit(restore(nextAnswer))).toEqual(nextAnswer);
  });

  it("REQ-11 retains guard digits until the displayed operand is edited", () => {
    const answer = submit(entry("1/3"));
    const continued = append(append(answer, "-"), displayed(answer));
    expect(displayed(submit(continued))).toBe(
      "0.00000000000000003333333333333333",
    );

    const end = displayed(answer).length;
    const edited = insert(continued, { start: end - 1, end }, "4")!.state;
    expect(displayed(submit(edited))).toBe("0.0000000000000001");
  });
});

it("AC-43 multiplies the working answer for one third by three", () => {
  const answer = submit(entry("1/3"));
  expect(displayed(answer)).toBe("0.3333333333333333");
  expect(displayed(submit(append(append(answer, "×"), "3")))).toBe("1");
});

it("AC-44 uses the negative working answer as the whole power base", () => {
  const answer = submit(entry("1-3"));
  const continued = append(append(answer, "^"), "2");
  expect(displayed(continued)).toBe("−2^2");
  expect(displayed(submit(continued))).toBe("4");
  expect(displayed(submit(entry("−2^2")))).toBe("−4");
});

describe("radicand-first root entry", () => {
  it.each([
    ["8", "root(8, )"],
    ["2+8", "2+root(8, )"],
    ["2−8", "2−root(8, )"],
    ["2^3", "2^root(3, )"],
    ["2−−8", "2−root(−8, )"],
    ["2×−8", "2×root(−8, )"],
    ["2×1e−60", "2×root(1e−60, )"],
    ["2×(4+4)", "2×root((4+4), )"],
    ["2×root(64, 2)", "2×root(root(64, 2), )"],
    ["2+", "2+root(, )"],
  ])("wraps the intended operand in %s", (text, expected) => {
    const edit = insertRoot(entry(text), {
      start: text.length,
      end: text.length,
    })!;
    expect(displayed(edit.state)).toBe(expected);
    expect(expected[edit.caret]).toBe(text.endsWith("+") ? "," : ")");
  });

  it("wraps the selection in the middle of an expression", () => {
    const edit = insertRoot(entry("2+4+4+7"), { start: 2, end: 5 })!;
    expect(displayed(edit.state)).toBe("2+root(4+4, )+7");
    expect(edit.caret).toBe(12);
  });

  it("AC-52 preserves an answer's working value as the radicand", () => {
    const answer = submit(entry("1/3"));
    if (answer.mode !== "answer") throw new Error("Expected an answer");
    const edit = insertRoot(answer, { start: 0, end: 0 })!;
    expect(edit.state.expression).toEqual({
      text: "root(0.3333333333333333, )",
      carried: [
        { start: 5, end: 23, value: answer.result.value, source: "1/3" },
      ],
    });
    const indexed = insert(
      edit.state,
      { start: edit.caret, end: edit.caret },
      "2",
    )!.state;
    expect(displayed(submit(indexed))).toBe("0.5773502691896258");
  });
});
