# Engineering Hub release review

14 December 2026 · 1.0.0-rc.1 · **Conditionally ready for owner review**. Public deployment remains on hold. See [architecture](architecture.md), [threat model](security.md), [operations and rollback](operations.md) and [publication policy](publication.md).

## Release traceability

| Release | Implemented and exercised | Partial, missing or deferred |
| --- | --- | --- |
| 0.1 · dd696a7 | Static site, responsive navigation, four notes, three lab exercises, two project entries, themes, search, RSS, metadata, original URLs | Owner identity, external contacts and professional claims need confirmation. |
| [0.2](releases/v0.2.md) · 7447ed0 | Topic hierarchy, prerequisites, backlinks, two course outlines, nine modules, four guided lessons, four exercises, four assessments and two competency records | Remaining lesson labels are plans. No invented grades or verified competencies. |
| [0.3](releases/v0.3.md) · 8a21a5c | Private source editing, schema forms, revision history, media, sessions, approval and single-path Git | MDX promotion is manual. Markdown preview is approximate. No archive importer, arbitrary file manager or full media usage graph. |
| [0.4](releases/v0.4.md) · eb75679 | Lab manifests, attempts, private artifacts, text comparisons, evidence drafts, numeric fixtures, adapter status | Native validation is partial. No live GNS3 verification or learner code execution. File launch requires a manual retest. |
| [0.5](releases/v0.5.md) · 6288be8 | All 14 first-priority tools, numeric boundary cases, local traces and exports | Simplified simulations and unverified vendor commands. Additional catalog tools deferred. |
| [0.6](releases/v0.6.md) · 8effe8d | Editorial calendar, nine formats, private outlines, ordered series, archive, revisions, sharing preparation, metadata and feed | Zero public articles. Distribution is manual. Optional provider accounts and telemetry unconfigured. |
| 1.0 candidate | Restricted index and output checks, regression tests, recovery rehearsal, operations and dependency review | Live hosting, field telemetry, external backup and owner acceptance outstanding. |

## Release gates

| Gate | Status | Evidence and remaining control |
| --- | --- | --- |
| A · Architecture | Verified locally | Astro static output and separate loopback service. Source directories and private data remain outside dist. |
| B · Core workflows | Verified within tested scope | Tests cover navigation, reading, search, creating and recovering a revision, editorial planning, lab evidence and calculator examples. Native apps remain separate. |
| C · Content | Partial | Content validates. Verify professional channels and review existing notes, labs and project statements. Approve a first original article before a publication launch. |
| D · Security and privacy | Partial | Working files, Git index, local capability checks, output markers and negative tests. npm audit reported zero known findings for the candidate dependency tree. Review trusted local integrations and host permissions separately. |
| E · Engineering | Partial | Known answers, every IPv4 and IPv6 prefix length, capacity constraints, routing, MAC learning, ARP and command validation. No live network verification. |
| F · Experience | Partial | Sampled responsive browser checks, automated accessibility and lab performance. Manual assistive technology and field experience unverified. |
| G · Deployment | Partial | Read-only checks and an optional manual Pages job exist. No production domain, host permissions, HTTPS, remote rollback or live checks verified. |
| H · Operations | Partial | Synthetic restoration passes. Encrypted off-device backup and monitoring need owner setup. |
| I · Owner decision | Pending | Confirm profile, contacts, content, final hostname, release revision and public launch separately. No stable tag or deployment. |

## Reproduction and evidence

Run npm ci, npm run verify and npm run rehearse on Node 24. Run npm run preview, then `node scripts/inspect.mjs review / knowledge/python-formatted-strings/ journey/ labs/ tools/ tools/ipv4/ blog/` with three Playwright engines installed. Use an empty string in place of the initial slash if necessary. Studio is tested with disposable workspaces. No real draft content is required for CI. Review the actual test code and repeat the tests independently.

- Local candidate run passed 58 unit and 21 Playwright tests. Astro checked 74 files. Static verification checked 93 pages, 3,001 local links, 68 search entries, metadata, sitemap, RSS and exclusion of three local source drafts. Additional private outlines are isolated outside Astro. Empty content collections can emit expected warnings.
- A separate two-article synthetic build below /knowledge-base/ produced 96 pages including linked series entries, an archive, social assets and both RSS entries. All 3,111 internal links passed. The sample files remained outside this repository.
- Representative Chromium, Firefox and WebKit checks sampled widths 320, 375, 768, 1024 and 1440, including both themes. Automated axe checks cover selected public pages and the switching example. This is not a full WCAG certification.
- Lighthouse 13.8.0 mobile on the local formatted strings note reported performance 100, accessibility 100, LCP 0.9 s, CLS 0.002 and 166,252 bytes in one run. The local article targets are 90, 2.5 s and 0.1 respectively for performance, LCP and CLS. [Field metrics](https://web.dev/articles/vitals) require real user measurements. No live measurements are available.
- Git restoration plus a synthetic private snapshot recovered three tracked files and five private files with matching hashes in 108 ms on this Mac. Timings exclude installation or lost-device recovery.
- Local-only evidence lives in captures/v01 through captures/v06, .git/rc1.log, .git/lighthouse.json and .git/audit.json. Studio captures can contain private information. Never publish the evidence directory wholesale.

## Owner acceptance

Start from a clean public checkout. Open a note from search, follow a lesson to practice, reset a calculator after invalid input, inspect a simulator trace and check the archive and feed. In Studio create a practice note, edit metadata, reload after autosave, inspect history, check a numeric lab attempt and prepare a sample caption. Keep unapproved material private. Confirm the contact channels and publication name, inspect each claim and select a host only after completing these checks.
