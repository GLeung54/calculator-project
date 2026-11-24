# Working on Calculator Project

## Start here

Read [README.md](README.md) for the current milestone and next step. Use the [requirements](docs/phase-2-requirements.md) for expected behavior and the [system design](docs/phase-3-design.md) for how the app is organized. The [original brief](docs/project-brief.md) records the starting intent.

## Development environment

- Run commands from the repository root. Use the Node.js version in the [local setup instructions](README.md#run-locally), `npm ci` for a fresh dependency install, and the scripts in [package.json](package.json) for build and verification.
- Use `npm run dev` for development. To verify the production build, run `npm run build` before `npm run preview` or browser tests. Keep Vite bound to loopback. Use the URL printed by the server and reload the production preview after rebuilding.
- Playwright starts its own production preview on the port in [playwright.config.ts](playwright.config.ts). If that port is busy, identify the process before retrying so another agent's test run or a user's preview can finish.
- Run `npm test` for engine, state, and component changes. For changes to keyboard input, focus, selection, or display, also run the affected Playwright workflows. Report the browser used and any checks that could not run.
- Check `git status --short` before editing. Preserve existing work in the shared workspace and keep incidental changes out of the task.

## Working agreements

- Keep work within the agreed milestone. Review requirements and design with the project owner before starting that milestone's implementation.
- For planning work, update scope, milestones, or acceptance criteria in the relevant document. Flag behavior and scope changes for the project owner.
- For design work, describe the full user flow, including how a user recovers from a mistake. Check that keypad and keyboard interactions agree.
- For implementation, keep screen controls, calculator state, and arithmetic separate. Keep calculations on the user's device and use the requirement and acceptance IDs to guide verification.
- For review, cite the requirement, acceptance case, or code involved. Give a concrete example for each finding. When asked for a read-only review, report findings without editing files.
- Report which checks actually ran and what remains unverified. Update the README's status and next step when a milestone or review is completed.

## Code and documentation

- Use descriptive names that reflect the calculator's terminology. Add comments where the reasoning, constraints, or edge cases would be hard to infer from the code. For example, explain why a carried answer retains working precision or how a caret offset maps to a formatted expression.
- Give each kind of information a home. Put setup, commands, and current status in the README. Put expected behavior and acceptance cases in the requirements, implementation decisions in the design, and observed test results and gaps in the milestone verification records. Link between them and update the relevant source when behavior changes.

## File placement and cleanup

- Keep application code in `src/`, unit and component tests beside the code they cover, and Playwright workflows in `browser/`. Keep project documents in `docs/` and their images in `docs/images/`. Keep package manifests, the npm lockfile, and project-wide tool configuration at the repository root.
- Give files and assets purpose-based names. Follow the existing naming conventions and add directories when they make a real boundary or collection easier to find. Keep the current separation between the interface, state, and arithmetic engine when organizing code.
- Version source, tests, the lockfile, and reference assets that the project needs. Keep installed dependencies, generated builds, test output, and temporary captures out of Git. Keep credentials and local secrets outside version control.
- Treat broad reorganization as a separate change. Before moving, renaming, or removing a file, check imports, scripts, documentation links, and existing work in progress. Update references in the same change and run the checks affected by the move.
