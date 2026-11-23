# Calculator System Design

**Status** · UI sketch reviewed. The local browser proof of concept is the first implementation milestone.

The [requirements and acceptance criteria](phase-2-requirements.md) define three milestones. This design sets the boundaries for all three and details the smallest build first.

## Interface

Use a tall calculator panel with one shared display and a clickable and tappable keypad. While entering a calculation, the expression occupies the main line. After Enter or equals succeeds, the answer takes that same spot and the completed expression moves to a smaller line just above it within the display. Provide accessible names for the entry and result states and announce the new answer. For long expressions, allow scrolling within the field and keep the caret visible as the user edits. Use a four-column main keypad at both desktop and narrow widths.

Use the [full calculator mockup](images/calculator-full-ui-v4.png) from milestone 1 onward. Show the planned power, root, and memory controls in their final positions as disabled buttons until their respective milestones.

Focus the expression field when the calculator opens. If a browser or preview blocks autofocus, accept calculation keys delivered to the page and try to focus the expression field on the first keystroke. Keep Tab navigation and focused controls working normally.

Display multiplication, division, and minus as `×`, `÷`, and `−` as the user enters an expression. Accept the keyboard equivalents `*`, `/`, and `-` in typing and paste. For milestone 1, ignore typed letters and reject pasted text containing unsupported characters while preserving the expression and selection.

Enter in the expression field and the prominent equals button submit the same expression. Keypad buttons insert at the caret or replace the selection. After a mouse click on an entry button, return focus to the field with the caret after the inserted text. Tabbed buttons keep their native Enter and Space activation. On a touchscreen, keep the on-screen keypad usable without requiring the device keyboard to open. Label the backspace symbol with Delete and place Clear next to Delete. Backspace and Delete remove the character before the caret or the selection. Clear empties the expression and makes it ready for entry. Place errors below the expression in the feedback area. For division by zero, use guidance such as “Cannot divide by zero. Change the divisor and try again.” An edit clears stale feedback. Use a labeled input and native buttons with visible focus from the first milestone.

While a successful result is displayed, the next action determines what goes into the expression field.

| Action | Behavior |
| --- | --- |
| Arithmetic operator | Start with the previous result. For example, pressing `+` after `3` starts `3 +`. |
| Opening parenthesis | Pressing `(` after `42` starts `(42` with the caret at the end so the user can finish the group. |
| Decimal point | For `42`, start editable `42.`. For `4.2`, enter editing at the end of `4.2`, ready to extend it. A result in scientific notation also opens for editing as displayed. |
| Digit, paste, closing parenthesis, equals, or Tab into the field | Preserve the expression and result. |
| Delete or Backspace | Edit the displayed value and erase its final character. For example, `42` becomes editable `4` with the caret at the end. Clear empties the entry in one step. |
| Activate the smaller previous-expression line | Restore it to the main line for editing. |

Carrying a result into an operation or group uses the working-precision value as one operand, even if it displays a minus sign. The sign uses one character of the length limit. Typing a signed number or editing the carried value treats the sign as an operation.

### Full calculator layout

The [full calculator mockup](images/calculator-full-ui-v4.png) shows the shared layout across all milestones. The memory row sits immediately below the display. Delete, Clear, power, and root form a four-column utility row. Power and root sit above division and multiplication. Parentheses use a pale tint, editing controls use muted lavender, and operators use blue. The number pad sits below, with subtraction and addition at its right and a two-row equals key at the lower right.

| Control | Planned interaction |
| --- | --- |
| **xʸ** | Enter a base, press the power key, then enter the exponent in the main display. For example, pressing `2`, the power key, and `5` enters `2^5`. |
| **ʸ√x** | Insert a root template in the main display with two editable positions. Enter the root index `y` first, then the value `x` under the root. Both positions can be selected on screen or reached by keyboard. For example, enter `3` and `27` for `root(3, 27)`. Provide short labels while entering the root. |
| **Store**, **Recall**, **Clear Memory** | Store saves the current successful answer. Recall inserts the stored value into the expression as one operand. Clear Memory empties the slot. Show a small `Memory set` indicator while a value is stored. The main Clear button resets the calculation and preserves the stored value. |

After evaluation, the shared display shows the completed expression on the smaller line and the new answer on the main line. The mockup shows `2^5 + root(3, 27)` producing `35`, with an empty memory slot.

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
| AC-38 to AC-42, AC-46 | Engine tests at each expression limit. Component and browser checks for limit recovery, chained results, and erasing a result using the keypad and keyboard. |
| AC-43 to AC-45 | Engine and component checks for working-precision continuation, negative results as a single operand, and counting powers and roots. |
| AC-47 to AC-48 | Component and browser checks for decimal and parenthesis entry after a result, editing the previous expression, and changing between mouse and keyboard without losing the insertion point. |
| AC-49 | Browser check for entering the same combined power and root expression from the keypad and keyboard, then displaying the answer on the shared display. |

Use the development computer and a local Chromium browser as the initial reference environment. Record the hardware and browser version when measuring performance. Playwright is for browser workflows and repeatable checks. Screen-reader behavior is verified manually. [Vitest guide](https://vitest.dev/guide/) · [React Testing Library](https://testing-library.com/docs/react-testing-library/intro/) · [Playwright guide](https://playwright.dev/docs/intro)

### UI usability review

The independent reviewer walked through all five tasks against the sketch. The revised sketch groups the parentheses, gives equals a prominent position, separates Delete from Clear, and makes the result and next available action easier to spot. The review also identified the need to check long-expression editing and error recovery in the browser.

Once a local build works, ask the project owner and, if available, one person seeing it for the first time to try these tasks without a walkthrough. An independent UI reviewer can run the same tasks and check desktop and narrow layouts.

| Task to give the tester | What to observe |
| --- | --- |
| Divide 24 by the sum of 2 and 4 using the on-screen buttons. | Can the tester find both parentheses and equals, and tell the answer from the expression? |
| Calculate 1 plus 2, then add 3 to the answer. | Does the tester discover continuation and understand what remained on screen? |
| Change a displayed answer of 42 to 49 using Delete or Backspace. | Can the tester tell what was erased and where the next digit will go? |
| Type the start of a calculation, click a number, and finish with Enter. | Does input resume where the tester expects, with visible focus during keyboard use? |
| Try to divide by zero, then fix the calculation. | Does the error explain what to change while keeping the expression available? |

Record task completion, any help needed, and exact steps for each observed problem. Capture the browser and viewport for layout findings. As part of the first prototype review, check at 320 CSS pixels that the keypad stays usable, the page does not scroll sideways, and a long expression can be edited inside the field. Fix issues that block a task and repeat the affected task. Touch, focus, layout, and task completion still require a running build.

## First implementation milestone

1. Create the local build and test setup. Get one expression from the on-screen keypad or the keyboard to the engine and back to the result area.
2. Extend the expression rules to grouped and signed decimal arithmetic. Verify precedence, including grouped division.
3. Add deletion, clear, expression limit checks, error recovery, and continuation from a result. Run AC-01 through AC-11, AC-38 through AC-42, and AC-46 through AC-48. Demonstrate and review the interface using the local production build.

The learner confirmed that the first interface should support on-screen buttons and typing. The reviewed keypad layout is the starting point for implementation. The acceptance table remains the exit gate for the proof of concept. The numeric dependency and working-precision choice will be checked during implementation.
