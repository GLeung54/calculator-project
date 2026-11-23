import { describe, expect, it } from "vitest";
import {
  displayed,
  insert,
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
