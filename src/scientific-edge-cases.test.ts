import { expect, it } from "vitest";
import { evaluate } from "./engine";

const smallestOrdinaryDecimal = `0.${"0".repeat(18)}1`;

it.each([
  ["1e15", "1000000000000000"],
  ["10^15", "1000000000000000"],
  ["9999999999999999", "9999999999999999"],
  ["9999999999999999+0.5", "1e16"],
  ["10^16", "1e16"],
  ["-1e16", "−1e16"],
  ["1e-19", smallestOrdinaryDecimal],
  ["10^(-19)", smallestOrdinaryDecimal],
  ["9.999999999999999e-20", "9.999999999999999e−20"],
  ["9.999999999999999e-20+5e-36", smallestOrdinaryDecimal],
  ["10^(-20)", "1e−20"],
  ["-1e-20", "−1e−20"],
  ["1e99-1e99", "0"],
])(
  "REQ-06 formats %s at the scientific-notation boundaries",
  (text, display) => {
    expect(evaluate({ text })).toMatchObject({ kind: "result", display });
  },
);

it.each([
  ["root(2^2^2, 2)+2e-1^2", "4.04"],
  ["2^(root(81, 2)+1^2)", "1024"],
  ["2^2+3^2+4^2+5e-2^2", "29.0025"],
])("AC-56 counts powers by branch in %s", (text, display) => {
  expect(evaluate({ text })).toMatchObject({ kind: "result", display });
});
