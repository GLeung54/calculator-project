# Calculator Requirements and Acceptance Criteria

**Status** · Working baseline for design. The learner confirmed 16 displayed significant digits and memory reset on reload. All acceptance cases are planned.

## Objective and scope

Build a local browser calculator for everyday arithmetic that supports grouped expressions, powers, roots, and a simple memory slot. The local MVP includes decimal precision suitable for routine work with scientific measurements, prompt results, keyboard entry, and an accessible layout. Accounts, cloud storage, calculation history, currency conversion, and additional scientific functions are outside scope. The hosted pilot is a later delivery decision.

## Requirements

| Requirement | Expected behavior | Milestone |
| --- | --- | --- |
| REQ-01 Local workflow | Open the calculator in a local browser. Build an expression using the on-screen keypad, the keyboard, or both. After evaluation, show the result on the same main display line used for entry and move the completed expression to a smaller line above it. Arithmetic runs on the device. | 1 |
| REQ-02 Arithmetic and grouping | Accept signed integers and decimals, including a leading decimal point. Evaluate addition, subtraction, multiplication, and division. Evaluate parentheses first, including nested groups. Multiplication and division have equal precedence, as do addition and subtraction. Evaluate each of those pairs from left to right. | 1 |
| REQ-03 Input, errors, and recovery | Provide on-screen buttons for digits, the decimal point, four arithmetic operators, both parentheses, equals, Delete, and Clear. Support entering and evaluating expressions by keyboard and by pointer or touch. After a mouse click on an entry button, typing can resume at the updated insertion point. Keyboard users can navigate to and activate buttons. Clear resets the current expression, result, and error. Delete removes the preceding character when the caret is at the end. Invalid syntax and division by zero produce a specific message and leave the expression available for correction. Blank input leaves the display ready for entry. | 1 |
| REQ-04 Powers | Support user-entered integer and decimal exponents. Powers associate right to left and bind before a leading minus unless the negative base is grouped. Support zero and negative exponents where defined. Report a domain error for zero raised to zero, zero raised to a negative exponent, or a negative base with a non-integer exponent. | 2 |
| REQ-05 Roots | Support a user-entered whole-number root index of at least 2. Accept positive radicands and zero, and negative radicands for odd indices. Explain an invalid index or a result outside the real-number domain. Roots can participate in larger expressions. | 2 |
| REQ-06 Precision and range | Accept up to 16 significant digits per numeric literal, including scientific notation. Display up to 16 significant digits using round-to-nearest with ties to even. Carry additional working precision through a calculation and when storing or recalling a result. Support zero and nonzero magnitudes from 1e−99 inclusive to 1e100 exclusive. Report out-of-range inputs or final results, including a result that rounds beyond the upper limit. Trim unnecessary trailing decimal zeros. | 2 |
| REQ-07 Memory | Provide one slot with clearly labeled Store, Recall, and Clear Memory controls and a visible indication when a value is stored. Store saves the latest successful result for the current expression. Recall inserts the stored value as a single operand at an empty entry or where an operand is expected. Provide guidance if the slot is empty or the insertion point cannot take an operand. The main Clear control preserves memory. Clear Memory empties the slot. A new or reloaded tab starts with an empty slot. An invalid or edited expression cannot replace the stored value until it has been evaluated successfully. | 3 |
| REQ-08 Usability and accessibility | Make every operation available by keyboard and pointer or touch. Provide meaningful accessible names, a logical tab order, visible focus, and programmatically announced results, errors, and memory status. Keep the entire workflow usable at narrow and wide widths. [WCAG 2.2](https://www.w3.org/TR/WCAG22/) | 3 |
| REQ-09 Responsiveness | For representative arithmetic, power, and root expressions, show the result or error within 100 ms at the 95th percentile on the agreed reference device and browser, once the local production build is loaded. | 3 |
| REQ-10 Expression limits | Per evaluation, allow up to 20 operations, 10 levels of nesting, and 512 characters. Each arithmetic operator, unary sign, power operator, or root counts as one operation. Parentheses do not count as operations, and a sign inside scientific notation is part of the number. Each open group or root call adds a nesting level. If a limit is exceeded, explain which one and leave the expression editable. | 1, with powers and roots added in 2 |
| REQ-11 Continue from result | After a successful evaluation, an arithmetic operator starts a new expression using the result as its first operand. An opening parenthesis starts a group with the result inside. The decimal point starts editing the displayed value and appends a point to a whole number in ordinary notation. A digit, paste, closing parenthesis, repeated equals, or moving focus alone preserves the expression and result. On-screen Delete and keyboard Backspace erase the last character of the displayed value and make it editable. Clear empties the entry. Activating the smaller previous-expression line restores it to the main line for editing. When carrying a value into an operation or group, preserve its working precision and count it as one operand. Apply the operator behavior to powers when added. | 1, with powers and working-precision verification in 2 |

## Acceptance cases

`root(index, value)` describes the operation in these examples. The control and entry syntax will be settled in design. Spaces are optional in the expressions shown. ASCII keyboard equivalents `*` and `/` are valid for multiplication and division.

### Milestone 1 Local proof of concept

| Test ID | Requirement | Input or action | Expected outcome |
| --- | --- | --- | --- |
| AC-01 | REQ-01 | Start the documented local app and build `24 ÷ (2 + 4)` using only the on-screen buttons. Press equals. | The expression is visible on the main display line as it is entered. Equals displays `4` on that line and moves the completed expression to the smaller line above. |
| AC-02 | REQ-02 | Evaluate `9 − 4`, `6 × 7`, and `12 ÷ 3`. | Results are `5`, `42`, and `4`. |
| AC-03 | REQ-02 | Compare `2 + 3 × 4` and `(2 + 3) × 4`. | Results are `14` and `20`. |
| AC-04 | REQ-02 | Compare `24 ÷ 2 + 4` and `24 ÷ (2 + 4)`. | Results are `16` and `4`. |
| AC-05 | REQ-02 | Evaluate `(18 − 6) ÷ (1 + (2 × 2))`. | The result is `2.4`. |
| AC-06 | REQ-02 | Evaluate `24 ÷ 4 × 2` and `10 − 3 + 2`. | Results are `12` and `9`, showing left-to-right evaluation for equal precedence. |
| AC-07 | REQ-02 | Evaluate `0.1 + 0.2` and `(.5 + .25) ÷ (−.5)`. | Results are `0.3` and `−1.5`. |
| AC-08 | REQ-03 | Evaluate `8 ÷ (3 − 3)`. Select the last `3`, click keypad `1`, and press Enter. | The first attempt explains division by zero beside the expression and keeps it editable. The keypad correction makes `8 ÷ (3 − 1)`. Enter shows `4` and clears the error. |
| AC-09 | REQ-03 | Evaluate `(2 + 3`, `2 +`, and `1.2.3` separately. | Each attempt reports invalid input and leaves the expression editable. |
| AC-10 | REQ-03 | Type `12+34`, press Backspace once, then Enter. Clear with the on-screen button. Enter `2*` by keyboard, build `(6 − 3.5)` using the keypad, then press the on-screen Delete once followed by equals. Add the closing parenthesis with the keypad and press equals again. | The keyboard-only expression returns `15`. In the mixed entry, Delete removes the closing parenthesis, the first evaluation reports invalid input, and restoring the parenthesis returns `5`. |
| AC-11 | REQ-03 | After a result and again after an error, select Clear and then evaluate with the entry blank. | Entry, result, and error reset. The calculator remains ready for new input. |
| AC-38 | REQ-10 | Evaluate a sum of twenty-one `1`s joined by twenty plus signs. Replace the entry with a sum of twenty-two `1`s and evaluate. Remove the final `+ 1` from that entry and retry. | The allowed sum gives `21`. The extra operation produces a limit message. The corrected sum gives `21` again. |
| AC-39 | REQ-10 | Wrap `1 + 2` in ten pairs of nested parentheses and evaluate. Replace the entry with eleven pairs and evaluate. Remove one pair and retry. | Ten levels give `3`. Eleven levels produce a nesting limit message and preserve the entry. Removing a pair gives `3` again. |
| AC-40 | REQ-10 | Paste `1+2` with enough spaces before the plus sign for a total length of 512 characters. Clear, then repeat with a total of 513 characters. Delete one space and retry. | The first expression gives `3`. The second produces a length limit message and preserves the text. Removing a space gives `3` again. |
| AC-41 | REQ-11 | Enter `1 + 2` and press Enter. Try a keypad digit, a typed digit, paste, repeated equals, and moving focus by Tab without activating a control. Then press keypad `+`, enter `3`, and press equals. Type `* 2` and press Enter. | The first expression and result stay intact through the initial actions. The next results are `6` and `12`. Each new expression starts with the immediately preceding result. |
| AC-42 | REQ-10, REQ-11 | Continue the twenty-operation sum from AC-38 with `+ 1`. Separately, evaluate `1 − 3` and continue with twenty additions of `1`. Then clear and type the equivalent expression starting with a literal `−2`. | The first continuation gives `22`. The second uses twenty operations and gives `18`. The typed expression exceeds the operation limit because the typed unary minus counts. |
| AC-46 | REQ-11 | Evaluate `1 + 2`, then press on-screen Delete. Enter `40 + 2` and evaluate. Press Backspace, type `9`, and press Enter. Separately, evaluate `1 − 3`, press on-screen Delete, then Backspace. | Delete erases the one-digit result. The next result is `42`. Backspace leaves editable `4` and clears the prior result feedback. The next result is `49`. For `−2`, the first deletion leaves just `−` and the second empties the field. |
| AC-47 | REQ-11 | From result `42`, press `)` and then `(`. Complete the group with `+ 3)` and evaluate. Separately, press decimal point after `42` and after `4.2`, then press `5` and evaluate each. Finally, evaluate `1 + 2`, activate the smaller previous-expression line, select its `2`, and replace it with `4`, and reevaluate. | Closing parenthesis alone preserves the result. Opening parenthesis starts `(42` and the completed group gives `45`. Decimal entry gives `42.5` and `4.25`. The explicit edit of the prior expression gives `5`. |
| AC-48 | REQ-03 | Type `2+`, click keypad `3`, and press Enter without clicking the expression. Then clear, type `12+34`, select `34`, click keypad `5`, type `*2`, and press Enter. | The first calculation runs once and gives `5`. The second expression is `12+5*2` or its symbol equivalent and gives `22`. |

**Exit evidence** · Run the proof of concept locally and save observed results for all 19 cases. Demonstrate grouped division, decimal output, error recovery, and continuing from or erasing a result.

### Milestone 2 Powers roots and precision

| Test ID | Requirement | Input or action | Expected outcome |
| --- | --- | --- | --- |
| AC-12 | REQ-04 | Evaluate `2^5`, `2^(1 + 2)`, `2^0`, `2^(−3)`, and `9^0.5`. | Results are `32`, `8`, `1`, `0.125`, and `3`. |
| AC-13 | REQ-04 | Evaluate `2^3^2`, `(2^3)^2`, `−2^2`, and `(−2)^2`. | Results are `512`, `64`, `−4`, and `4`. |
| AC-14 | REQ-04 | Evaluate `0^2`, `0^0`, `0^(−1)`, and `(−9)^0.5`. | The first result is `0`. Each remaining expression produces a domain error. |
| AC-15 | REQ-05 | Evaluate `root(2, 81)`, `root(3, 27)`, `root(5, 32)`, and `root(3, 0)`. | Results are `9`, `3`, `2`, and `0`. |
| AC-16 | REQ-05 | Evaluate `root(3, −27)` and `root(2, −9)`. | The first result is `−3`. The second produces a real-number domain error. |
| AC-17 | REQ-05 | Try indices `1`, `0`, `−2`, and `2.5` with radicand `16`. | Each attempt explains that the root index must be a whole number of at least 2. |
| AC-18 | REQ-04, REQ-05 | Evaluate `(root(3, 27) + 1)^2 ÷ (2 + 2)`. | The result is `4`. |
| AC-49 | REQ-04, REQ-05 | Build `2^5 + root(3, 27)` using the on-screen power and root buttons, including selecting both root positions. Repeat using only the keyboard. | Both paths give `35`. The completed expression moves to the smaller line above the answer. |
| AC-19 | REQ-06 | Evaluate `1 ÷ 3`, `2 ÷ 3`, and `root(2, 2)`. | Results are `0.3333333333333333`, `0.6666666666666667`, and `1.414213562373095`. |
| AC-20 | REQ-06 | Evaluate `(1 ÷ 3) × 3` and `0.10 + 0.20`. | Results display as `1` and `0.3`. |
| AC-21 | REQ-06 | Evaluate `1 + 5e-16` and `1.000000000000001 + 5e-16`. | The even final digit wins each tie. Results display as `1` and `1.000000000000002`. |
| AC-22 | REQ-06 | Evaluate `1.234567890123456e-20 × 2`, `1e-99`, and `9e99`. | Results represent `2.469135780246912e-20`, `1e-99`, and `9e99` in readable scientific notation. |
| AC-23 | REQ-06 | Evaluate `1e100`, `9e99 × 2`, `1e-99 ÷ 10`, and `9.999999999999999e99 + 5e83`. | Each attempt reports that the input or result is outside the supported range, including the final example that rounds up to `1e100`. |
| AC-24 | REQ-06 | Enter `1.2345678901234567` as a numeric literal and evaluate. | The calculator explains the 16-significant-digit input limit. |
| AC-43 | REQ-06, REQ-11 | Evaluate `1 ÷ 3`, then press multiplication, enter `3`, and evaluate. | The first display shows `0.3333333333333333`. The next display shows `1` using the previous working-precision value. |
| AC-44 | REQ-04, REQ-11 | Evaluate `1 − 3`, then enter the power operator and `2` and evaluate. | The calculator uses the whole result `−2` as the base and gives `4`. |
| AC-45 | REQ-04, REQ-05, REQ-10 | Evaluate `root(2, 1^2)` plus eighteen terms of `1`. Repeat with one more addition. | The first expression uses 20 operations and gives `19`. The extra addition produces the operation limit message. |

**Exit evidence** · Record passing checks for AC-12 through AC-24, AC-43 through AC-45, and AC-49. Rerun the earlier cases. Demonstrate a combined expression and recover from an invalid root.

### Milestone 3 Memory and local MVP verification

| Test ID | Requirement | Input or action | Expected outcome |
| --- | --- | --- | --- |
| AC-25 | REQ-07 | Calculate `6 × 7`, select Store, select Clear, then Recall. Finish the expression with `÷ 2` and evaluate. | The memory indicator survives Clear. Recall inserts `42` and the result is `21`. |
| AC-26 | REQ-07 | Store `−2`. Clear the entry, enter `3 +`, select Recall, append `^2`, and evaluate. | Recall treats the negative value as one operand. The result is `7`. |
| AC-27 | REQ-07 | Store `42`, then evaluate and Store `0`. Clear the entry and select Recall. | The indicator shows a stored value, and Recall inserts `0`. |
| AC-28 | REQ-07 | With a value stored, attempt Store after editing a successful expression without evaluating it, then after a calculation error. Clear and Recall. | Neither attempt replaces memory. Recall still inserts the original value. |
| AC-29 | REQ-07 | Store `1 ÷ 3`, clear the entry, Recall, then multiply by `3`. | The result displays as `1`, showing that recall kept additional working precision. |
| AC-30 | REQ-07 | Try Recall with an empty slot. Then store a value and try Recall directly after typing `12`. | The calculator explains why each recall is unavailable and preserves the current entry. |
| AC-31 | REQ-07 | Clear Memory after storing a value. Store again and open a new tab, then reload the original tab. | Clear Memory empties the slot. Each new or reloaded tab starts with empty memory. |
| AC-32 | REQ-08 | Complete grouped arithmetic, a power and a root, store and recall, and an error recovery using only the keyboard. Tab forward and backward through controls. | Each workflow is usable, the order is logical, focus is visible, and the user can leave each control. |
| AC-33 | REQ-08 | Use a screen reader to identify controls, calculate, trigger an error, and store and clear memory. | Controls have meaningful names. Result, error, and memory changes are announced without moving the user’s focus. |
| AC-34 | REQ-08 | At 320 and 1280 CSS pixels wide, use pointer or touch to exercise the operations, memory, and error recovery. | Controls and feedback stay usable, including with a long result, without page-level horizontal scrolling. |
| AC-35 | REQ-09 | On the reference device and browser, measure from the evaluate action to visible feedback for AC-05, AC-08 (`8 ÷ (3 − 3)`), AC-13 (`2^3^2`), and AC-19 (`root(2, 2)`). Measure ten warmed runs for each example against the local production build. | The 95th percentile across the 40 runs is at most 100 ms. Record the device, browser, method, and observed result. |
| AC-36 | REQ-01 | Run the local production build, disconnect internet access while keeping the local server running, reload, and calculate. Check requests during arithmetic and memory use. | The calculator works without reaching an external service, and calculations and memory values stay on the device. |
| AC-37 | REQ-08 | Inspect text, controls, and feedback for contrast. Zoom the browser to 200% and repeat grouped division and memory recall. | Normal text has at least 4.5:1 contrast, large text at least 3:1, and required visual cues for controls at least 3:1 against adjacent colors. The workflows stay usable at 200%. |

**Exit evidence** · Record results for the full suite against the local production build. Include automated regression results, manual browser and accessibility checks, and measured responsiveness. Log open defects and their disposition before deciding whether to share a hosted pilot.

## Requirements decisions

| Decision | Status and behavior |
| --- | --- |
| Precision and range | The learner approved 16 displayed significant digits. The stated numeric range, rounding rule, and additional working precision are the baseline for design and verification. |
| Powers and roots | Use real-number results and whole-number root indices of at least 2. Use the root operation for odd roots of negative numbers. |
| Memory lifetime | The learner approved memory reset on reload. Use one value per open tab. Clear Memory erases it. The main Clear control resets the calculation and preserves memory. |
| Response target | Use 100 ms at the 95th percentile for the representative workload. Confirm the reference device and browser during design. |
| Expression size | Use 20 operations per evaluation as the starting proposal. The accompanying 10-level nesting and 512-character limits are proposed defaults. |

The requirement IDs in each case provide traceability. The [Phase 3 design](phase-3-design.md) maps the cases to engine, interface, browser, and manual checks. Record actual results during verification.
