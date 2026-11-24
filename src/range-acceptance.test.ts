import { expect, it } from "vitest";
import { evaluate } from "./engine";

it.each([
  ["(9e99×2)÷2", "9e99"],
  ["(1e-99÷10)×10", "1e−99"],
])(
  "AC-64 allows a computable intermediate outside the display range in %s",
  (text, display) => {
    expect(evaluate({ text })).toMatchObject({ kind: "result", display });
  },
);

it.each(["9e99×2", "1e-99÷10"])(
  "AC-64 rejects %s as a final result outside the display range",
  (text) => {
    expect(evaluate({ text })).toMatchObject({ kind: "error", code: "range" });
  },
);

it.each([
  ["(1e99+1e-99)-1e99", "1e−99"],
  ["-1e-99×0", "0"],
])("AC-65 preserves cancellation or exact zero in %s", (text, display) => {
  expect(evaluate({ text })).toMatchObject({ kind: "result", display });
});
