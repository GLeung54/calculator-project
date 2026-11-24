# Milestone 2 verification

Implemented from `2d227c8` and verified on November 22, 2026 using Node.js 24.18.0 on Apple silicon. The full regression run passed 92 Vitest tests and 25 Chrome Playwright tests against the Vite production preview. Nine targeted browser tests passed in Firefox 159.0 and nine passed in WebKit 27.2. TypeScript, the production build, ESLint, Prettier, and `git diff --check` passed.

| Case | Check | Observed outcome |
| --- | --- | --- |
| AC-12 | Engine | Integer, grouped, zero, negative, and decimal exponents gave `32`, `8`, `1`, `0.125`, and `3`. |
| AC-13 | Engine | Right association and unary minus precedence gave `512`, `64`, `−4`, and `4`. |
| AC-14 | Engine | `0^2` gave `0`. Zero with a nonpositive exponent and a negative base with a fractional exponent produced power domain errors. |
| AC-15 | Engine | Square, cube, fifth, and zero roots gave `9`, `3`, `2`, and `0`. |
| AC-16 | Engine | The odd root gave `−3`. The even root of a negative number produced a root domain error. |
| AC-17 | Engine, browser | All four invalid indices produced a whole-number index message. Changing the index from `1` to `2` in the browser returned `4` and cleared the error. |
| AC-18 | Engine | The grouped expression combining a root, power, and division returned `4`. |
| AC-19 | Engine | Results displayed as `0.3333333333333333`, `0.6666666666666667`, and `1.414213562373095`. |
| AC-20 | Engine | The calculations returned `1` and `0.3`. |
| AC-21 | Engine | Both ties rounded to even, giving `1` and `1.000000000000002`. |
| AC-22 | Engine, browser | Scientific results displayed as `2.469135780246912e−20`, `1e−99`, and `9e99`. The keyboard and EXP keypad paths both accepted the lower boundary. |
| AC-23 | Engine, browser | The out-of-range input, two out-of-range results, and result that rounded to `1e100` produced range errors. The browser kept the input editable for correction. |
| AC-24 | Engine | A 17-significant-digit literal produced the 16-digit guidance. |
| AC-43 | State, browser | Continuing from `0.3333333333333333` with multiplication by `3` returned `1` using the working value. |
| AC-44 | State, browser | The carried negative answer raised to `2` returned `4`. A manually typed ungrouped negative base returned `−4`. |
| AC-45 | Engine | The 20-operation expression returned `19`. The 21-operation expression produced the limit message. |
| AC-49 | Browser | The keypad and keyboard paths both returned `35`. The completed expression appeared above the answer, and the keypad path selected both root positions. |

The engine also passed the cancellation probes `(1 + 1e-99) - 1` and `(1e99 + 1e-99) - 1e99`, preserved a result through an out-of-range intermediate product, and checked nesting and operation limits with roots and signed exponents.

Reran all 19 Milestone 1 acceptance cases. Updated regression expectations for the supported syntax and the enabled Power and Root buttons in the tab order.

The November 23 notation update passed 92 Vitest tests, 27 Chrome browser tests, and eight targeted browser tests each in Firefox and WebKit. The browser checks covered superscripts and indexed radicals during entry and after evaluation, directly editing a printed exponent or radicand, and displaying scientific notation as a power of ten.

The radicand-first Root update passed 104 Vitest tests and the full 32-test Chrome suite. Five targeted browser tests passed in Firefox and five in WebKit. AC-50 verified that entering eight before Root gives two after an index of three, including with the keyboard shortcut. AC-51 verified rooting a group inside a longer expression. AC-52 verified using the last answer at working precision and correcting an invalid index.

The function-notation and power-depth update passed 113 Vitest tests, all 33 Chrome browser tests, and 14 targeted browser tests each in Firefox and WebKit. AC-49 through AC-52 now use `root(value, index)` in the entry and previous-expression lines. AC-56 verified that separate powers and two nested levels are accepted, and that a third level produces an editable error.

The November 23 follow-up restored `ʸ√x` on the Root key and changed AC-56 to block a third nested level during entry. All 117 Vitest tests and 33 Chrome browser tests passed. Chrome verified that keyboard, keypad, and paste attempts preserve the previous expression and that the two-level chain still evaluates to `16`.

Manual screen-reader checks, physical touch devices, and formal response-time measurement remain for Milestone 3. Tests cover the documented precision and boundary cases. The evaluator uses finite 256-digit working precision. Extreme intermediate overflow and underflow can produce a range error even when a later operation would bring the mathematical result back in range.
