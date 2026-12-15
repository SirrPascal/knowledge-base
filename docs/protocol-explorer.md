# Interactive Protocol Explorer

## Current catalog

There are 53 standalone interactive lessons (19 Core, 24 Application, 10 Security), a separate VoIP lab and 29 lesson-specific troubleshooting destinations. The 28 fault definitions include a certificate exercise shared by TLS and HTTPS. The release adds these 14 lessons to the original 39. Each includes a successful trace, a fault, a diagnostic, two correction choices, a related lesson and a standards reference. Search and review progress use the existing IDs.

| Lesson | What to inspect | Troubleshooting exercise |
| --- | --- | --- |
| IS-IS | Circuit IDs and a single-path cost | Stale circuit echo |
| BFD | State changes and detection window | Lost control refresh |
| LACP | Actor and partner keys for two members | Second member excluded |
| LLDP | Chassis and port TLVs, neighbor expiry | Missed advertisements |
| VRRP | Priority zero and backup skew time | Wrong virtual router ID |
| VXLAN | Outer tunnel endpoints, VNI and inner MACs | Unknown segment |
| BGP EVPN | Type 2 advertisement and withdrawal | Route target mismatch |
| QUIC | Initial, Handshake and Application numbers, stream offsets | Small Initial datagram |
| SDP | Audio format and hold direction | Rejected media line |
| STUN | Binding IDs and translated socket | Delayed duplicate response |
| ICE | Triggered checks and nomination | Lost nomination |
| NETCONF | Candidate edit and commit replies | Schema rejection |
| gNMI | Snapshot, synchronization and sample delta | Counter reset |
| IPsec ESP | Visible SPI and per-direction counters | Duplicate delivery |

