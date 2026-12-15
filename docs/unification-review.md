# Engineering Hub implementation review

## Work packages

| Package | Local result | Acceptance evidence |
| --- | --- | --- |
| WP01 Navigation | Complete | Five primary destinations, one menu model and a direct course-list anchor. Course, module, lesson, exercise and assessment deep links select Learn. Professional records select Journey. |
| WP02 Identity and names | Complete | Protocol reading guides and Protocol Explorer have distinct destinations and titles. The workspace and masthead share the Hub mark. Long breadcrumb trails collapse on phones. |
| WP03 ARP | Complete | Site search → ARP guide → packet exchange → wrong-neighbour scenario → addressing tool. The two-subnet lab and gateway assessment are linked by published entry key. |
| WP04 Search | Complete for the added material | The Pagefind index and development search use the same 55 interactive records. Uploaded article text, private learning records and workspace preferences are outside these records. |
| WP05 Shared templates | Complete for existing page families | The shared header, breadcrumbs, learning links, credential list and article layout serve their respective pages. The packet canvas retains its own workspace controls. |
| WP06 Subject coverage | Partial by design | ARP has six stages. TCP has a guide, exchange and retransmission scenario. Other subjects expose the activities present in their catalogs. Future labs and guides require authored material. |
| WP07 Progress | Complete for individual resume | Opening a bare workspace URL resumes the previous location on the same browser. An explicit lesson hash takes precedence. The existing completion key and version remain readable. |
| WP08 Responsive and accessible interaction | Locally reviewed | Five page types captured at 320, 390, 820 and 1440px in both themes before and after. Keyboard disclosure, focus return, reduced motion, scrolling and automated accessibility checks exercised. Physical devices and screen-reader sessions remain untested. |
| WP09 Regression | Locally verified | Unit coverage includes route ownership, supported workspace targets and visibility of optional activities. Browser coverage includes ARP discovery, scenario resume, article discovery, professional metadata and the existing 39-lesson suite. |
| WP10 Release | Local preview available. Hosted preview and production pending separate authorization. | No Git push, Cloudflare build, paid integration or account change was requested for this milestone. Deployment-trigger isolation still requires release-time verification. |

## Professional information audit

| Before | Evidence and local change | Outstanding |
| --- | --- | --- |
| The homepage and About gave a broad engineering introduction. | The owner-supplied résumé documents the BSc in Telecommunication and Information Technology at Kenyatta University, attendance from September 2020 to May 2025 and graduation in December 2025. The editable profile distinguishes attendance from graduation. | Further study is described as a learning interest. |
| Experience had no dated public history. The résumé summary and dated experience section disagreed on the current role. | Pascal confirmed the network and unified communications internship is current. The site lists both Kenya Airways internships, Silvertech InterWebs and Adrian Kenya. Responsibilities use broad, résumé-supported descriptions. | A future role change belongs in the shared profile. |
| About contained no credential inventory. | Twelve records are backed by the public profile or its public activity, with additional corroboration in the résumé. Certifications, course and program completions and training badges have distinct labels. | The issuing months of Fortinet NSE 1 and the Oracle badge are unknown. Six direct issuer links were verified. Six more records rely on public profile evidence. |
| The blog had three unpublished outlines and an empty public archive. | Five original article pages corroborate the byline, date and title. New Hub entries contain short summaries and a link to the original. They appear in the archive, Pagefind, Journey and RSS. The AWS reports also appear on Labs. | The public index surfaced these five articles. Completeness of the private LinkedIn account history is unknown. |
| The Hub linked GitHub and lacked a shared professional timeline. | LinkedIn joins the existing contact links. About and article structured data reference the same Person. Journey combines dated experience, education, credentials and writing from existing records. | No unsupported project results, credentials in progress or employer evidence were added. |

