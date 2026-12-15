# Create, connect and publish an entry

## 1. Create a local draft

Run the command at the project root. Omit the title for an interactive prompt. The script writes one new file and refuses to overwrite an existing one. It sets both dates to the current Nairobi calendar date. The headings are prompts to edit or remove.

| Command | Collection | Important fields |
| --- | --- | --- |
| `npm run new:note -- "Python dictionaries"` | knowledge | domain, topic, optional subtopic, difficulty |
| `npm run new:lab -- "Compare interface counters"` | labs | category, environment, status, downloads |
| `npm run new:report -- "A missing return route"` | labs | troubleshooting headings, reproduction and verification |
| `npm run new:project -- "Counter reader"` | projects | status, stack, featured, optional source |
| `npm run new:post -- "Reading a lab trace"` | blog | category, author from profile |
| `npm run new:path -- "Network measurement"` | journey | order in the path list |
| `npm run new:milestone -- "Compare two readings"` | milestones | path key, competency state, assessments |
| `npm run new:resource -- "An interface reference"` | resources | format and original source URL |

Use a unique title within a collection. Edit `templates/*.md` to change future outlines. A new lab starts with a generic simulator environment and a new milestone points to the Python path. Replace defaults with the actual environment and path. Replace the resource URL and summary placeholders before publication.

## 2. Edit Markdown

A note such as `src/content/knowledge/python-dictionaries.md` could start like this.

```yaml
---
key: note-python-dictionaries
slug: python-dictionaries
title: Python dictionaries
description: Look up an interface description by port name.
published: "2026-12-13"
updated: "2026-12-13"
draft: true
domain: automation
topic: python
subtopic: collections
difficulty: Introductory
icon: braces
tags: [python, automation]
related: [python-variables, ios-generator, python-toolkit]
references:
  - label: Python tutorial on dictionaries
    url: https://docs.python.org/3/tutorial/datastructures.html#dictionaries
---
```

Use a level-two heading for the first section. The template already renders the page title. Level-two and level-three headings populate the outline. Prefer Markdown for portability. Rename to `.mdx` when you need a trusted component. MDX is executable source, so review imports and expressions before running it.

- Use fenced blocks with `python` for code or `text` for prompts, configurations and output. Put expected output in its own block. Code is highlighted and copy buttons are automatic.
- Markdown tables scroll on narrow displays. Use a quoted paragraph beginning with a bold label for a callout. Use inline dollar delimiters for math and double dollar delimiters for display equations.
- Store a reviewed SVG beside the entry and reference it as `![Meaningful topology description](./topology.svg)`. Never place draft-only assets in `public/`.
- To customize a share image, set `cover` to a reviewed relative file path under `public`, such as `covers/example.png`. Use a 1200 × 630 PNG or JPEG. Published projects and posts receive a generated fallback from `src/lib/social.ts`. The rest use the publication image.
- For lab downloads use a list of objects with `label` and `url`. The URL can be an approved external link or a relative path below `public/`. Prefer approved links for simulator files. Raw PKT and GNS3 files are ignored by Git as a precaution. A working example is the synthetic addressing CSV in the routing lab.

## 3. Organize relationships

The `key` is permanent and unique site-wide. The `slug` sets the final URL segment and must be unique in the collection. Use lowercase letters, numbers and hyphens. Preserve published slugs to avoid breaking shared URLs. Dates use YYYY-MM-DD. The update date must be at least the publication date.

Set `related` to keys, including keys from other collections. A single reference produces links in both directions. Public records cannot point to unpublished entries. While preparing an article, link outward from the draft. Its backlinks become visible on publication. Prefer these links for internal navigation because they resolve the deployment path automatically.

For example, the variables note connects to formatted strings, the generator lab and ultimately the proposed toolkit through the related entries. A new topic or subtopic appears from frontmatter alone. To add a domain or controlled category, edit `src/config/taxonomy.json`. Tags automatically create cross-section indexes. The exact controlled fields and difficulty values are in `src/lib/schemas.ts`.

A milestone uses a learning path's **key** in `path`. Choose one of Not started, Studying, Understood, Practised, Independent, Proficient or Advanced. Include evidence and date the change. Optional `assessments` contain labeled links to public material. The journey shows each path’s latest updated milestone, with alphabetical title order for a same-day tie. The home list uses Studying records. A missing milestone remains unassessed. There is no percentage calculation.

In Studio, open Study journal and choose a course and lesson from the suggestions. Choosing a lesson fills in its module, course and path. You can also type an unlisted study topic. Dates default to the Nairobi calendar day. Recording a session writes only to private storage. It leaves competency and course completion unchanged.

## 4. Review, then release

1. Run `npm run drafts` locally and open the generated route, for example [the dictionaries draft](http://localhost:4322/knowledge/python-dictionaries/) after the example command. A preview badge indicates unpublished work. The development search uses a local text index. Draft preview includes unpublished entries in that local index.
2. Review the page and follow [the publication checklist](publication.md). Replace the title, summary, example values, template headings and dates as needed. Keep unresolved findings explicit.
3. Set `draft: false` when ready. Blog entries also require explicit editorial approval with `approved: true`. The flag controls publication. A future date does not schedule release. Stop the draft server, run `npm run verify` and then `npm run preview`. Check the public route, links, Pagefind search and generated sharing image. For posts also check `/rss.xml`.
4. Review the intended files with Git, commit only approved material and use the release process. For Cloudflare Pages, follow the [static deployment procedure](operations.md#cloudflare-pages-production), including `npm run verify:pages` and the approved build-time `SITE_URL`. After deployment, inspect the canonical page before using Copy link or Share on LinkedIn. The share action opens LinkedIn's composer. Nothing is posted automatically.

See [Learning and knowledge](releases/v0.2.md) for course authoring, progress, evidence and topic hierarchy.
