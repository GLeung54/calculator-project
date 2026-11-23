# Milestone 1 verification

Verified on November 22, 2026 using Node.js 24.18.0 on Apple silicon. All 19 Playwright tests passed in headless Google Chrome 157.0.8103.79 against the local Vite production preview. All 36 Vitest engine, state, and React component tests passed. TypeScript, the Vite build, ESLint, and the Prettier check also passed.

| Case | Check | Observed outcome |
| --- | --- | --- |
| AC-01 | Chrome | Keypad entry showed `24÷(2+4)`. Equals displayed `4` in the same field and moved the expression above it. |
| AC-02 | Engine | Subtraction, multiplication, and division returned `5`, `42`, and `4`. |
| AC-03 | Engine | Multiplication precedence gave `14`; grouping changed the result to `20`. |
| AC-04 | Engine, Chrome | Ungrouped division gave `16`. Grouped keyboard entry gave `4` with both Enter and `=`. |
| AC-05 | Engine | The nested expression returned `2.4`. |
| AC-06 | Engine | Equal-precedence operations evaluated left to right and returned `12` and `9`. |
| AC-07 | Engine | Decimal expressions returned `0.3` and `−1.5`. |
| AC-08 | Engine, Chrome | Division by zero kept the entry editable. A keypad replacement followed by Enter returned `4` and cleared the error. |
| AC-09 | Engine, React | Each malformed expression showed syntax feedback and stayed editable. |
| AC-10 | React | Backspace made the keyboard calculation return `15`. Keypad Delete removed the closing parenthesis, and restoring it recovered the result `5`. |
| AC-11 | React | Clear emptied the entry and feedback after an answer and after an error. Blank equals left the display ready for input. |
| AC-38 | Engine, React | Twenty operations returned `21`. The next operation triggered the limit, and removing it returned `21` again. |
| AC-39 | Engine, React | Ten levels returned `3`. Eleven triggered the limit, and removing one pair returned `3` again. |
| AC-40 | Engine, Chrome | A 512-character clipboard paste returned `3`. The 513-character paste stayed editable with a length error. Removing one space returned `3`. |
| AC-41 | Chrome | Digit entry, paste, repeated equals, and Tab preserved the answer. Continuing with keypad addition and keyboard multiplication returned `6` and `12`. |
| AC-42 | State | Continuing the long sum returned `22`. Continuing from `−2` with twenty additions returned `18`. Typing the equivalent negative literal exceeded the operation limit. |
| AC-46 | React, Chrome | Delete and Backspace edited the displayed result. The corrected expression gave `49`, and two deletions erased a negative result. |
| AC-47 | Chrome | Grouping returned `45`. Decimal continuation gave `42.5` and `4.25`. Restoring and editing the previous expression returned `5`. |
| AC-48 | Chrome | Mouse entry preserved the insertion point for subsequent typing. Mixed entry returned `5` and `22`. |

Chrome also verified forward and reverse Tab navigation, native Enter and Space activation of a keypad button, and touch-emulated keypad use and long-expression editing at 320 CSS pixels without page-level horizontal scrolling.

The final-layout check verified that Equals spans the bottom two rows and that the visible power, root, and memory controls are disabled and skipped during keyboard navigation.

Click-free startup entry, Backspace, and Enter passed in Chrome, Firefox 159.0, and WebKit 27.2 with autofocus enabled, blocked on load, and blocked throughout. The in-app preview also accepted typing and Enter immediately after opening.

Chrome, Firefox, and WebKit verified that typing shows the math symbols, that the completed expression retains them, and that typing letters preserves the selection. Chrome also verified operator formatting on paste and selection preservation when pasted text is rejected.

The project owner tried the local preview and reported that the walkthrough worked as expected. Physical touch devices and screen-reader announcements still need manual checks as part of local MVP verification. The complete precision and range contract belongs to milestone 2. Milestone 1 uses decimal.js with 1,100 working significant digits and displays up to 16. Answers display as ordinary decimals where practical, with scientific notation for extreme magnitudes. Direct scientific-notation entry is deferred to milestone 2.
