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
