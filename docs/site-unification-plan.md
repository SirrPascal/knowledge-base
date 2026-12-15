# Engineering Hub page unification plan

Make it clear where a learner is, what each destination offers, and where to go next. Start with navigation and the route from reading about ARP to watching a packet exchange. The shared layouts and theme already give most pages a recognizable identity.

The [implementation review](unification-review.md) records local changes, acceptance results and remaining release work. The audit below describes the original baseline.

## Audit evidence

On 15 December 2026, Chromium opened all 100 HTML pages in the local static build, including the 404 template. Each rendered one H1 and fit the 1440px viewport. Visual sampling covered Home, Knowledge, a Cisco IOS lesson, the ARP tool, Simulator and Protocol Explorer at 390, 820 and 1440px in both themes. All 36 sampled views fit the outer viewport. The Explorer diagram has its own scroll area on phones. On the phone homepage, keyboard activation opened the menu and focused Home. Escape returned focus to the menu button. These observations cover the sampled states. A full contrast and assistive-technology audit belongs in implementation.

Production and the local build differ. The public homepage at `https://sirrpascal.pages.dev/` returned HTTP 200. The public paths `/protocols/`, `/protocol-explorer/` and `/simulator/` returned the site's 404 page. The findings about those features apply to the local build.

| Pages inspected | What a visitor encounters | Proposed change |
| --- | --- | --- |
| Home, Journey, courses, modules, lessons, exercises and assessments | The header presents 12 peers and collapses at 1280px. Courses open through “Start a course” on Journey. On a course or lesson, the breadcrumb identifies Learning journey while the header highlights no section. Long curriculum trails occupy several lines on a phone. | Expose courses under Learn. Derive header and breadcrumb ownership from the same route map. On narrow screens show the immediate parent and current page, with the full ancestry available on demand. |
| Knowledge, resources and tags | Knowledge offers a domain tree, Resources groups source material by format, and Tags crosses collections. These are useful ways to find different material on the same subject. | Put Knowledge and Resources under Learn. Link relevant standards from notes and exercises. Keep tags as a secondary browse path. |
| Protocols, Simulator and Tools | Both `/protocols/` and `/protocol-explorer/` display “Protocol Explorer.” The first lists two foundational models, the second offers 39 lessons. Simulator links to the two foundational players. The ARP tool separately lets the learner change addressing inputs. | Give the reading index, packet workspace, scenario list and calculator distinct names and actions. Link between equivalent subjects using the specific lesson or scenario. Retain the existing entry URLs. |
| Labs, projects and writing | The header says “Labs” and its landing page says “Laboratory.” “Blog” opens “Beyond the Packet.” The local build contains an archive and no published blog article. | Use “Labs” consistently. Pair the publication name with “Blog” in the page introduction. Keep project case studies distinct from repeatable lab instructions. Offer a relevant published destination in empty states. |
| About, contact, footer and workspace | The main masthead uses Pascal Gathungu while the workspace uses SirrPascal with a diamond mark. Its brand link returns home. Site search and the workspace command palette both use Ctrl/Cmd K in their respective contexts. | Use the shared mark and an explicit Hub return link in the workspace. Keep its compact controls, shared theme preference and local search shortcut. Label the search scope in each context. |

## Proposed navigation

Keep the brand link as Home. Use these five primary destinations on desktop and the same groups in the mobile menu. Each group must expose its destinations with a keyboard and on touch. Keep Search and Theme in the masthead.

| Primary label | Destinations |
| --- | --- |
| Learn | Knowledge base, courses directly at Journey’s course list, protocol reading guides, resources |
| Practice | Protocol Explorer, simulation scenarios, labs, engineering tools |
| Projects | Published engineering case studies |
| Journey | Learning paths, recorded milestones and competencies |
| Blog | Beyond the Packet, archive and RSS |

Keep About and Contact in the footer and mobile menu. Retain the homepage introduction and its author link. Distinguish a course from a personal milestone by its purpose. A learner following a course should see Learn as the active group and the course as the breadcrumb parent. A visitor exploring the author's study record should see Journey. The same course can still be discovered from that record. Use exact-page semantics for a current destination and section styling or location semantics for its ancestor.

## First end-to-end change

Use ARP to prove the model before applying it to the remaining subjects.

1. Searching **ARP** in the local site currently returns the ARP reading lesson and the ARP visualizer. Add a clearly typed **Interactive lesson** result using the public lesson title and a tested workspace deep link.
2. From `/protocols/arp/`, offer **Watch the ARP exchange**. The existing `/protocol-explorer/#arp/1/1` link opened the ARP workspace in the audit. From there, offer **Read the ARP guide** without losing the ability to resume the workspace.
3. Offer **Try a different destination IP** at `/tools/arp/`. Link it back to the explanation of why local and remote destinations resolve different addresses. Include the appropriate exercise in `/simulator/` with its specific failure and learning goal.
4. Rename `/protocols/` to **Protocol reading guides** and reserve **Protocol Explorer** for the workspace. Retain the comparison page. Generate visible counts from the relevant catalog so two guides and 39 workspace lessons each have an unambiguous meaning.

## Implementation sequence

| Order | Work and affected sources | Completion check |
| --- | --- | --- |
| 1. Navigation and names | Define stable route ownership and labels. Consume them in `src/components/Header.astro`, `Crumbs.astro`, the footer in `src/layouts/Shell.astro` and the relevant page templates. Add a stable anchor to Journey's existing course list. | From Home, open a course, a lab and the Explorer through the menu. On a directly opened lesson, the current section and breadcrumb agree. Every previous header destination remains reachable. |
| 2. Connect the ARP journey | Use public identifiers from the content catalog, tool registry and Explorer catalog to resolve explicit relationships. Populate the ARP guide, scenario index, tool and workspace with destination-specific links. Extend Pagefind metadata and the development search fallback together. | A fresh browser can find the guide, run the ARP exchange, try an address and return. Direct links, Back, reload and workspace hashes preserve their intended destinations. Site search distinguishes guide, tool and interactive lesson. |
| 3. Align the remaining templates | Reuse `Index.astro` for collection introductions and `Reading.astro` for editorial text. Align section labels, breadcrumb treatment, link verbs, empty states and focus indicators across them. Use the same mark and theme control conventions in the workspace. Apply the ARP relationship pattern to TCP, then to other subjects where published material exists. | Knowledge, a course, a lab, a tool, a project, the blog archive and the workspace each identify their purpose and offer a relevant onward path. Long-form pages retain their reading measure and the packet workspace keeps space for its diagram and inspector. |
| 4. Validate and release | Exercise the shared header, search and return paths at root and repository-subpath builds. Update architecture, design and authoring guidance with the final route map and relationship rules. | Run Node 24 with the repository verification and scan commands. Check internal links, Pagefind, RSS, canonical URLs, sitemap and public visibility. Review captures at 320px, phone, tablet and desktop widths in both themes. Check keyboard focus and return, contrast, reduced motion, diagram scrolling and content overflow. |

Keep all route changes additive during the first rollout. Render cross-links only when both endpoints are published. Keep learner progress in its existing browser storage. Review a preview of the expanded site before a separately approved production release, then repeat the ARP journey and existing homepage, course, lab and tool smoke checks on the live domain.