The credential inventory is editable in `src/config/profile.json`. Projects and articles use their existing content collections. Use the public profile as the general source for credentials. The private résumé, contact identifiers and employer systems documentation stay outside the checkout. [Public professional profile](https://www.linkedin.com/in/pascal-gathungu-b2a784262/)

### Credential evidence

The résumé contains six public credential links. Each returned a record with the matching recipient and achievement. Verification links appear beside the corresponding About entries. The Journey timeline links to each entry with a known month.

| Issuer | Credential | Issued | Expires where reported | Evidence |
| --- | --- | --- | --- | --- |
| Amazon Web Services | Cloud Practitioner | Dec 2025 | Dec 2028 | Credly |
| ALX Kenya | Professional Foundations | Sep 2025 | | ALX Savanna |
| ALX Kenya | AI Career Essentials 2.0 | Oct 2025 | | ALX Savanna |
| LinkedIn Learning | Troubleshooting networks | Apr 2026 | | Completion certificate |
| LinkedIn Learning | Windows 11 support | Apr 2026 | | Completion certificate |
| LinkedIn Learning | Social engineering awareness | Apr 2026 | | Completion certificate |
| LinkedIn Learning | VoIP and unified communications | Sep 2026 | | Public profile |
| Fortinet | NSE 1 | Unknown | | Public activity |
| Fortinet | NSE 2 | Jul 2026 | Jul 2028 | Public profile |
| Fortinet | Cybersecurity and Cloud Fundamentals 1.0 | Jul 2026 | | Public profile |
| Cisco | Introduction to Cybersecurity | Jul 2026 | | Public profile |
| Oracle | IT Systems Excellence | Unknown | | Public activity |

### Article inventory

| Original date | Hub entry | Original publication |
| --- | --- | --- |
| 13 Feb 2026 | Building a VPC and Launching a Web Server on AWS | [LinkedIn article](https://www.linkedin.com/pulse/building-vpc-launching-web-server-aws-lessons-from-guided-gathungu-r6yff) |
| 13 Feb 2026 | IAM Fundamentals | [LinkedIn article](https://www.linkedin.com/pulse/iam-fundamentals-what-hands-on-aws-lab-taught-me-access-gathungu-l4dwf) |
| 22 Jan 2026 | Variable-Length Subnet Masking | [LinkedIn article](https://www.linkedin.com/pulse/variable-length-subnet-masking-pascal-gathungu-0zxrf) |
| 12 Jan 2026 | Why Binary Still Matters | [LinkedIn article](https://www.linkedin.com/pulse/why-binary-still-matters-pascal-gathungu-uvdlf) |
| 23 Oct 2025 | You are Using AI Wrong for Learning. Here is How to Fix It. | [LinkedIn article](https://www.linkedin.com/pulse/you-using-ai-wrong-learning-here-how-fix-pascal-gathungu-ueuof) |

## Protocol expansion decisions at the original release

The [53-lesson expansion](protocol-explorer.md#current-catalog) supersedes this initial inventory and candidate table.

The release contains 39 standalone lessons, one additional composite VoIP lab and 15 lesson/scenario destinations. Of the 39, 16 have serialized bytes for every packet in the base exchange. They are Ethernet, ARP, IPv4, IPv6, ICMP, ICMPv6, TCP, UDP, HTTP, DNS, DHCP, TFTP, SMTP, NTP, Syslog and RTP. The remaining 23 use illustrative or partially encoded exchanges. A base exchange and a failure variant must each qualify for capture export independently.

| Proposed next batch | Existing learning material | Candidate work |
| --- | --- | --- |
| Enterprise | OSPF and BGP offer routing examples | IS-IS, BFD, LACP, LLDP and VRRP all need standalone lessons. Start with LLDP and link a captured advertisement to the switch port and neighbour table. |
| Security | IKEv2, RADIUS, TACACS+ and 802.1X already have lessons. IPsec already has a family lesson. | Design an ESP inspection exercise within the IPsec family. Model the visible encapsulation and encrypted payload boundary. |
| Voice | SIP and RTP already have lessons. WebRTC and the VoIP lab already use SDP and connectivity checks. | Decide which SDP, STUN and ICE learning objectives warrant standalone pages. Reuse the existing call scenario for relationships. |
| Infrastructure | BGP covers a basic session and prefix exchange. | VXLAN, BGP EVPN, NETCONF, gNMI and QUIC need their own scoped exchanges. Keep the overlay data path distinct from its control plane. |

Of the proposed next 20 names, six already have dedicated lessons. The other fourteen include variants and topics already present in composite exercises. Longer-term coverage can add multicast, industrial, mobile, storage, IoT and service-provider families after the next batch has verified traces. Catalog targets of 60, 100, 150 and 200 are roadmap targets only. The next cross-protocol exercise to evaluate is a secure web request, followed by overlay reachability and enterprise Wi-Fi authentication. The existing VoIP lab is the reference for linking stages across protocols.

Each addition needs an official source, stated model limits, internally consistent success and failure traces, a test of the recovery path, and a relevant learning link. Claim export support only when frame validation and a capture-reader check succeed.

### Candidate library by domain

The following backlog groups the remaining proposals after removing standalone lessons already in the catalog. Versions and extensions need a separate objective before they earn another lesson. In particular, check SSH-2 against the existing SSH exchange, SMB3 against SMB and SNMPv3 against SNMP. A technology or framework may need a guided scenario spanning several protocols.

| Domain | Candidates for scope review |
| --- | --- |
| Routing and multicast | EIGRP, RIPng, OSPFv3, MP-BGP, PIM-SM, IGMPv3, MLDv2, HSRP, GLBP |
| Switching | RSTP, MSTP, CDP, VTP, DTP, MACsec, EAPOL, UDLD, ERPS |
| Overlays and provider transport | GRE, mGRE, NHRP, AH, L2TP, MPLS, LDP, RSVP-TE, Geneve, SRv6 |
| Voice and video | RTCP, SRTP, SRTCP, TURN, H.323, H.248, MGCP, SCCP, BFCP, MSRP |
| Identity and secure services | LDAP, LDAPS, EAP-TLS, PEAP, SAML 2.0, OAuth 2.0, OpenID Connect, OCSP, ACME, DNSSEC, DoH, DoT, SSH-2 |
| Management and automation | RESTCONF, gRPC, SNMPv3, NetFlow v9, IPFIX, sFlow, Syslog over TLS, PCEP, BMP, TWAMP, OWAMP |
| Web, transport and messaging | HTTP/3, HTTP/2, WebTransport, SCTP, MPTCP, DCCP, AMQP, CoAP, NATS, Kafka wire protocol |
| Wireless and mobile | IEEE 802.11, WPA2 handshake, WPA3 SAE, CAPWAP, 802.11r, GTP-U, GTP-C, Diameter, NGAP over SCTP, PFCP, NAS, S1AP |
| Industrial and IoT | Modbus TCP, BACnet/IP, DNP3, EtherNet/IP, PROFINET, EtherCAT, OPC UA, IEC 61850 GOOSE, Zigbee, Thread, LoRaWAN, Bluetooth LE ATT/GATT, Matter, 6LoWPAN |
| Storage and time | iSCSI, Fibre Channel, FCoE, NVMe/TCP, NVMe/RDMA, RoCEv2, NFSv4, SMB3, SMB Direct, PTP, NTS |

## Validation record

The initial clean install on Node 24 passed 155 unit and 42 browser tests and verified 100 pages with 3,362 internal links. Local capture evidence is stored in the ignored `captures/unification/before/` and `after/` directories. The five columns in each overview are Home, About, the ARP guide, Protocol Explorer and Blog. Rows run from phone to desktop widths, light then dark.

The final Node 24 verification passed 158 unit tests and 44 browser tests. Astro check returned zero diagnostics. The expanded build generated 115 HTML pages and verified 4,349 internal links, production-origin canonical URLs, social images, RSS, sitemap and exclusion of all three drafts. The Pagefind client returned 131 searchable records, comprising 76 document results, 39 standalone exchanges, one composite lab and 15 scenario destinations. All 131 URLs and section labels matched the development search catalog. ARP, Fortinet and the binary article also produced matching results in browser checks. Both new browser journeys passed under `/knowledge-base/`, including the Pagefind deep link. The local secret scan passed. npm audit reported zero known dependency vulnerabilities.

The 320px sweep found a long Telecommunications heading that exceeded the viewport. The collection layout now scales headings for narrow screens. On recheck, all 115 routes fit at 320px, had one primary heading and selected their expected navigation group where applicable. The local screenshot viewer at `captures/unification/compare.html` opens all 80 captures in pairs. Build warnings include an empty evidence collection and a large, lazy-loaded Three.js chunk. The 3D renderer loads only on explicit selection.

Direct HTTP checks of the 81 distinct HTTPS anchors in the generated pages returned 80 successful responses. LinkedIn returned HTTP 999 for automated access to the profile. The indexed profile and original article documents were available for comparison. Source and result pairs are recorded in the ignored local capture directory.
