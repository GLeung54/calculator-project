# Calculator System Design

**Status** · Proposed for review. First implementation milestone is the local browser proof of concept.

The [requirements and acceptance criteria](phase-2-requirements.md) define three milestones. This design sets the boundaries for all three and details the smallest build first.

## Interface

Start with an editable expression display, a clickable and tappable keypad, and a result or error area. The keypad and keyboard edit the same expression. Show it in full as the user builds it so they can check which terms are inside parentheses.

```text
Calculator

Expression  [ 24 ÷ (2 + 4)           ]
Result      4

[ 7 ] [ 8 ] [ 9 ] [ ÷ ] [   (   ]
[ 4 ] [ 5 ] [ 6 ] [ × ] [   )   ]
[ 1 ] [ 2 ] [ 3 ] [ − ] [ Delete ]
[ 0 ] [ . ] [ = ] [ + ] [ Clear  ]
```

Enter and the on-screen equals button submit the same expression. Keypad buttons insert at the caret or replace the selection. Backspace and the on-screen Delete button remove the character before the caret or the selection. Clear empties the expression and returns focus to it. An evaluation error appears in the feedback area with the expression still editable. A new edit clears stale feedback. Use a labeled input and native buttons with visible focus from the first milestone.

After a successful calculation, pressing an operator on the keypad or typing it at the end starts a new expression using the result. For example, `1 + 2` then equals shows `3). The next `+` starts `3 +`. Entering `1` then equals shows `4`. The controls pass the previous working-precision value to the engine as a single operand and show its formatted value in the field. Editing the displayed operand directly switches that operand back to ordinary entered text. Enter and equals share the same outcome.

Milestone 2 adds power and root buttons to the keypad. The keyboard can enter `2^5` for a power and `root(3, 27)` for a cube root. Provide brief guidance for the root index and radicand. Milestone 3 adds a labeled memory row and verifies the complete interface for accessibility and responsive use.

## Architecture

```text
React interface
    |
Calculator state and editing
    |
Expression tokenizer and parser
    |
Decimal evaluator and result formatter
```

| Boundary | Responsibility |
| --- | --- |
| React interface | Labels, expression input, button and keyboard events, feedback, and responsive layout. |
| Calculator state and editing | Own the current expression, its evaluation status, and the last successful value for that expression. Add the memory slot in milestone 3. Editing invalidates the previous result for Store. Clear resets the active calculation. |
| Expression parser | Recognize the supported numbers, operators, parentheses, and root syntax. Accept keyboard spellings for arithmetic. Keep source positions for useful syntax errors and evaluate precedence with a small set of parser rules. |
| Decimal evaluator | Evaluate valid expressions, classify arithmetic errors, and return the working decimal value and formatted display value. The evaluator has no browser dependencies. |

The browser is the environment that runs the interface, state, and engine on the device. The local development server or a future host supplies the app files. Both keypad and keyboard inputs follow the same state and calculation path.

The parser and evaluator use an explicit grammar. Multiplication and division share a precedence level and run left to right, as do addition and subtraction. A later power rule associates right to left and binds before an ungrouped leading minus. A root is an expression operand. Implicit multiplication and other shorthand stay outside the first build. Return structured success and error results so the interface can explain invalid input and domain errors consistently.

Before evaluation, check the source length. Count operations as the parser recognizes them, and check nesting as each group opens. Return a specific limit error as soon as one is exceeded. Check the currently submitted expression, including any portion pasted into the field.

## Technical decisions

| Decision | Rationale and follow-up |
| --- | --- |
| TypeScript, React, and Vite | Keep the proposed stack. A static Vite build gives us a local preview and a path to later hosting. A single React view is enough for this project. Use npm and commit the lockfile once dependencies are installed. [Vite guide](https://vite.dev/guide/) |
| Decimal arithmetic | Use `decimal.js` as the implementation candidate. Read literals as decimal strings, keep extra working precision, and round the final display to 16 significant digits with ties to even. Check input and output range explicitly. Begin with enough working precision to retain small terms when inputs span the proposed range. Validate it against cancellation, range boundaries, powers, and roots before fixing the working precision. The first probe should include `(1 + 1e-99) - 1` once scientific notation is available. [decimal.js API](https://mikemcl.github.io/decimal.js/) |
| Memory lifetime | Hold the working value in React state, scoped to the open page. Recall inserts it as a single operand and preserves the calculation precision even when its visible label is rounded. Reload and a new tab start empty. |
| Local delivery | Use the loopback interface for development and preview the production build locally for acceptance. The browser loads the built assets and evaluates the expression on the device. No remote hosting is needed for the first milestone. [Vite deployment guide](https://vite.dev/guide/static-deploy.html) |
| Engineering workflow | Use local Git and small commits. Run TypeScript checks, ESLint, and Prettier locally. Introduce GitHub Actions when the project has a GitHub remote. |

## Verification plan

| Acceptance cases | Evidence to collect |
| --- | --- |
| AC-01 to AC-11 | Vitest engine tests for arithmetic, precedence, and invalid input. React Testing Library checks for keypad entry, editing, and feedback. Playwright smoke tests for keypad-only grouped division and a mixed keyboard and keypad recovery workflow. |
| AC-12 to AC-24 | Parameterized engine tests for powers, roots, rounding, precision and range boundaries. Browser check for entering an expression that combines advanced operations. |
| AC-25 to AC-31 | Component tests for Store, Recall, display precision, and clearing. Browser tests for reload and new-tab behavior. |
| AC-32 to AC-34, AC-37 | Browser and manual checks for keyboard, screen reader, touch, layout, zoom, and contrast. |
| AC-35 to AC-36 | Run the production build locally. Record the reference browser, device, and result timing. Verify that calculation and memory work without internet access. |
| AC-38 to AC-42 | Engine tests at each expression limit. Component and browser checks for limit recovery and chained results using the keypad and keyboard. |
| AC-43 to AC-45 | Engine and component checks for working-precision continuation, negative results as a single operand, and counting powers and roots. |

Use the development computer and a local Chromium browser as the initial reference environment. Record the hardware and browser version when measuring performance. Playwright is for browser workflows and repeatable checks. Screen-reader behavior is verified manually. [Vitest guide](https://vitest.dev/guide/) · [React Testing Library](https://testing-library.com/docs/react-testing-library/intro/) · [Playwright guide](https://playwright.dev/docs/intro)

## First implementation milestone

1. Create the local build and test setup. Get one expression from the on-screen keypad or the keyboard to the engine and back to the result area.
2. Extend the expression rules to grouped and signed decimal arithmetic. Verify precedence, including grouped division.
3. Add deletion, clear, expression limit checks, error recovery, and continuation from a result. Run AC-01 through AC-11 and AC-38 through AC-42. Demonstrate the browser workflow using the local production build.

The learner confirmed that the first interface should support on-screen buttons and typing. The keypad layout is a proposed arrangement for the design review. The acceptance table remains the exit gate for the proof of concept. The numeric dependency and working-precision choice will be checked during implementation. No implementation or verification results are recorded here.
