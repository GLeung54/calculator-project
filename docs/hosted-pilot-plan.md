# Hosted calculator pilot

**Status** · Proposed release requirements for review. The first hosted release follows local MVP verification.

## Pilot scope

Share a browser link with testers outside the local development environment. The host serves the production HTML, JavaScript, and CSS. The browser runs the calculations and keeps calculator memory in the open tab. The pilot covers the agreed calculator features, including memory and clipboard behavior. Accounts, server-side calculations, analytics, and an installable offline app are outside this pilot.

## Deployment requirements and acceptance checks

| ID | Requirement | Evidence for release |
| --- | --- | --- |
| DEP-01 | The pilot loads over HTTPS from an external URL. | Open the URL in a fresh session on a device outside the developer's local environment. Reload it and confirm the app and its assets load without missing files or insecure requests. |
| DEP-02 | Site access and source repository visibility match the project owner's choices. | For a public pilot, confirm a signed-out browser can open the URL. For an invite-only pilot, check that an invited tester can open it and an uninvited account cannot. Verify repository visibility separately. |
| DEP-03 | Publish the static build from one identified Git commit using the project lockfile and Node.js 24. | On a clean runner, run `npm ci`, the unit and component tests, lint, formatting, the production build, and the browser suite. Record the commit and upload the resulting `dist/` directory. A failed check prevents publishing that run. |
| DEP-04 | The hosted build delivers the local MVP behavior on desktop and mobile. | Run the hosted smoke checklist below. Record the URL, commit, browser, device, and outcome. |
| DEP-05 | Calculations, copied values, and memory contents stay on the device. | Inspect network activity on load and while calculating, storing, recalling, copying, and pasting. Confirm the app sends no user input, result, or memory value to an external endpoint. Check that reload clears memory. Hosting service request logs are a separate provider behavior. |
| DEP-06 | The project owner controls when testers receive a release, and the release operator can recover a known-good version. | Record who approved the release and who can deploy. Record the deployment run and write down how to redeploy its predecessor or withdraw the first pilot. Once a prior deployment exists, verify the restore procedure before relying on it. |
| DEP-07 | A release supports both returning testers with an open tab and testers opening the link for the first time. | Keep a tab open with a calculation entered while a new release is published. Finish it and check that the expression was preserved. Reload normally and check the new release. Open the same URL in a fresh session and check that its HTML, JavaScript, and CSS load together. Repeat the fresh-session check after a rollback. |
| DEP-08 | A loaded calculator stays usable during a brief loss of connectivity. | After loading the hosted app, disconnect the device without closing or reloading the tab. Calculate, store, and recall a value. Reconnect and refresh. Confirm that the fresh page loads and memory resets as expected. |

## Hosting and setup

The proposed default for a public pilot is **GitHub Pages with GitHub Actions**. Pages serves static site files from a GitHub repository. GitHub Free supports Pages for public repositories, and the default `github.io` address avoids a custom-domain setup. Anyone with the public pilot URL can visit it. GitHub also documents logging visitor IP addresses for security purposes. [GitHub Pages overview](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages)

If the pilot needs to be invite-only or the source needs to remain private, decide those two things separately before choosing the host. A private source repository can still produce a public site. Private GitHub Pages publishing is an Enterprise Cloud option, so an invite-only pilot should use an access-controlled static host unless an eligible GitHub organization is available. [GitHub Pages site visibility](https://docs.github.com/en/enterprise-cloud@latest/pages/getting-started-with-github-pages/changing-the-visibility-of-your-github-pages-site)

| Setup | What is needed |
| --- | --- |
| Repository | A project-owned GitHub repository with the approved visibility, the local Git remote connected, and a release operator who can configure the host. The local repository currently has no configured remote. Review committed files and history before a first public push. |
| Site path | Use the provider's HTTPS address for the pilot. For a GitHub Pages project site at `/<repository>/`, build Vite with that exact base path. Set the Vite base to `/` if the host serves the app at the domain root. [Vite static deployment guide](https://vite.dev/guide/static-deploy.html) |
| Build and publish | On GitHub Pages, choose GitHub Actions as the publishing source. Use a build and test job and a separate deploy job. Trigger the first deployment manually from the approved revision. Give the deploy job the Pages and identity-token permissions GitHub requires and publish the tested `dist/` artifact. The production host serves those files directly. [GitHub Pages workflow setup](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages) |
| Browser verification | The existing Playwright configuration launches a local preview. Keep it for regression tests. For the hosted smoke test, use the actual pilot URL. A configurable browser test URL is an option if we later automate that check. |
| Release record and recovery | Keep the pilot URL, version or release identifier, source commit, workflow run, check results, known issues, and feedback contact in one record. Preserve a known-good commit or artifact so the release operator can redeploy it. |

**Local preflight** · A Vite build using the example project path `/calculator-project/` succeeded. The generated HTML referenced the JavaScript and CSS under that path, and both files existed in the build output. This checks asset generation. The final URL and deployed behavior remain to be verified.

## Hosted smoke checklist

- Open the URL on a desktop browser and a physical phone outside the local environment. Confirm the calculator and keypad load and remain usable after refresh.
- Enter `24 ÷ (2 + 4)` and verify `4`. Correct a division-by-zero error and evaluate again.
- Enter `2^5 + root(27, 3)` and verify `35`.
- Store, clear the entry, and recall an answer. Reload and confirm the memory slot is empty.
- Copy a result and a completed expression. Paste and evaluate them on the hosted origin. Try the platform clipboard actions on desktop and one phone.
- Inspect requests during these actions and verify the applicable public or invite-only access rule.
- Open the shared link the way a tester will receive it. If that is from a messaging app or email, check the in-app browser as well as the device's normal browser. Record any access, input, or clipboard issue and whether opening the link in the normal browser resolves it.
- Try the update and connectivity checks in DEP-07 and DEP-08. For the first release, record the update and rollback checks for the first subsequent release, when two versions exist.

## Release decisions

The project owner chooses the pilot audience, whether source code can be public, and the person who can publish and withdraw releases. The engineer can prepare the build workflow once those choices identify a host and repository. Deploy an approved local MVP commit, run the hosted smoke checklist, then share the verified URL with testers.
