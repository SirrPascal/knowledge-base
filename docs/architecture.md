# Architecture and information map

Build-time Astro Content Collections → validated catalog of visible entries → static routes and feeds → Pagefind over rendered article bodies → output verification. The public site needs no account, hosted search, cookies or backend. Theme preference is local to the browser.

| Route | Entry point and next steps |
| --- | --- |
| / | Identity, recent study, active paths, projects and writing |
| /knowledge/ | Domains → topics → subtopics → articles. A stable note URL survives a move between topics. |
| /journey/ | Paths → recorded milestones → practice, projects, notes and assessment links |
| /labs/ | Exercises by category → topology, steps, checks and approved files |
| /tools/ | Local registry → static tool pages → browser calculations, traces and exports |
| /blog/archive/ | Filtered writing by year, format, category and series |
| /projects/ | Case studies → evidence, constraints, related labs and writing |
| /blog/ | Publication archive → dated article → sharing and RSS |
| /resources/ | Curated references by format → annotated source and original link |
| /tags/ | Cross-collection subjects |
| /about/, /contact/ | Editable background and optional approved channels |

Use explicit, globally unique record keys for relationships. A public cross-reference must resolve to a public entry. Slugs determine URLs, keys survive renaming. Grouping and navigation come from data. Domain metadata and editorial vocabulary live alongside content. Keep private work outside version control. The loopback Studio is built in memory and writes ignored private/studio data. The site never reads that directory. Approved Markdown and reviewed images cross into src/content only through explicit actions. The publication site and the Studio have independent servers and builds. See [architecture decisions](decisions/001-foundation.md) and [research](discovery.md).

Protocol Explorer adds `/protocols/`, `/protocols/tcp/`, `/protocols/arp/`, `/protocols/compare/` and `/simulator/`. The simulator landing page links to bounded protocol scenarios; it does not claim a topology editor. See [model boundaries and roadmap](protocol-explorer.md).

The dedicated `/protocol-explorer/` workspace supersedes the article layout as the primary interactive experience. A shared typed catalog drives network and sequence diagrams, stages, capture records and progress; the `/simulator/` entry stays separate. Shell workspace mode preserves metadata and skips only the standard header, footer and site-search modal to avoid competing keyboard shortcuts.

The visual-laboratory upgrade separates per-lesson visual definitions, original device glyphs, immutable failure scenarios, synthetic wire encoders and the rendering controller. One event timeline drives playback, diagrams, capture selection and walkthrough captions. Normalized animation phase is separate from network timestamps. The composite VoIP lab is separate from the approved 39-lesson review inventory. Synthetic PCAP downloads exist only in browser memory until the learner saves them.

## Shared navigation and learning destinations

The route ownership table in `src/lib/navigation.ts` supplies the masthead, footer links and breadcrumb group. Learn owns knowledge, resources, protocol guides and the curriculum, including exercises and assessments. Practice owns the interactive Explorer, scenarios, labs and tools. Projects and Blog own their editorial collections. Journey owns learning paths, milestones, competencies and evidence. About, Contact and Home remain directly addressable. Courses are discoverable at `journey/#courses`.

The protocol, tool and content catalogs retain their existing identifiers. `src/lib/protocol-links.ts` resolves Understand, Visualize, Experiment, Troubleshoot, Implement and Validate actions. Optional activities require a matching public record. The Explorer hash addresses a lesson, stage, packet and optional scenario. Pagefind's custom records make these client-side destinations independently searchable in a static build. The development fallback reuses the same record generator. The existing article catalog supplies blog search, feed and archive entries.

See the [implementation review and professional information audit](unification-review.md) for verified scope and planned protocol coverage.