The three additional serialized base exchanges are LLDP, VRRPv3 over IPv4 and STUN on the server LAN. Together with the [previous 16](unification-review.md#protocol-expansion-decisions-at-the-original-release), 19 lessons support PCAP download. TShark decoded all ten new frames, including the mapped socket and virtual router advertisements. The remaining 34 lessons use selected fields or partial examples. Faults never enable export. The LLDP inspector updates on receipt and expires the stale entry at the local timeout. Other observations use fixed examples, including the IS-IS cost and the gNMI rate. These are educational traces with no real device traffic.

See [authoring](authoring.md) for the exchange schema and [isometric lab](isometric-lab.md) for renderer details. The following sections record earlier milestones and their historical counts.

The revised brief supersedes the initial article-based milestone. `/protocol-explorer/` is a dedicated browser workspace. Pascal explicitly approved the proposed 39-name release inventory on 2026-12-15 after the actual NetLab library proved different. The older `/protocols/` TCP/ARP readings remain available; the main navigation now opens the workspace. The general network simulator remains separate.

## Reference inspection and scope reconciliation

The reference at https://netlab.thecybersecguru.com/protocol-explorer loaded in JavaScript-enabled Playwright after earlier timeouts. Its categories, 39 entries and expanded stage lists were inspected. Network/Sequence switching and packet selection were exercised. Screenshots are local review artifacts under `captures/reference/`; no reference assets, branding, instructional text or source code are included in the product. The user’s described screenshot was not actually attached; the live interface and written layout specification guided the design.

Actual observed inventory (numbers are lesson-stage counts):

| Core (11) | Application (19) | Security (9) |
| --- | --- | --- |
| QUIC (6) | HTTP (5) | HTTPS (6) |
| TCP (6) | WebSocket (6) | DNS over HTTPS (5) |
| UDP (5) | WebRTC (8) | DNSSEC (6) |
| IP (5) | SIP (6) | WPA3 (5) |
| BGP (8) | RTSP (6) | RADIUS (8) |
| IPv6 (6) | RTMP (6) | SSH (6) |
| ICMP (6) | DNS (5) | TLS/SSL (6) |
| IGMP (6) | DHCP (6) | WireGuard (6) |
| Ethernet (6) | NTP (5) | IPsec (6) |
| PPPoE (6) | Captive Portal (6) | |
| Wi-Fi (5) | SMTP (6) | |
| | POP3 (5) | |
| | IMAP (5) | |
| | FTP (6) | |
| | SMB (8) | |
| | HTTP Proxy (7) | |
| | SOCKS5 (4) | |
| | Reverse Proxy (6) | |
| | Modbus (6) | |

The source exposes capture comparison, playback speed, search, fullscreen, theme, guide and panel controls. Comparison mode and its two-packet selection controls were observed, and command search and mobile layout were inspected. A complete behavioral audit of every reference control is not claimed. Its exact lesson wording is not republished. Our stage content and sequences are original bounded examples, with standards references in each definition.

## Local visual-laboratory milestone (2026-12-15)

This upgrade preserves the approved 39 lessons and adds a separate composite VoIP lab. It is a working local milestone, **not completion of every advanced feature in the latest brief**. All 39 have original scenarios, recognizable device roles, guided state observations, synchronized Network/Sequence views and visual field summaries. Fifteen have complete synthetic Ethernet examples; the other 24 remain logical messages. A guided state observation is not a complete implementation of a protocol state machine.

The baseline screenshots under `captures/explorer/baseline/` show repeated cube symbols and a single-line packet path. The revised diagrams use 12 original SVG device kinds: desktop, laptop, mobile, desk phone, router, switch, firewall, server, DNS server, DHCP server, access point and cloud. There is no imported vendor artwork. Link styles are schematic; the drawings are not a physical cabling inventory or device emulator.

## Functional comparison and acceptance

| Capability | Implemented and exercised | Remaining limitation |
| --- | --- | --- |
| Workspace | Existing panels, search, themes, deep links and review storage retained | No arbitrary topology editor |
| Visual catalog | All 39 approved lessons have distinct scenarios, device roles, state observations and field summaries | Bounded exchanges, not exhaustive state machines |
| Packet movement | Directed paths, reverse exchanges, ARP/DHCP broadcast fan-out, link-local control multicast labels, deterministic loss/rejection markers | No general multicast routing, congestion, fragmentation or reassembly engine |
| Playback | Pause preserves movement phase; next/previous/reset, four speeds and keyboard-operable event scrubber share one timeline | Event timing is pedagogical; playback speed does not change network latency |
| Forwarding | Routed IPv4/IPv6 examples keep endpoint addresses and update hop budget/link headers; switch example preserves frames | No configurable route solver, OSPF SPF or STP port-role calculation |
| Inspector | Actual hex/binary bytes, field-range highlighting, layer descriptions and PCAP export for 15 lessons | Remaining 24 have semantic fields only; no fabricated ciphertext |
| Troubleshooting | 11 scenario definitions, diagnostic hints, incorrect-correction feedback and restoration of the successful trace | No arbitrary packet-loss percentage, MTU, routing metrics, address or port parameter editor |
| VoIP | Seven device roles; discovery, registration, secure signaling, NAT, relay and media observations; three failures | Composite vendor-neutral workflow; some exchanges grouped, no live calls or employer configuration |
| Media | Original local SVG walkthroughs with captions, transcript, controls and fullscreen action | No prerecorded video shipped; optional native-video branch has no approved source to exercise |
| Accessibility | Keyboard controls, focus retention, reduced motion, both themes; phone/tablet/desktop captures and axe checks | Automated checks do not constitute full WCAG certification |

The Network/Sequence views, caption, inspector, event scrubber and walkthrough all select the same lesson event. Pausing freezes the normalized animation clock. Reduced motion places the marker at its outcome without traveling. Local stages do not invent packets. Broadcast observers are drawn but generate no fictitious replies. A TLS name rejection stops at the receiving client; the VoIP return-media rejection stops at the intermediate firewall.

## Serialization and export

Complete synthetic examples: **Ethernet, ARP, IPv4, IPv6, ICMP, ICMPv6, TCP, UDP, HTTP, DNS, DHCP, TFTP, NTP, Syslog and RTP**. Together these contain 47 frame observations. Ethernet and routed examples aggregate observations from multiple drawn links; a forwarded datagram can appear more than once. These are generated educational fixtures, not captures collected from a network.

Capture lengths include Ethernet padding and exclude FCS, preamble and inter-frame gap. Applicable IPv4, ICMP, ICMPv6, TCP and UDP checksums are generated and independently checked. NTP uses a declared synthetic time origin; T4 is a local observation. RTP uses original PCMU silence samples, not recorded audio. DHCP broadcasts preserve transaction ID and client hardware address. Ciphertext and authentication proofs are deliberately not invented.

PCAP exports use Ethernet link type 1 and microsecond timestamps beginning at zero. Export is available only for complete base lessons, not mixed conceptual lessons or failure branches. The inspector highlights actual byte offsets; integer conversions elsewhere remain explicitly separate from packet dumps.

The installed Wireshark `tshark` decoded all 15 exports with no malformed-packet reports. IP/TCP/UDP checksum checking was enabled and reported valid checksums. RTP required an explicit UDP-port decode rule; the final TFTP acknowledgment was also verified with an explicit rule. This validates these exact generated fixtures, not arbitrary external captures or full standards conformance.

## Failure scenarios

| Scenario | Observable change | Simulated correction |
| --- | --- | --- |
| TCP first SYN loss | Same sequence retransmitted after a 1-second teaching RTO | Restore delivery and retry |
| UDP sample loss | Second datagram marked lost without a UDP retry | Restore path and application loss handling |
| DNS unreachable | Query followed by a local timeout, not NXDOMAIN | Restore resolver path |
| DHCP silence | DISCOVER without OFFER; no bound lease | Restore broadcast/relay path |
| TLS / HTTPS name mismatch | Authentication flight rejected; no application request | Correct certificate identity |
| RTP loss | Missing receiver copy of sequence 101 | Restore media path and monitor loss |
| RTP arrival jitter | Receiver order 100, 102, 101 with unchanged sampling timestamps | Reduce delay variation and size playout buffer |
| SIP policy rejection | 403 to INVITE, then non-2xx ACK | Correct caller authorization |
| VoIP return-media block | Signaling works; inbound desk-phone audio stops at firewall | Permit negotiated return media |
| VoIP registration rejection | 403 to REGISTER; call setup stops | Correct PBX registration policy |
| VoIP TURN unavailable | No usable relay allocation; mobile call path stops | Restore configured relay access |

These use original bounded teaching branches derived from standards, including [TCP RTO](https://www.rfc-editor.org/rfc/rfc6298.html), [TLS service identity](https://www.rfc-editor.org/rfc/rfc9525.html), [RTP](https://www.rfc-editor.org/rfc/rfc3550.html), [DHCP](https://www.rfc-editor.org/rfc/rfc2131.html), [SIP](https://www.rfc-editor.org/rfc/rfc3261.html), [ICE](https://www.rfc-editor.org/rfc/rfc8445.html) and [TURN](https://www.rfc-editor.org/rfc/rfc8656.html). No commands are sent to external systems. Practice branches do not mark additional stages reviewed or overwrite base content.

## Architecture and authoring

| File | Responsibility |
| --- | --- |
| `src/explorer/model.ts` | Typed lessons, endpoints, packets, stage selection and bounded review progress |
| `src/explorer/catalog.ts` | Approved 39-lesson registry and synthetic packet definitions |
| `src/explorer/visuals.ts` | Per-lesson scenario, device roles, field focus, state observations, shared timeline and normalized playback clock |
| `src/explorer/illustrations.ts` | Original SVG device and connection primitives |
| `src/explorer/scenarios.ts` | Immutable failure transformations and separate composite VoIP lab |
| `src/explorer/wire.ts` | Original HTTP/TCP/ARP Ethernet serialization and shared checksum/transport primitives |
| `src/explorer/serialization.ts` | Twelve additional serialized lessons, byte ranges and bounded PCAP export |
| `src/explorer/workspace.ts` | Shared controls, visualization, selection, inspection, dialogs and persistence |
| `src/explorer/workspace.css` | Scoped layout, diagram semantics, responsive panels, focus and themes |
| `src/components/ProtocolMedia.astro` | Local SVG walkthrough surface and optional native video/caption/transcript shell |
| `src/pages/protocol-explorer/index.astro` | Static workspace route with shared site metadata |
| `tests/unit/explorer-visual.test.ts` | Timeline/clock, all visual profiles, failure invariants, independent checksums, export and byte bounds |
| `tests/browser/explorer-visual.spec.ts` | New controls, all failure corrections, downloads, media, focus, themes and viewport checks |

Rendering follows data-defined endpoints and paths; scenario-specific branching is isolated from the shared renderer. No new packages, backend, paid service, database or mandatory media service were added. Source, visualization and packet state remain distinct. Local review data retains `engineering-hub-protocol-explorer-v1`; there is no migration of the existing progress format. The original `/protocols/` reading lessons and `/simulator/` entry are preserved.

See the [media inventory](protocol-media.md) for sources and licensing. Add an approved, locally hosted video only with captions and a transcript; use the route helper for asset URLs under a subpath. No binary assets were imported or added to the reviewed-media manifest in this milestone.

## Deployment safeguards

Earlier read-only Cloudflare inspection confirmed successful Pages deployment `535aeff1-4f10-49d5-843f-45db0f558057` at `sirrpascal.pages.dev`, from migration commit `23374a54a30bc830a902d2c7b8809e402e9f27af`. That is prior deployment evidence, not a new availability test during this visual upgrade.

The existing `sirrpascal` Worker watches `SirrPascal/knowledge-base` on `main`, runs `npm run build`, then `npx wrangler deploy`. No trigger, Worker, deployment or account configuration was changed. **This milestone remains local and uncommitted. No push or deployment is authorized until trigger isolation and explicit release approval.**

## Pending advanced work

- Serialization for the remaining 24 lessons, including standards-valid negotiation and authentication fixtures where applicable. Partial header mockups must not be labeled complete captures.
- Full routing, STP port decisions, OSPF SPF, configurable topology/interface tables, congestion, teardown, MTU, fragmentation and reassembly models.
- More failure branches, including routing loops, OSPF/BGP adjacency problems and configurable network parameters. Current NAT and media-policy examples are deterministic teaching paths, not a general NAT/firewall engine.
- Recursive DNS hierarchy, dynamic voice playout/jitter calculations and vendor-specific labs supported by approved public documentation.
- Approved prerecorded media and validation of actual video playback, captions and loading failure. Current SVG walkthroughs remain the tested default.
- Broader assistive-technology and device performance audits. Production publication remains blocked as described above.

## Validation results

The full verification passed **151 unit tests and 39 browser tests**, with zero Astro errors or warnings. Existing publication, Studio, privacy, learning, calculator, navigation and site accessibility regressions remain covered. Production-origin build: **100 pages, 3,362 internal links, 70 Pagefind-indexed pages**, three excluded drafts, RSS/sitemap/canonical/social verification. The repository-subpath build also passed, with all 10 workspace browser checks passing under `/knowledge-base/`. A malformed-deep-link regression also passed in the final full suite. The production-origin build was restored for local review.

New browser coverage includes phase-preserving pause, broadcast versus unicast, local-stage scrubbing, real PCAP bytes, field highlights, all failure branches and corrections, deep-link reload, composite device roles, captions/transcript, no third-party media requests, reduced motion and axe checks. Updated captures at 390, 800 and 1440 pixels in both themes are under `captures/explorer/visual-{width}-{theme}.png`; the original workspace captures are retained too. Mobile diagrams scroll to preserve label size; Fit view offers a whole-topology overview.


## Approved protocol coverage matrix

All rows have guided animated exchanges, packet inspection, distinct role illustrations and state observations. Wire means a complete bounded synthetic example, not complete protocol coverage. A dash under failure means no implemented failure branch.

| Protocol | Guided packets | Visual decision focus | Wire bytes / PCAP | Failure branches |
| --- | --- | --- | --- | --- |
| Ethernet | 4 | MAC forwarding table | Yes | — |
| ARP | 2 | Neighbor cache | Yes | — |
| IPv4 | 4 | Forwarding decision | Yes | — |
| IPv6 | 4 | IPv6 forwarding | Yes | — |
| ICMP | 2 | Echo correlation | Yes | — |
| ICMPv6 | 2 | IPv6 echo correlation | Yes | — |
| TCP | 3 | TCP connection state | Yes | First SYN lost |
| UDP | 3 | Datagram delivery | Yes | Second datagram lost |
| STP | 3 | Root election | Semantic only | — |
| OSPF | 6 | Adjacency and database | Semantic only | — |
| BGP | 5 | BGP control plane | Semantic only | — |
| HTTP | 7 | Web request dependencies | Yes | — |
| HTTPS | 6 | Trust and confidentiality | Semantic only | Certificate name mismatch |
| WebSocket | 6 | Upgrade and frame state | Semantic only | — |
| WebRTC | 7 | Signaling versus media | Semantic only | — |
| SIP | 6 | Call dialog | Semantic only | Call rejected by policy |
| RTSP | 6 | Media control session | Semantic only | — |
| DNS | 2 | Resolver answer | Yes | Resolver unreachable |
| DHCP | 4 | Lease acquisition | Yes | No DHCP offer |
| FTP | 7 | Control versus data | Semantic only | — |
| TFTP | 3 | Stop-and-wait transfer | Yes | — |
| SMTP | 8 | Mail transaction | Semantic only | — |
| POP3 | 8 | Mailbox transaction | Semantic only | — |
| IMAP | 4 | Mailbox selection | Semantic only | — |
| NTP | 2 | Clock estimate (milliseconds) | Yes | — |
| SNMP | 2 | Management polling | Semantic only | — |
| Syslog | 2 | Event severity | Yes | — |
| MQTT | 6 | Publish / subscribe | Semantic only | — |
| SMB | 6 | File access scope | Semantic only | — |
| RTP | 3 | Media playout | Yes | Audio packet loss; Variable arrival delay |
| TLS | 5 | Handshake trust | Semantic only | Certificate name mismatch |
| SSH | 6 | Secure session | Semantic only | — |
| IPsec | 3 | Tunnel envelope | Semantic only | — |
| IKEv2 | 4 | Security associations | Semantic only | — |
| RADIUS | 4 | Access decision | Semantic only | — |
| TACACS+ | 6 | Administrative AAA | Semantic only | — |
| Kerberos | 6 | Ticket journey | Semantic only | — |
| 802.1X | 6 | Controlled port | Semantic only | — |
| WireGuard | 4 | Peer tunnel state | Semantic only | — |

## Performance and review evidence

The built workspace module measured **107,517 bytes uncompressed / 37,792 bytes gzip** (about 38 KB), compared with the earlier approximately 21 KB gzip foundation. This includes all 39 visual definitions, the composite lab, additional serialization and original SVG rendering. No runtime dependency was added. Further growth should consider splitting optional lesson families; that optimization is not needed to claim current functionality.

Three local, unthrottled headless-Chromium contexts measured DOMContentLoaded at approximately **19–99 ms** and load at **50–108 ms**. Each then played the composite lab for two seconds; the browser reported no long tasks over 50 ms and no client errors. These are short local samples, not a Lighthouse score, mobile-network budget or production performance guarantee. The final deep-link guard and transcript expansion do not change the approximately 38 KB gzip characterization.

The secret scanner and `git diff --check` passed. No scanner exceptions, deployment commands, account settings, Git history or public assets were changed. New and modified source files are listed in the architecture table above; the earlier uncommitted Shell/Header and foundation work remains intact. Screenshots and generated verification PCAPs remain ignored review artifacts. No binary asset was staged.
