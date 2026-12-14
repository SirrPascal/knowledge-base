# Engineering Hub operating guide

## Start a study session

Use Node 24. From the knowledge-base checkout, run `npm ci` on first setup or a lockfile change. Install the test browser with `npx playwright install chromium`. Review the hook and enable it in a fresh clone with `git config --local core.hooksPath .githooks`. Keep the servers on loopback.

| Task | How |
| --- | --- |
| Read | Open [the site](https://sirrpascal.github.io/knowledge-base/) or use `npm run dev` locally. For the latest static version use `npm run build` then `npm run preview`. |
| Write privately | In a second terminal run `npm run studio`. Open [Studio](http://127.0.0.1:4310/). Use New draft → Note, then save and reopen it in Library. |
| Record study | In Study journal choose the course and lesson. Enter the actual duration, notes, difficulties and next step. Record the session privately. |
| Practise | Lab Centre → choose a lab → start an attempt. Record the environment and observed results, attach evidence and label any assistance. Save a separate sanitized summary for review. |
| Update skills and projects | Open the competency or project in Library. Edit its status and link evidence with stable keys. Review the diff and claims. Keep private evidence outside public records. |
| Write for Beyond the Packet | In Editorial choose a format, draft the article and check the preview, references, sharing image and caption. Keep the caption local until the article URL is live and posting is separately authorized. |

CLI alternatives create local source drafts. Never put secrets in the content tree. Use Studio for private material and keep draft preview local.

```sh
npm run new:note -- "Interface counters"
npm run new:lab -- "Counter sampling"
npm run new:project -- "Interface reporting"
npm run new:post -- "What a counter can tell us"
npm run drafts
```

## Publish an approved change

1. Start from a clean, current main. Create a branch before staging. In Studio, validate the draft and review each approval item. Use Prepare only after review. Blog posts require explicit editorial approval and a valid date. For a CLI draft, review publication metadata and remove only its approved path from .git/info/exclude. Follow the [asset policy](publication.md).
2. Inspect the actual files. The example below assumes an approved Markdown note. Substitute its exact path and branch. Use Studio staging or the indicated Git command. Keep unrelated changes out of the index.

```sh
git switch main
git pull --ff-only
git switch -c content/interface-counters
git status --short
git add -- src/content/knowledge/interface-counters.md
git diff --cached --check
git diff --cached
npm run scan
SITE_URL=https://sirrpascal.github.io/knowledge-base/ npm run verify
npm run test:privacy
npm run rehearse
git commit -m "Document interface counters"
git log --oneline origin/main..HEAD
git diff origin/main...HEAD
git push -u origin HEAD
```

3. Open a pull request into main. Resolve discussions and wait for the required GitHub Actions check. Merge, then confirm the check on the merged revision. A merge alone does not deploy the site.
4. Run `git fetch origin main` and `git rev-parse origin/main`. For an authorized deployment open [Site checks and optional Pages release](https://github.com/SirrPascal/knowledge-base/actions/workflows/checks.yml). Select main and supply the exact approved full SHA and `https://sirrpascal.github.io/knowledge-base/` with deployment enabled. Review the checks, then approve the pending github-pages environment. Confirm the live site, nested pages, search, RSS, sitemap and social assets. Save the deployment reference. Never use administrator bypass.
5. When returning to local development, build without SITE_URL for the root preview. Close local services with Control+C when done.

## Restore or roll back

- Stop edits before backup. Configure an owner-controlled encrypted external Time Machine disk. Keep the password separately. Use `tmutil destinationinfo`, `tmutil isexcluded "$PWD/private" "$PWD/src/content" "$PWD/.git" "$PWD/.env.studio"`, then `tmutil startbackup --block` and `tmutil latestbackup`. Include ignored drafts, Studio records, settings, private simulator files and source. Confirm the saved files in the snapshot. Eject the disk and keep it away from the laptop.
- Restore into a separate owner-only folder. For Git content inspect `git show HEAD:src/content/about.md` before recovery. Compare a restored private file with an available original using `shasum -a 256` on both. Run `git fsck --full`, check the ignore rules and verify the journal, media and lab records with integrations disabled. See [lost-device recovery](operations.md). The disposable `npm run rehearse` test does not use the physical disk.
- For a regression, identify the last successful deployment and first bad revision. Use `git switch -c fix/restore-site origin/main` after fetching. For a squash commit use `git revert <bad-sha>`. For a merge commit inspect both parents before selecting `git revert -m 1 <merge-sha>`. Verify and publish the revert through the same pull request and protected deployment process. Never reset the remote branch. For a disclosure, follow the incident steps in [operations](operations.md) immediately.

## Maintenance rhythm

Record actual study daily and labs and competencies weekly. Review article candidates every two weeks. Update project status and run `npm audit` monthly. Quarterly, restore sample files from encrypted storage and review repository access, dependencies, privacy and production links. Revisit architecture every six months. Verify deployment status and HTTPS after every release. Keep external monitoring opt-in.
