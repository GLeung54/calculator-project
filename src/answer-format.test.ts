import { expect, it } from "vitest";
import { announceAnswer, answerFormats } from "./answer-format";

it.each([
  ["1.234567", "1.234567", "1.234567e0", false],
  ["1.2345678", undefined, "1.234568e0", true],
  ["1e−6", "0.000001", "1e−6", false],
  ["1e−7", undefined, "1e−7", false],
  ["1.2345665", undefined, "1.234566e0", true],
  ["1.2345675", undefined, "1.234568e0", true],
  [
    "9.999999999999999e99",
    "9".repeat(16) + "0".repeat(84),
    "9.999999e99",
    true,
  ],
  [
    "−9.999999999999999e99",
    "−" + "9".repeat(16) + "0".repeat(84),
    "−9.999999e99",
    true,
  ],
])("REQ-13 formats %s", (reference, ordinary, scientific, approximate) => {
  const formats = answerFormats(reference);
  expect(formats.ordinary?.text).toBe(ordinary);
  expect(formats.scientific).toEqual({ text: scientific, approximate });
});

it("announces the signed exponent and approximation", () => {
  expect(announceAnswer(answerFormats("−9.87654321e−99").scientific)).toBe(
    "Result: approximately −9.876543 times ten to the power of −99",
  );
});
