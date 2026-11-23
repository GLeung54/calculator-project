# Calculator v1.0 Planning and Feasibility

**Status** · Local browser proof of concept selected. Broader delivery format open.

## Project charter

Build a small, responsive calculator for everyday arithmetic. Users should be able to group calculations with brackets, save and recall a value, and calculate powers and roots with an exponent or root index they specify. Results should appear promptly and offer enough decimal precision for routine work with scientific measurements. Use the project to practice taking a feature from a written requirement through design, implementation, verification, release, and maintenance.

| Area | Planning position |
| --- | --- |
| Intended users | People doing everyday calculations, including keyboard and assistive technology users. Target devices and platforms are open. |
| Project roles | The learner owns product scope and approves phase decisions. Codex acts as technical lead, drafts artifacts, and presents evidence and trade-offs for review. |
| Pilot and release | Start with a local browser proof of concept using on-device arithmetic. Review what it teaches us before building the MVP. Consider static hosting when a shareable link is needed. Broader delivery format is open. |
| Project constraints | Start with planning and requirements. Approve design before implementation. Keep engineering records in version control alongside the source once a repository is established. |
| Budget and schedule | No budget or deadline was supplied. Assume no paid services for v1.0. Estimate implementation after requirements and design resolve the main uncertainties. |

## Proposed release scope

| In v1.0 | Out of v1.0 |
| --- | --- |
| Addition, subtraction, multiplication, and division with decimal input, standard operation precedence, and grouping with parentheses | Additional scientific functions and currency conversion |
| User-defined powers and nth roots, such as `2^5 = 32` and the cube root of `27 = 3` | Calculation history |
| Calculator memory with clear controls for storing, recalling, and clearing a value | User accounts and cloud storage |
| Clear, delete, keyboard entry, actionable calculation errors, and recovery | |
| Prompt calculation results, a responsive layout, and accessible controls, focus, and result or error feedback | |

Phase 2 should specify expression syntax and precedence, editing and error recovery, supported inputs and error cases for powers and roots, and memory behavior. A single memory slot with store, recall, and clear is the working proposal. Whether memory survives closing the app is open.

Turn the precision goal into requirements for significant digits, supported number range, rounding, and display. Include exact decimal examples such as `0.1 + 0.2` and rounded examples such as `1 ÷ 3` and the square root of `2`. Specify when rounding happens so chained calculations and recalled values can be tested. Define calculation responsiveness with a measurable input-to-result target on an agreed device and workload.

## Feasibility assessment

| Area | Finding and follow-up |
| --- | --- |
| Technical | On-device calculation is a plausible starting point. Expression parsing, numeric evaluation, and presentation can be tested independently. Phase 3 should validate the stack and numeric representation against the agreed precision and performance targets. |
| Effort | One calculator view supports short iterations. Expression parsing, numeric edge cases, memory behavior, and accessibility verification drive the practical effort. Estimate after those expectations are documented. |
| Deployment and cost | A locally served browser pilot avoids hosting fees and allows us to test a production build. Static hosting is the proposed next step when other devices or testers need a link. An installable web app or a platform-specific app is an option if installation or offline launch becomes a requirement. Hosting costs and account access for the eventual release are open. |
| Operations | On-device calculation without project-managed accounts or cloud storage limits operational work. Plan for dependency updates, defect triage, release smoke checks, and recovery to a known-good release. |

**Feasibility recommendation** · Proceed to requirements once the proposed scope is accepted. Keep React, TypeScript, Vite, and the proposed testing and CI tools as design candidates.

## Initial risk register

Likelihood and impact are planning estimates. Owners lead the response.

