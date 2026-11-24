# Calculator milestones and public release

Finish and verify the calculator locally, then publish a public browser link that family and friends can open on their phones.

## Starting point

- Milestone 1 passed automated checks and the project owner's walkthrough. Its Git checkpoint is `2d227c8`.
- Milestone 2 and the Sprint 1 follow-up fixes passed independent verification. Scientific answer editing, nested-power blocking, and unsupported paste rejection are ready for the Sprint 2 baseline.
- The Sprint 1 tester run passed 138 unit and component tests. Chrome recorded 48 passes, 3 expected failures, and 10 skips. The expected failures concern answer export. Memory workflows, other clipboard features, and physical-phone checks are pending.
- The hosted pilot will be public. The local repository has no configured remote, and source visibility remains open.

## Feature milestones

| Milestone | Current status | Remaining work |
| --- | --- | --- |
| **1. Basic calculator** | **Complete and committed.** Four operations, decimals, brackets, keypad and keyboard entry, shared display, and error recovery passed the tests and the owner walkthrough. | Keep its regression tests running. |
| **2. Scientific calculations** | **Built and independently verified.** The tester verified the scientific editing and nested-power fixes. | Keep the scientific regression suite running. Scientific Backspace has a deferred case. |
| **3A. Memory** | **Built and independently verified.** Store, Recall, Clear Memory, repeated precision-preserving recall, selection replacement, and tab isolation passed. | Rerun memory checks during clipboard integration. |
| **3B. Clipboard** | **Partly working.** Supported paste and rejection of unsupported formats passed. Copied scientific answers need plain minus signs. | Finish answer and expression export and clipboard failure handling. Verify that copied expressions work in a fresh tab, including expressions that use recalled values. |
| **3C. Local MVP verification** | **Started.** The tester has exercised new edge cases and passed range and exact-zero checks. Some browser cases await the feature build, and physical-phone checks are pending. | Run the full suite on the release candidate. Verify keyboard, screen-reader, phone, and response-time behavior. Record evidence and save the accepted build in Git. |
| **Public release** | **Planned.** A local build produced assets for a sample hosted path. The repository has no remote. | Choose source visibility and hosting, configure the release workflow, and verify the public HTTPS link on phones. |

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
- Sprint 3 covers clipboard export, denied writes, and the clipboard parts of AC-68, AC-71, and AC-72. Keep the spoken announcement, physical-phone checks, and native zoom outside Chrome open for local MVP verification.

## Public release

1. **Choose hosting and source visibility.** If the source can be public, the planned route is GitHub Pages with GitHub Actions. If the source should remain private, choose a host that can publish the app publicly from a private repository. Hosting setup can proceed during feature work.
2. **Deploy the accepted build.** Connect the repository, configure the build to run checks before publishing, and deploy the approved revision to a public HTTPS URL.
3. **Try the actual shared link.** Open it signed out on a desktop and a physical phone, using cellular data or a different network. Test Safari on iPhone and Chrome on Android where available. Check keypad entry, memory, clipboard, and reload. Try opening the link from the messaging app testers will use.
4. **Share the URL.** Send the verified link to family and friends. Record the published revision and how to withdraw or restore the site.

The [calculator requirements](phase-2-requirements.md) define the acceptance cases. The [hosted pilot plan](hosted-pilot-plan.md) defines deployment requirements and the live checklist.
