# Engineering Hub release review

## v1.0.0 handover

See the [release notes](releases/v1.0.0.md) and [operating guide](daily-use.md). The owner reported all twelve acceptance tests passed. The approved profile and public library are in the release branch. Protected main requires pull requests and a successful check. GitHub Pages is configured for Actions with protected branches, owner review and administrator bypass disabled. Verify the exact merged revision and live deployment in [Actions](https://github.com/SirrPascal/knowledge-base/actions/workflows/checks.yml). Off-device backup and recovery remain open. These controls supersede the historical candidate status below.

## RC3 assessment at the time of review

14 December 2026 · 1.0.0-rc.3 · **Conditionally ready for owner review**. Public deployment remains on hold. See [architecture](architecture.md), [threat model](security.md), [operations and rollback](operations.md) and [publication policy](publication.md).

See the [RC3 implementation report, risk classification and owner checklist](releases/v1.0.0-rc.3.md). Verification is complete for the tested local workflows. Production activation is blocked pending repository protections and owner approval.

## Release traceability

| Release | Implemented and exercised | Partial, missing or deferred |
| --- | --- | --- |
| 0.1 · dd696a7 | Static site, responsive navigation, four notes, three lab exercises, two project entries, themes, search, RSS, metadata, original URLs | Owner identity, external contacts and professional claims need confirmation. |
| [0.2](releases/v0.2.md) · 7447ed0 | Topic hierarchy, prerequisites, backlinks, two course outlines, nine modules, four guided lessons, four exercises, four assessments and two competency records | Remaining lesson labels are plans. No invented grades or verified competencies. |
| [0.3](releases/v0.3.md) · 8a21a5c | Private source editing, schema forms, revision history, media, sessions, approval and single-path Git | MDX promotion is manual. Markdown preview is approximate. No archive importer, arbitrary file manager or full media usage graph. |
| [0.4](releases/v0.4.md) · eb75679 | Lab manifests, attempts, private artifacts, text comparisons, evidence drafts, numeric fixtures, adapter status | Native validation is partial. No live GNS3 verification or learner code execution. File launch requires a manual retest. |
| [0.5](releases/v0.5.md) · 6288be8 | All 14 first-priority tools, numeric boundary cases, local traces and exports | Simplified simulations and unverified vendor commands. Additional catalog tools deferred. |
| [0.6](releases/v0.6.md) · 8effe8d | Editorial calendar, nine formats, private outlines, ordered series, archive, revisions, sharing preparation, metadata and feed | Zero public articles. Distribution is manual. Optional provider accounts and telemetry unconfigured. |
| 1.0 RC1 and RC2 | Restricted index and output checks, regression tests, recovery rehearsal, operations and dependency review | Live hosting, field telemetry, external backup and owner acceptance outstanding. |
| [1.0 RC3](releases/v1.0.0-rc.3.md) | Verified lab recovery, journal suggestions, stronger media and deployment checks, worked examples and disposable publication | Native simulation, live GNS3, protected hosting, encrypted backup and owner acceptance pending. |

## Release gates

| Gate | Status | Evidence and remaining control |
| --- | --- | --- |
| A · Architecture | Verified locally | Astro static output and separate loopback service. Source directories and private data remain outside dist. |
| B · Core workflows | Verified within tested scope | Disposable study, private evidence, competency edit, project links, article preparation, rendered backlinks, search and exports passed. Native apps remain separate. |
| C · Content | Partial | Content validates. Verify professional channels and review existing notes, labs and project statements. Approve a first original article before a publication launch. |
| D · Security and privacy | Partial | Accessible history, logs, index, working files, media, rendered data and search reviewed. No confidential exposure identified within scope. npm audit reported zero known findings for the candidate dependency tree. Review trusted local integrations and host permissions separately. |
| E · Engineering | Partial | All 14 tools passed worked checks. Original lab digest recovered. Native operation and GNS3 remain unverified. |
| F · Experience | Partial | Sampled responsive browser checks, automated accessibility and lab performance. Manual assistive technology and field experience unverified. |
| G · Deployment | Blocked | The review found no protected main or deployment environment. Owner dispatch, environment review, current revision, destination and unchanged files are required. No live checks or deployment. |
| H · Operations | Partial | Synthetic restoration passes. Encrypted off-device backup and monitoring need owner setup. |
| I · Owner decision | Pending | Confirm profile, contacts, content, final hostname, release revision and public launch separately. No stable tag or deployment. |

## Reproduction and evidence

Run npm ci, npm run verify, npm run test:privacy and npm run rehearse on Node 24. Run npm run preview, then `node scripts/inspect.mjs review '' knowledge/python-formatted-strings/ journey/ labs/ tools/ tools/ipv4/ blog/` with three Playwright engines installed. Studio is tested with disposable workspaces. No real draft content is required for CI. Review the actual test code and repeat the tests independently.

- RC3 passed 65 unit and 24 Playwright tests. Static verification checked 93 pages, 3,001 internal links and 68 indexed documents. The isolated workflow produced 97 pages, 3,181 links and 72 indexed documents. The owner retains screenshots, logs, checks and simulator evidence locally in the ignored captures/rc3 directory.
- RC3 covered 165 route and viewport combinations. One mobile Lighthouse run on the local formatted strings note scored 100 in performance and accessibility, with LCP 0.90 s and CLS 0.002. A synthetic restore recovered three tracked files and six disposable files. See [RC3 evidence](releases/v1.0.0-rc.3.md) for coverage limits.

### Historical RC2 evidence

- RC2 passed 59 unit and 22 Playwright tests. Astro completed with no diagnostics. Static verification checked 93 pages, 3,001 local links, 68 search entries, metadata, sitemap, RSS and exclusion of three local source drafts. Additional private outlines are isolated outside Astro. Empty content collections can emit expected warnings.
- A separate two-article synthetic build below /knowledge-base/ produced 96 pages including linked series entries, an archive, social assets and both RSS entries. All 3,111 internal links passed. The sample files remained outside this repository.
- Representative Chromium, Firefox and WebKit checks sampled widths 320, 375, 768, 1024 and 1440, including both themes. Automated axe checks cover selected public pages and the switching example. This is not a full WCAG certification.
- Lighthouse 13.8.0 mobile on the local formatted strings note reported performance 100, accessibility 100, LCP 0.9 s, CLS 0.002 and 166,252 bytes in one run. The local article targets are 90, 2.5 s and 0.1 respectively for performance, LCP and CLS. [Field metrics](https://web.dev/articles/vitals) require real user measurements. No live measurements are available.
- Git restoration plus a synthetic private snapshot recovered three tracked files and six private files with matching manifests and hashes in 119 ms on this Mac. Timings exclude installation or lost-device recovery.
- Local-only evidence lives in captures/v01 through captures/v06, captures/review, .git/rc2.log, .git/lighthouse.json and .git/audit.json. Studio captures can contain private information. Never publish the evidence directory wholesale.

## Independent review and follow-up

A separate read-only reviewer conditionally approved candidate 7a8d53b for owner review. It reproduced 58 unit tests, 21 Chrome tests, the subpath build, a synthetic restore and independent sample calculations. Its CI-mode browser attempt lacked the bundled Chromium binary. Installed Chrome worked and [GitHub Actions](https://github.com/SirrPascal/knowledge-base/actions/runs/49168271116) passed on Linux. The reviewer checked the second candidate diff at 78eed0d and maintained conditional approval. A follow-up concern about local exports in public assets led to the final guard below. Launch remains pending.

| Finding | Candidate 2 response | Remaining action |
| --- | --- | --- |
| R1 high · destination approval | Exact HTTPS URL and full revision confirmation, reserved-name checks and tree digest added. | Owner must approve actual destination and configure the protected environment. |
| R2 medium · empty draft coverage in clean CI | Disposable published, draft, private and instructor fixtures. Verified 94 pages, 3,029 links and all 69 Pagefind documents in the fixture build. | Retain fixture coverage on every change. |
| R3 medium · incomplete conflict export | Shared Markdown serialization preserves pending metadata. Review notes have a separate export. Two-tab browser test passed. | Keep both downloads private. |
| R4 medium · missing restore files | Original, snapshot and recovered manifests must match. Image and artifact reads are checked, including negative deletion detection. | A separate encrypted backup and full device recovery still need an owner-approved destination. |
| R5 low · mutable workflow references | All four action versions pinned to the resolved commit IDs. | Review pins during maintenance. |

R6 · The public asset scan now rejects ignored files, Markdown sources and private review exports. Restricted suffixes also block a force-added note in the index or an export in generated output. No disclosure was observed.

The prior 0.6 checkout at 8effe8d rebuilt successfully with npm ci and the repository subpath. It passed 93 page and 3,001 link checks. This rehearsal did not change production. The first candidate passed 120 page-width checks across eight public routes in three engines. The remaining deployment and content gates still apply.

## Owner acceptance

Use the [twelve owner checks](releases/v1.0.0-rc.3.md#owner-acceptance--0-of-12). Start from a clean public checkout. Open a note from search, follow a lesson to practice, reset a calculator after invalid input, inspect a simulator trace and check the archive and feed. In Studio create a practice note, edit metadata, reload after autosave, inspect history, check a numeric lab attempt and prepare a sample caption. Keep unapproved material private. Confirm the contact channels and publication name, inspect each claim and select a host only after completing these checks.
