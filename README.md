# Calculator Project

A small everyday calculator and a first project in agentic software development. The local proof of concept supports on-screen buttons and keyboard entry and evaluates expressions in the browser.

## Run locally

Use Node.js 24.15 or later in the Node 24 series. From the project folder, run:

```sh
npm ci
npm run dev
```

Keep the server command running while you use the calculator. Open the URL printed in the terminal, usually [the local calculator](http://127.0.0.1:5173).

For a production preview, run `npm run build` followed by `npm run preview`, then open the URL printed by Vite, usually [the local preview](http://127.0.0.1:4173). If a previously opened preview is blank or reports a connection error, start the server again and reload that URL.

Run `npm test` for unit and component tests. For browser tests, run `npx playwright install chromium`, then `npm run build` and `npm run test:browser`. To use installed Google Chrome, run `PLAYWRIGHT_CHANNEL=chrome npm run test:browser`.

## Start here

| Document                                             | What to use it for                                                         |
| ---------------------------------------------------- | -------------------------------------------------------------------------- |
| [Project brief](docs/project-brief.md)               | Original goals and the software development lifecycle we agreed to follow. |
| [Phase 1 planning](docs/phase-1-planning.md)         | Scope, risks, and why we chose a local browser prototype.                  |
| [Phase 2 requirements](docs/phase-2-requirements.md) | Expected calculator behavior, acceptance cases, and milestone boundaries.  |
| [Phase 3 system design](docs/phase-3-design.md)      | Keypad sketch, app architecture, and verification plan.                    |
| [Hosted pilot plan](docs/hosted-pilot-plan.md)       | Deployment requirements, hosting setup, and launch checks.                 |
| [Working agreements](AGENTS.md)                      | Guidance for people and agents working in this repository.                 |

## Current status

Milestone 1 is implemented. All 19 acceptance cases have passing automated evidence for grouped decimal arithmetic, keypad and keyboard input, error recovery, expression limits, and continuing from a result. See the [milestone 1 verification record](docs/milestone-1-verification.md).

The calculator uses the [final keypad layout](docs/images/calculator-full-ui-v4.png). Use `^` for powers and `e` or EXP for scientific notation. To take the cube root of eight, enter `8`, press Root or `r`, enter `3`, and evaluate. The display shows `root(8, 3)`, which you can also type directly. Powers use superscripts and support up to two nested levels per calculation.

Milestone 2 was built from checkpoint `2d227c8` and passed independent automated verification for all 17 acceptance cases. The Milestone 1 regression checks also passed. See the [Milestone 2 verification record](docs/milestone-2-verification.md) for the implementation checks.

Sprint 1 fixes decimal editing of scientific answers, blocks a third nested power at the operation limit, and preserves the selection when paste rejects an unsupported format. See the [Sprint 1 handoff](docs/completion-plan-2026-11-24.md#sprint-1-handoff).

Sprint 2 adds tab-local memory and compact answers. Each recalled operand retains its working precision, and the answer line marks shortened values with `≈`. See the [Sprint 2 handoff](docs/completion-plan-2026-11-24.md#sprint-2-handoff) for verification.

**Next step** · Sprint 4 final verification and GitHub Pages setup. Public source is approved and the release workflow is prepared locally. Connect the public GitHub repository, finish local verification, then check the deployed build on a physical phone before sharing the link. See the [Sprint 4 release checklist](docs/completion-plan-2026-11-24.md#sprint-4-release-checklist).

For a new chat, open this project folder and ask it to read this README and the document relevant to the task. Give it one outcome to work toward, such as a read-only review of the proof-of-concept acceptance cases.
