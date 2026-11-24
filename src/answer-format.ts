import Decimal from "decimal.js";

const fractionalPlaces = 6;
const upperExponent = 99;

export type AnswerFormat = { text: string; approximate: boolean };

const displayMinus = (text: string) => text.replace(/-/g, "−");

export function answerFormats(referenceText: string): {
  ordinary: AnswerFormat | null;
  scientific: AnswerFormat;
} {
  const reference = new Decimal(referenceText.replace(/−/g, "-"));
  let compact = reference.toSignificantDigits(
    fractionalPlaces + 1,
    Decimal.ROUND_HALF_EVEN,
  );
  if (compact.e > upperExponent) {
    // Keep the shortened answer within the same range as the reference value.
    compact = reference.toSignificantDigits(
      fractionalPlaces + 1,
      Decimal.ROUND_DOWN,
    );
  }
  return {
    ordinary:
      reference.decimalPlaces() <= fractionalPlaces
        ? { text: displayMinus(reference.toFixed()), approximate: false }
        : null,
    scientific: {
      text: displayMinus(compact.toExponential().replace("e+", "e")),
      approximate: !compact.eq(reference),
    },
  };
}

export function announceAnswer({ text, approximate }: AnswerFormat): string {
  const [coefficient, exponent] = text.split("e");
  const spoken =
    exponent === undefined
      ? coefficient
      : `${coefficient} times ten to the power of ${exponent}`;
  return `Result: ${approximate ? "approximately " : ""}${spoken}`;
}
