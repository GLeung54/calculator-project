import { describe, expect, it } from "vitest";
import { evaluate } from "./engine";

const sum = (terms: number) => Array(terms).fill("1").join("+");
const group = (depth: number) => "(".repeat(depth) + "1+2" + ")".repeat(depth);

describe("basic decimal arithmetic", () => {
  it.each([
    ["AC-02", "9 − 4", "5"],
    ["AC-02", "6 × 7", "42"],
    ["AC-02", "12 ÷ 3", "4"],
    ["AC-03", "2 + 3 × 4", "14"],
    ["AC-03", "(2 + 3) × 4", "20"],
    ["AC-04", "24 / 2 + 4", "16"],
    ["AC-04", "24 / (2 + 4)", "4"],
    ["AC-05", "(18 − 6) ÷ (1 + (2 × 2))", "2.4"],
    ["AC-06", "24 ÷ 4 × 2", "12"],
    ["AC-06", "10 − 3 + 2", "9"],
    ["AC-07", "0.1 + 0.2", "0.3"],
    ["AC-07", "(.5 + .25) ÷ (−.5)", "−1.5"],
    ["REQ-02", "+2 * -(-3.0) + 4.", "10"],
  ])("%s evaluates %s as %s", (_, text, display) => {
    expect(evaluate({ text })).toMatchObject({ kind: "result", display });
  });

  it.each(["(2 + 3", "2 +", "1.2.3", "2(3)", "1e2", "2^3", "root(2,4)"])(
    "AC-09 rejects invalid or deferred syntax %s",
    (text) => {
      expect(evaluate({ text })).toMatchObject({
        kind: "error",
        code: "syntax",
      });
    },
  );

  it("AC-08 classifies division by a zero-valued group", () => {
    expect(evaluate({ text: "8 ÷ (3 − 3)" })).toMatchObject({
      kind: "error",
      code: "divisionByZero",
    });
  });

  it("AC-11 treats whitespace as blank", () => {
    expect(evaluate({ text: "   " })).toEqual({ kind: "blank" });
  });
});

describe("expression limits", () => {
  it.each([
    ["AC-38", sum(21), sum(22), "21", "operations"],
    ["AC-39", group(10), group(11), "3", "nesting"],
    [
      "AC-40",
      "1" + " ".repeat(509) + "+2",
      "1" + " ".repeat(510) + "+2",
      "3",
      "length",
    ],
  ])(
    "%s accepts the limit and rejects one over it",
    (_, allowed, excess, display, code) => {
      expect(evaluate({ text: allowed })).toMatchObject({
        kind: "result",
        display,
      });
      expect(evaluate({ text: excess })).toMatchObject({ kind: "error", code });
    },
  );
});
