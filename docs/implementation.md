# Phase 1 implementation report

13 December 2026 · Engineering Hub v0.1

The website runs from the root of the `knowledge-base` repository. Phase 1 was verified locally before the first push. Deployment is a separate, manual operation.

[Open the local build](http://localhost:4321/) · [Review local blog drafts](http://localhost:4322/blog/) · [Authoring guide](authoring.md) · [Release checklist](publication.md)

## What is ready

| Route | Implemented experience |
| --- | --- |
| `/` | Author introduction, original network switch illustration, study paths, notes, featured work, labs and latest writing |
| `/knowledge/` | Four starter notes, eight domain pages, topic indexes, subtopics, breadcrumbs, local navigation, section outline, references and adjacent reading |
| `/journey/` | Six paths and three dated study milestones. Detail routes under `/journey/` and `/milestones/` link to exercises and notes |
| `/labs/` | Three synthetic exercises, a topology, downloadable addressing CSV, code, equations, tables and verification guidance |
| `/projects/` | Packet Tracer Lab Generator prototype and proposed Python toolkit with explicit limitations |
| `/blog/` | Editorial article pages, categories, dates, bylines, reading times and sharing. Three outlines await review. The public listing and RSS contain no posts yet |
| `/resources/` | Three annotated primary sources with external links |
| `/about/`, `/contact/` | Editable background and configurable professional channels. RSS is available while contact information is blank |
| `/tags/` | Generated cross-section indexes |
| `/rss.xml`, `/sitemap-index.xml`, `/robots.txt` | Static publishing and discovery files |

Article and project URLs include absolute canonical and Open Graph metadata. The pages offer Copy link and a LinkedIn share link. A reusable template renders 1200 × 630 PNG previews for projects and published articles. Production search loads Pagefind on demand and supports section filters. Use the magnifier, slash, Command+K or Control+K.

## Design and implementation

Astro 7.5.1 and strict TypeScript 6 render static HTML from seven typed Markdown/MDX collections. Stable keys resolve two-way relationships. Schemas validate controlled categories and type-specific metadata. The catalog rejects duplicate routes and keys, bad references and reversed dates. Public rendering excludes drafts before generating navigation and search. The local preview enables them only in development.

One shared layout keeps search, profiles and theme settings consistent. CSS tokens, blue technical linework, locally served Inter, Source Serif 4 and JetBrains Mono establish the editorial identity. The knowledge page uses three desktop columns and mobile disclosures. Essays use a narrower serif layout. Lab and project details pair a technical outline with scope and status. Shiki, KaTeX and SVG support code, formulas and diagrams. No database or hosted runtime is required.

See the [reference review](discovery.md), [design system](design.md), [architecture](architecture.md) and [decision records](decisions/001-foundation.md). The lockfile includes explicit css-what and KaTeX resolutions to address advisories in transitive dependencies. Revisit these overrides when upgrading the parent packages.

## Start and publish locally

```sh
cd knowledge-base
npm run new:note -- "Python dictionaries"
npm run drafts
```

Edit the file in `src/content/knowledge/`. Choose `domain: automation` and `topic: python` for this example. Review it at the draft URL. Use `new:lab`, `new:report`, `new:project`, `new:post`, `new:path`, `new:milestone` and `new:resource` the same way. Change the draft flag only after review.

Use `npm run dev` for ordinary development. Use `npm run verify` followed by `npm run preview` to serve the latest production output. Install dependencies on a fresh checkout with `npm ci` and `npx playwright install chromium`. Preview and development commands are alternatives when they share a port. See the [README](../README.md) for stopping background servers.

## Verification results

| Check | Local result |
| --- | --- |
| Astro diagnostics | 0 errors, 0 warnings, 0 hints |
| Vitest | 13 passed, including all eight creation commands and overwrite protection |
| Production build | 49 HTML pages, 21 Pagefind documents, 3 blog drafts excluded |
| Output checks | 1,529 internal link and asset references checked, plus fragments, unique titles, metadata, RSS, sitemap and draft routes |
| Playwright in Chrome | 12 passed, covering navigation, search, filtering, keyboard focus, clipboard, dark mode, math, drafts and layouts |
| Responsive inspection | 320, 390, 800, 1080 and 1440 CSS pixels across 12 routes. No horizontal page overflow detected |
| Automated accessibility | No violations in the selected axe WCAG rules on six representative pages in both themes |
| Dependency and source checks | npm audit reported zero known vulnerabilities. The local secret-pattern scan returned no matches |
| Isolated deployment rehearsal | Fresh dependency install and a project subpath build with an extra test post produced a populated feed. A separate draft note, its marker text and a draft-only image stayed out of the output |

The review caught an inline link distinction, a search shortcut label, Escape handling with a filled query and heading wrapping at wide desktop sizes. All were corrected and retested.

### Rendered screenshots

The local `captures/` directory contains desktop, dark theme, tablet, phone, navigation, knowledge article, lab, project and search screenshots. Git ignores these files. Run the production preview on port 4321 and `node scripts/screenshots.mjs` to regenerate them. To include an unpublished article, run the draft server on port 4322 and set `DRAFT_PREVIEW_PATH` to its local path. Draft sources stay outside the public repository.

## Remaining review and next phase

- The starter notes and exercises are newly written examples based on the supplied topics. No actual device run, employer material, private repository evidence or completed assessment is implied. Dates indicate when the entries were prepared. The three Studying records reflect the supplied activities. Review them before release.
- Native PKT generation was reported as demonstrated. Full network validation and reliable save-and-reopen behavior remain unresolved. The Python toolkit is presented as a concept. No simulator project files were supplied.
- Review the editable biography and publication title, add verified contact details if desired and choose a public URL. Until then, generated canonical links use localhost. The GitHub Actions workflow is prepared. A hosted workflow run, live LinkedIn preview and actual Pages deployment remain unverified.
- Browser checks used desktop Chrome with simulated screen sizes. A screen-reader review and tests on physical devices, Safari and Firefox remain useful. Pattern scanning cannot establish confidentiality. Review binary attachments manually.
- For the first editorial cycle of v0.2, add a Python note, connect it to a lab, record independently verified observations, then review one draft essay. Use that cycle to prioritize revision reminders and finer topic navigation.
