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

## Publication and rollback

[GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages) is the recommended static target given the public source repository and existing workflow. Check [Pages limits](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits) and the owner's plan before launch. [Cloudflare Pages](https://developers.cloudflare.com/pages/platform/limits/) is an alternative if a different static host or headers are needed. Both need explicit site and account decisions. No paid runtime is required by the application.

1. Obtain separate owner approval for the content, address, release SHA and deployment. Confirm an approved build origin. For a repository site, include /knowledge-base/ in SITE_URL. Never use loopback or example.invalid in a production deployment.
2. In an isolated checkout set the approved SITE_URL and run npm ci, npm run verify and npm run rehearse. Confirm the GitHub workflow has a green check at that exact revision. Inspect dist and its sitemap, RSS, images, Pagefind and links. Preserve the verified artifact and digest in approved storage.
3. Configure the Pages source and environment reviewers only after authorization. The [manual workflow](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages) on main requires deploy checked, approved_url set to the exact canonical HTTPS address with trailing slash, and approved_sha set to the full reviewed main revision. The workflow rejects mismatches, reserved example domains and loopback hosts and logs a SHA-256 digest of the output tree. The check job has read access. Only the publish job receives Pages write and identity permissions. Only dist is an artifact.
4. Check the final HTTPS hostname, home, nested note, article, tool, 404 response, feed, sitemap, canonical link, social card, search and draft exclusions. Record URL, SHA, checks and date in the release log.
5. If checks fail, stop further rollout. Rebuild the prior approved revision in isolation and verify it with the same SITE_URL. Restore the approved artifact via the host or revert the regression through a new reviewed commit on main and repeat the authorized workflow. Do not rewrite history. For host failure preserve the artifact, verify the provider status and get approval before moving domain or hosting.
6. For accidental private publication, contain access, revoke affected credentials, identify scope including Git, artifacts, caches and search indexes, notify the owner, request provider assistance where necessary and verify removal. A later deletion commit alone cannot remove historical data.

## Maintenance

Check workflow failures and sample the live site after each release. Review dependencies and npm audit monthly, test locked upgrades in isolation, check external links and stale claims quarterly. Review Node support, action versions, browser support, access controls and backup recoverability before each major release. Optional monitoring could check HTTPS and a nested page from an approved external location. No live alerts, analytics or field telemetry are configured.
