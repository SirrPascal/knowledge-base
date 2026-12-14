# Operating Engineering Hub

## First run and ownership

Use a trusted clone of main, Node 24 and npm ci. Read [authoring](authoring.md) and [Studio](releases/v0.3.md). Install the Playwright browsers with npx playwright install chromium firefox webkit. Run npm run verify and npm run test:privacy before reviewing the site with npm run preview. Run npm run studio for the private interface. Stop local services before upgrades or backups.

Review the bundled .githooks/pre-commit and existing hooks before choosing `git config --local core.hooksPath .githooks` in a new clone. The hook is enabled in the original checkout. It checks staged blobs and working files. Never force-add hidden content or rely on CI to retract an accidental disclosure. CI runs after upload. Inspect git diff --cached, then review the full range from origin/main to HEAD before uploading.

## Backup and recovery

| Source | Backup scope and method |
| --- | --- |
| Git | Application, approved Markdown, templates, published media, workflows, decisions and lockfile. Keep a second local clone or Git bundle on an encrypted disk. Verify with git fsck and a test checkout. |
| Ignored local files | private/studio contains revisions, drafts, journal, images, editorial notes and lab attempts. Include ignored source drafts and .git/info/exclude. Use a separately encrypted, owner-only local backup such as an approved encrypted Time Machine volume. Confirm the actual volume includes ignored and hidden files. |
| Host configuration | Keep .env.studio, Git identity, service credentials, simulator licensing and recovery codes out of source history. Use approved secure storage. Recreate local settings separately. |
| Independent labs | Preserve external repositories, virtual environments' dependency lists and licensed inputs under their own access and retention rules. No automatic upload. |
| Regenerable | Recreate node_modules, dist, .astro and public search indexes. No application database to recover. |

Proposed objectives are a 24-hour recovery point and four hours to resume local editing. Back up daily and before major changes, retain seven daily and four weekly copies plus three month-end snapshots, and test quarterly. No external backup, schedule, account or monitoring service was provisioned. Confirm encryption and recovery keys with the owner. Avoid uncontrolled plaintext archives.

Run npm run rehearse from a clean checkout. It verifies a knowledge note, lesson and application module restored from HEAD. A separate temporary Studio creates a synthetic blog draft, journal entry, image, lab manifest and text artifact, snapshots them and verifies a second copy using exact file lists, SHA-256 and workspace reads. The test also removes a synthetic image from the throwaway restore to confirm missing-file detection. It removes only its own temporary directory. This tests representative restoration. It cannot prove recovery after hardware loss.

- For one damaged tracked file, extract the known good blob with git show into a temporary location. Compare it with local edits. Restore through a reviewed edit and rerun verification. For unpublished work use private history or an encrypted snapshot. Keep the damaged copy until recovery is verified.
- For a broken upgrade or lost dependencies, use a fresh checkout at the prior verified commit. Run npm ci and npm run verify. Keep local private folders separate until their formats have been checked.
- For a lost machine or unavailable remote, recover the verified local mirror and encrypted snapshot into a new trusted environment. Check the ignore rules before restoring drafts. Rotate exposed credentials and reauthorize each external service separately.
- For configuration or data corruption, stop Studio and compare the last working snapshot. Recover complete attempt folders with their artifacts. Check SHA-256 digests. Review conflicts before resuming editing.

### macOS backup procedure

