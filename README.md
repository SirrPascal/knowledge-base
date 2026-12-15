# Pascal Gathungu · Engineering Hub

A static engineering portfolio, knowledge library, learning journal and publication. TypeScript and Astro render local Markdown and MDX into ordinary HTML. The production search index, fonts, diagrams, previews and feeds are served with the site.

[Engineering Hub](https://sirrpascal.pages.dev/) · [Daily operating guide](docs/daily-use.md) · [v1.0.0 release notes](docs/releases/v1.0.0.md)

## Start writing

Run `npm run studio` after `npm ci` for the [local authoring Studio](docs/releases/v0.3.md). Drafts and journal entries stay on this Mac. [Release history](CHANGELOG.md) includes learning, authoring and operating guides.

Use Node 24 and npm. From this directory, run `npm ci` on a fresh checkout. Then try a note.

```sh
npm run new:note -- "Parsing an interface counter"
npm run drafts
```

Open [the draft library](http://localhost:4322/knowledge/) and edit the generated file in `src/content/knowledge/`. Save to reload. The [author guide](docs/authoring.md) explains the fields, relationships and other commands. Use [the publication checklist](docs/publication.md) before changing `draft` to `false`.

**This source repository is public.** The draft flag filters the site build only. Keep unpublished files out of commits. The CLI adds new draft paths in ordinary Git checkouts. For other local drafts, add their repository-relative paths to `.git/info/exclude` and remove those entries when approved for publication. Review staged files with `git diff --cached` before committing.

## Run and verify

| Command | Purpose |
| --- | --- |
| `npm run dev` | Local development at [localhost:4321](http://localhost:4321/) with drafts hidden |
| `npm run drafts` | Local development with draft routes at [localhost:4322](http://localhost:4322/) |
| `npm run check` | Astro and TypeScript diagnostics |
| `npm test` | Vitest validation and template tests |
| `npm run scan` | Inspect staged blobs, working files, reviewed media and public assets |
| `npm run build` | Scan, render, index with Pagefind and check output, links, RSS and metadata |
| `npm run preview` | Serve the last build locally at [localhost:4321](http://localhost:4321/) |
| `npm run test:e2e` | Run Playwright against an existing build on a separate local port |
| `npm run test:privacy` | Rehearse a private study session through approved fixture publication and inspect Pagefind, HTML, feed and sitemap |
| `npm run rehearse` | Restore representative Git files and a disposable private workspace and verify hashes |
| `npm run verify` | Type check, unit tests, full production build and browser suite |

Install Chromium once with `npx playwright install chromium`. On a Mac with Google Chrome installed, the tests use that browser. Stop the running development server before switching preview modes. Use Ctrl+C for foreground servers or `npx astro dev stop` and `npx astro preview stop` for background servers.

## Edit the identity

Use `src/content/about.md` for biography and `src/config/profile.json` for the author, introduction, publication title, optional email and profile links. Supply verified entries with a short `label` and an HTTPS `url` in the `profiles` list. Blank channels stay hidden. The contact page deliberately offers RSS until professional contact information is available.

## Static hosting

The site defaults to loopback. Export `SITE_URL` as the approved absolute HTTPS address, including any repository path and trailing slash, before building. For a local deployment rehearsal use the reserved test hostname below.

```sh
SITE_URL=https://example.invalid/knowledge-base/ npm run verify
```

Rebuild with the actual address before publishing. Only `dist/` is deployable. Keep the source repository private if it contains unpublished writing. The GitHub Actions workflow checks pushes and pull requests. After approving a repository and address, select GitHub Actions for Pages, set the repository variable `SITE_URL`, then manually run the workflow on `main` with **deploy** checked and the approved URL and full commit SHA entered. Normal pushes do not deploy. Review the [release procedure](docs/publication.md).

Cloudflare Pages serves the production site at `https://sirrpascal.pages.dev/`. Run `npm run verify:pages` to validate with the production URL, then `npm run deploy:pages` for an authorized release. The root Wrangler configuration targets Pages; the old `knowledge-base` Worker has a separate redirect configuration. See the [Cloudflare release procedure](docs/operations.md#cloudflare-pages-production). Publishing and pushing require Pascal's approval.

## Project map

See the [historical RC3 verification report and owner checklist](docs/releases/v1.0.0-rc.3.md). Start with [release readiness](docs/readiness.md) and the [operations guide](docs/operations.md) before any rollout.

- [Phase 1 results and local screenshots](docs/implementation.md)
- [Product requirements and roadmap](docs/product.md)
- [Reference review and rationale](docs/discovery.md)
- [Architecture and information map](docs/architecture.md) and [decisions](docs/decisions/001-foundation.md)
- [Design system](docs/design.md)
- [Content management and authoring](docs/authoring.md)
- [Publication policy and release checklist](docs/publication.md)
- [Maintainer instructions](AGENTS.md)

The application lives in `src/components`, `src/layouts`, `src/pages` and `src/styles`. The collection definitions are in `src/content.config.ts`, with schemas and relationship logic in `src/lib`. Tests live in `tests/unit` and `tests/browser`. The `public` directory is copied directly to the output.