| ID | Risk | Likelihood / impact | Response and owner |
| --- | --- | --- | --- |
| R-01 | Decimal precision, rounding, or display limits yield surprising results | High / High | Agree on examples such as `0.1 + 0.2`, repeating fractions, and long results in Phase 2. Evaluate numeric approaches in Phase 3. Technical lead. |
| R-02 | Ambiguous expressions or unsupported inputs produce inconsistent results | High / High | Agree on test examples for nested parentheses, negative values, powers, roots, and invalid expressions. Learner approves expected behavior, technical lead records it. |
| R-03 | Keyboard or assistive technology users encounter blocked workflows | Medium / High | Define keyboard, focus, and announcement criteria early. Verify a complete calculation and error recovery with manual checks as well as automation. Technical lead. |
| R-04 | Scope expands before the core behavior is stable | Medium / Medium | Put extra features in the backlog. Review impact on release criteria before accepting a scope change. Learner. |
| R-05 | Hosting or CI access delays release | Medium / Medium | Validate account and publishing prerequisites during design. Keep a local production build available for verification. Technical lead. |
| R-06 | Memory controls are hard to understand or lose a value unexpectedly | Medium / Medium | Agree on what the controls are called, when memory clears, and how the app indicates a stored value. Verify with a store-and-recall workflow. Technical lead. |

## Iterations and quality gates

Use short vertical slices after design approval. The first slice should take one calculation from input to result through the UI and engine with tests. Subsequent slices can add precedence and grouping, powers and roots, memory, and broader editing and error handling. Define accessibility criteria early and verify them as each workflow is added.

Keep one traceability table linking requirement IDs, acceptance criteria, and test IDs, with test evidence added as checks run. Use a short decision record for choices that change behavior, cost, or architecture. A structured self-review can cover changes that lack a second reviewer. Record who reviewed the change and which checks ran.

| Phase | Proposed exit evidence |
| --- | --- |
| 1. Planning | Charter, scope, constraints, feasibility, risks, and release success criteria are documented. The learner accepts or revises v1.0 scope. |
| 2. Requirements | The learner approves uniquely identified requirements, user stories, and measurable acceptance criteria. Important interaction and numerical examples have agreed outcomes. |
| 3. Design | Architecture, UI flow, input state, numeric behavior, stack, and deployment path are reviewed against the requirements. Implementation is authorized. |
| 4. Implementation | Incremental changes are committed and reviewed. The production build, static checks, and relevant automated tests pass in CI. |
| 5. Verification | Test results cover the acceptance criteria. The record includes automated, accessibility, and usability checks plus disposition of open defects. |
| 6. Deployment and release | The approved build is delivered through the selected channel. The released build passes smoke checks, and release notes and recovery steps are recorded. |
| 7. Operations | Ongoing work has a backlog, a triage process, and a maintenance owner. Each update uses checks proportionate to its impact. |

Requirements and design can be revisited when new evidence changes the expected behavior. Update the affected acceptance criteria and tests, and review material scope changes with the learner.

## Proposed v1.0 release success criteria

- Every in-scope requirement has an acceptance criterion and passing verification evidence.
- The production build, formatting and lint checks, and unit, component, and browser test suites pass in CI.
- Manual checks cover mobile and desktop usability, keyboard operation, visible focus, and assistive technology feedback for results and errors. Phase 2 defines the supported environments and check details.
- No open defect blocks an in-scope workflow. Any other known release defects have a recorded disposition.
- The released build passes smoke checks for grouped arithmetic, memory recall, and error recovery. Release notes and a maintenance backlog are available.

## Phase 1 gate status

The learner has defined the objective, expanded the feature scope, and selected the local browser proof of concept as the first milestone. Phase 2 will document and review the proof-of-concept requirements and acceptance examples. The broader v1.0 feature list is the starting point for MVP requirements.

### First milestone

The proof of concept will let users enter the same editable expression by pressing on-screen calculator buttons or using a keyboard. It includes grouped division, decimal results, and error recovery. The [Phase 2 requirements](phase-2-requirements.md) map the full acceptance suite to three milestones, ending with memory and local MVP verification. The [Phase 3 design](phase-3-design.md) shows the proposed keypad and describes the local run setup, calculation approach, component boundaries, and verification plan.