1. Choose a dedicated external disk with the owner. If macOS offers to erase an existing disk, stop and preserve its contents. Finish edits and quit Studio and simulators. Check the private working copies, ignored Markdown and media folders against the inventory above. Lab attempts need their JSON records, imported configurations, saved working copies, assessment records and verified originals together. The journal, revisions and publication calendar are files in `private/studio`.
2. In System Settings → General → Time Machine, choose Add Backup Disk. Enable encryption and keep its recovery password in a separate approved location. See [Apple’s Time Machine instructions](https://support.apple.com/en-us/104984). Review Options and exclusions. Check the project folder, hidden Git metadata and each private directory using `tmutil isexcluded` with the exact path. Verify external lab sources separately. Never rely on GitHub for ignored files.
3. Choose Back Up Now. Confirm the completed snapshot time. Check retention and free space regularly. Eject and store a current encrypted copy separately from the laptop. Keep another encrypted rotation if the retention targets require it. Never put plaintext private archives in this checkout.
4. Quarterly, restore into an isolated owner-only location. Avoid overwriting active files. Check file counts, a selection of SHA-256 hashes and `git fsck --full`. Review `.git/info/exclude` before opening drafts. Reinstall from the lockfile in a trusted checkout and run the verification suite. With adapters disabled, read a journal entry, a draft with history, one image and a lab attempt with its attached evidence. Confirm no private files appear in Git or the output. Record the elapsed time and gaps.
5. For a lost Mac, secure accounts from a trusted device and follow the owner’s incident plan. Use the separately stored password and the latest verified snapshot on the replacement Mac. Recover source at the intended revision, then private data into a separate folder for inspection. Re-enable credentials and integrations only after validation. The synthetic rehearsal exercises none of the physical disk, password recovery or account recovery steps.

## Publication and rollback

[GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages) is the recommended static target given the public source repository and existing workflow. Check [Pages limits](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits) and the owner's plan before launch. [Cloudflare Pages](https://developers.cloudflare.com/pages/platform/limits/) is an alternative if a different static host or headers are needed. Both need explicit site and account decisions. No paid runtime is required by the application.

1. Obtain separate owner approval for the content, address, release SHA and deployment. Confirm an approved build origin. For a repository site, include /knowledge-base/ in SITE_URL. Never use loopback or example.invalid in a production deployment.
2. In an isolated checkout set the approved SITE_URL and run npm ci, npm run verify and npm run rehearse. Confirm the GitHub workflow has a green check at that exact revision. Inspect dist and its sitemap, RSS, images, Pagefind and links. Preserve the verified artifact and digest in approved storage.
3. After authorization, protect main, require the successful check and review bypass permissions. Configure the Pages source as GitHub Actions and create the github-pages environment restricted to protected branches with a required reviewer. Confirm there is an eligible reviewer if self-review is disabled. See [GitHub environment rules](https://docs.github.com/en/actions/reference/workflows-and-actions/deployments-and-environments). The [manual workflow](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages) on main requires deploy checked, approved_url set to the exact canonical HTTPS address with trailing slash, and approved_sha set to the full reviewed main revision. Only the personal repository owner can dispatch or rerun a deployment. The workflow rejects mismatches, reserved example domains and loopback hosts. It compares the tree SHA-256 after verification and immediately before upload. It checks the current protected main revision and [GitHub environment policy](https://docs.github.com/en/rest/deployments/environments#get-an-environment) by read-only public API. A timeout, rate limit, missing protection or changed digest blocks upload. Locally, use `node scripts/release.mjs --digest` for the sorted relative paths and file digests. This command only prints the tree fingerprint. The check job has read access. Only the publish job receives Pages write and identity permissions. Only dist is an artifact.
4. Check the final HTTPS hostname, home, nested note, article, tool, 404 response, feed, sitemap, canonical link, social card, search and draft exclusions. Record URL, SHA, checks and date in the release log.
5. If checks fail, stop further rollout. Rebuild the prior approved revision in isolation and verify it with the same SITE_URL. Restore the approved artifact via the host or revert the regression through a new reviewed commit on main and repeat the authorized workflow. Do not rewrite history. For host failure preserve the artifact, verify the provider status and get approval before moving domain or hosting.
6. For accidental private publication, contain access, revoke affected credentials, identify scope including Git, artifacts, caches and search indexes, notify the owner, request provider assistance where necessary and verify removal. A later deletion commit alone cannot remove historical data.

### Cloudflare Workers static assets

The repository also supports [Workers static assets](https://developers.cloudflare.com/workers/static-assets/) through `wrangler.jsonc`. The pinned local Wrangler deploys only `dist/`. Astro remains static; no Worker entry point or Cloudflare adapter is required. The existing GitHub Pages workflow remains available.

The explicit configuration prevents [Wrangler automatic framework configuration](https://developers.cloudflare.com/workers/framework-guides/automatic-configuration/). There is deliberately no `build.command`: Workers Builds runs the existing build pipeline once, then Wrangler consumes its output. Do not run `wrangler setup` or add an Astro adapter for this target.

The reported `public/.assetsignore` failure comes from the scanner's hidden-public-path rule, even when the file contains only harmless exclusions. This static deployment does not need that file. The scanner remains unchanged and continues rejecting it and other hidden public files. If a previous automatic setup left one behind, inspect its contents and the other generated changes, then remove only the confirmed generated files from that attempt. Do not whitelist hidden files or ignore scanner failures.

After Pascal approves the destination and release, use these [Workers Builds settings](https://developers.cloudflare.com/workers/ci-cd/builds/configuration/):

| Setting | Value |
| --- | --- |
| Worker name | `knowledge-base`, matching `wrangler.jsonc` |
| Root directory | Repository root |
| Dependency installation | `npm ci` with development dependencies included |
| Build command | `npm run build` |
| Deploy command | `npx wrangler deploy` |
| Static assets | `./dist`, set in `wrangler.jsonc` |
| Build variable `NODE_VERSION` | `24` |
| Build variable `SITE_URL` | Approved canonical HTTPS origin with trailing slash |

This Workers configuration serves at the origin root. Use a root `SITE_URL` for it; the `/knowledge-base/` example for GitHub Pages is a different hosting target. `SITE_URL` must be present during the Astro build so RSS, sitemap, canonical links and social metadata use the final address. A Wrangler runtime variable cannot change already generated HTML. Confirm the connected Worker name matches before deployment. Build settings and account permissions are managed in Cloudflare, not by this configuration file.

For a local rehearsal using a reserved test origin:

```sh
npm ci
npx playwright install chromium
SITE_URL=https://example.invalid/ npm run verify
WRANGLER_SEND_METRICS=false npx wrangler deploy --dry-run
```

Rebuild and verify with the approved address before publishing. The dry run validates configuration without uploading or proving live routing, account permissions or domain setup. It does not rebuild `dist/`; never deploy stale output. Follow the approval and artifact-review steps above, and review Cloudflare's production and preview triggers before pushing because a connected Workers Builds project can publish automatically. After an authorized deployment, check deep links, 404 responses, Pagefind search, RSS, sitemap and social metadata on the actual hostname.

## Maintenance

Check workflow failures and sample the live site after each release. Review dependencies and npm audit monthly, test locked upgrades in isolation, check external links and stale claims quarterly. Review Node support, action versions, browser support, access controls and backup recoverability before each major release. Optional monitoring could check HTTPS and a nested page from an approved external location. No live alerts, analytics or field telemetry are configured.
