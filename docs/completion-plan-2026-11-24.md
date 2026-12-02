# Calculator milestones and public release

Finish and verify the calculator locally, then publish a public browser link that family and friends can open on their phones.

## Starting point

- Milestone 1 passed automated checks and the project owner's walkthrough. Its Git checkpoint is `2d227c8`.
- Milestone 2 and the Sprint 1 follow-up fixes passed independent verification. Scientific answer editing, nested-power blocking, and unsupported paste rejection are ready for the Sprint 2 baseline.
- The Sprint 1 tester run passed 138 unit and component tests. Chrome recorded 48 passes, 3 expected failures, and 10 skips. The expected failures concern answer export. Memory workflows, other clipboard features, and physical-phone checks are pending.
- The hosted pilot and source repository will both be public. The project owner created [calculator-project on GitHub](https://github.com/GLeung54/calculator-project).

## Feature milestones

| Milestone | Current status | Remaining work |
| --- | --- | --- |
| **1. Basic calculator** | **Complete and committed.** Four operations, decimals, brackets, keypad and keyboard entry, shared display, and error recovery passed the tests and the owner walkthrough. | Keep its regression tests running. |
| **2. Scientific calculations** | **Built and independently verified.** The tester verified the scientific editing and nested-power fixes. | Keep the scientific regression suite running. Scientific Backspace has a deferred case. |
| **3A. Memory** | **Built and independently verified.** Store, Recall, Clear Memory, repeated precision-preserving recall, selection replacement, and tab isolation passed. | Rerun memory checks during clipboard integration. |
| **3B. Clipboard** | **Built and independently verified.** Answer and expression export, denied writes, and fresh-tab round trips passed. | Verify the clipboard on a physical phone during release checks. |
| **3C. Local MVP verification** | **Started.** The Sprint 3 build passed independent Chrome regression checks. Physical-phone checks and response-time measurement are pending. | Run the full suite on the release candidate, complete the remaining manual checks, and record the release decision. |
| **Public release** | **In preparation.** Public source is approved and GitHub Pages is selected. The deployment workflow is prepared locally. | Connect the GitHub repository, verify the candidate, and test the public HTTPS link on phones after deployment. |

## Proposed coding sprints

| Sprint | Coding scope | Handoff to the tester |
| --- | --- | --- |
| **1. Stabilize scientific entry and paste** | Fix decimal editing of scientific answers, block a third nested power even at the operation limit, and reject unsupported paste while preserving the selection. | The three reported behaviors pass and Milestones 1 and 2 still pass. Save a checkpoint before adding memory. |
| **2. Build memory and compact answers** | Enable Store, Recall, and Clear Memory. Preserve the precision of each recalled operand independently. Keep memory per tab and clear it on reload. Add the six-decimal display rule as a separate change in the same sprint. | Verify tab isolation, selection replacement, repeated precise recall, and full result visibility at narrow widths and zoom. Verify the clipboard parts of AC-71 and AC-72 in Sprint 3. |
| **3. Finish clipboard** | Export answers and expressions as portable plain text. Handle failed clipboard writes. Preserve any working-precision values needed to recalculate a copied expression. | Verify copied scientific answers, expression round trips, and a recalled expression pasted into a fresh tab with empty memory. |
| **4. Prepare and verify the release** | Address defects found in the complete build and add the build-and-deploy workflow once hosting is chosen. | Verify the local release candidate, save its Git revision, and run the hosted smoke checks on that revision after publication is approved. |

The tester can prepare the next sprint's checks while the engineer works. Hosting preparation can proceed once the repository visibility is decided.

## Sprint 1 handoff

- Scientific decimal editing puts the caret before the exponent. After evaluating `2e20`, decimal point followed by `5` gives `2.5e20`.
- AC-56 blocks a third nested power at the 20-operation limit. Both the keypad and keyboard leave the entry and selection intact, and the original expression evaluates to `34`.
- AC-59 rejects tab-separated cells, numbers on separate lines, and `1,234` with format guidance. Replacing the preserved selection with `1234` gives `1244`. Pasting `root(27, 3)` gives `3`.
- A fresh production build passed all 138 Vitest tests and all six focused Chrome cases. The full single-worker Chrome run, including Milestone 1 and 2 regressions, had 46 passes, three existing expected failures for plain-text answer copying, and ten existing skips. TypeScript, ESLint, Prettier, and `git diff --check` passed.
- The independent tester verified all three fixes on a fresh build. The full Chrome run recorded 48 passes, three expected failures for plain-text answer copying, and ten skips. None of the three Sprint 1 fixes was skipped or marked expected to fail.
- Sprint 2 starts from the verified Sprint 1 checkpoint. Memory, clipboard exports and denied writes, the deferred scientific Backspace case, and physical-phone verification remain open.

## Sprint 2 handoff

- Implemented Store, Recall, and Clear Memory from `ab74f2d`. Verified AC-25 through AC-31, AC-61, AC-66, and AC-67. Three recalled thirds still give `1` after clearing memory. Storing that result and restoring the completed expression also gives `1`.
- Verified the six-fractional-place cutoff, approximation indicator, and highest-exponent display. Checked both the long-integer and signed small-number answers at 320 CSS pixels, on resize, and in Chrome at native 200% page zoom using an isolated profile. Both answers fit with the expected signs and exponents. The result live region contains the full displayed answer and approximation wording.
- The production build, TypeScript, ESLint, Prettier, and 147 Vitest tests passed. The full Chrome run, including Sprint 1 regressions, recorded 63 passes, three expected clipboard-export failures, and seven skips. Firefox and WebKit each passed 19 targeted checks.
- The independent tester rebuilt the same bundle and verified the memory and compact display behavior. Their Chrome run recorded 79 passes, three expected clipboard-export failures, and seven skips. AC-70 passed the display checks. Chrome exposed the full announcement, and the VoiceOver capture timed out, leaving the spoken announcement unverified.
- Sprint 3 covers clipboard export, denied writes, and the clipboard parts of AC-68, AC-71, and AC-72. Keep physical-phone checks and native zoom outside Chrome open for local MVP verification. Spoken screen-reader verification was removed from the release criteria.

## Sprint 3 handoff

- Copy Answer exports the visible value as plain numeric text. Copy Expression exports the editable or completed calculation in supported syntax, including exact carried operands where representable. If expansion exceeds calculator limits, the app reports the issue and keeps Copy Answer available.
- The production build, lint, and all 147 Vitest tests passed. Chrome recorded 74 passes and one skip. The passing cases include denied clipboard writes, grouped negative bases, scientific notation, and recalculation in a fresh tab with empty memory. The skipped case is the previously deferred scientific Backspace behavior.
- Independent verification rebuilt the Sprint 3 handoff based on `64c0f69` and matched its bundle `index-BzGqgzcP.js`. All 147 Vitest tests passed. Chrome 158 passed 79 checks, including five independent clipboard checks, with one skip for scientific Backspace. A copied answer and a completed expression recalculated in fresh tabs. The recalled-third expression copied as `(1/3)*3` and returned `1` with empty memory. Simulated denial of either explicit Copy action preserved the answer, expression, and clipboard contents. Physical-phone checks remain part of local MVP verification.

## Sprint 4 release checklist

Start from the verified Sprint 3 checkpoint `9cba2dc`. Sprint 4 covers release setup, verification, and fixes for any issue that prevents the pilot from meeting its acceptance criteria.

1. **Engineer and tester, in parallel.** The engineer verifies a clean production build and sets up GitHub Pages. The tester runs the full regression suite on the production candidate, measures response time against AC-35 (95th percentile at or below 100 ms), and verifies keyboard entry, visible focus, narrow layout, and 200% zoom. Record the existing scientific Backspace skip and confirm that the required Backspace behavior in AC-46 passes.
2. **Engineer, after local verification and owner approval to publish.** Deploy the exact verified Git revision to a public HTTPS URL. Record the deployed commit and document how to withdraw the first release or restore a previous one when available.
3. **Tester, after deployment.** Open the actual link signed out on desktop and on a physical phone. Use a messaging app and a separate network to check the path friends will take. Verify keypad calculations and error recovery after rotation, answer display, copy and paste with recalculation, memory reset on reload, and the remaining hosted smoke checks. Test both iPhone Safari and Android Chrome where devices are available and record which devices were checked.
4. **Project owner, after hosted verification.** Review the test results and share the verified link. Close the sprint with the live URL, deployed Git revision, test results, and any deferred checks recorded.

## Public release

1. **Connect GitHub.** Use a public repository and GitHub Pages with GitHub Actions. Confirm the owning account and review committed files and history before pushing.
2. **Deploy the accepted build.** Connect the repository, configure the build to run checks before publishing, and deploy the approved revision to a public HTTPS URL.
3. **Try the actual shared link.** Open it signed out on a desktop and a physical phone, using cellular data or a different network. Test Safari on iPhone and Chrome on Android where available. Check keypad entry, memory, clipboard, and reload. Try opening the link from the messaging app testers will use.
4. **Share the URL.** Send the verified link to family and friends. Record the published revision and how to withdraw or restore the site.

The [calculator requirements](phase-2-requirements.md) define the acceptance cases. The [hosted pilot plan](hosted-pilot-plan.md) defines deployment requirements and the live checklist.
