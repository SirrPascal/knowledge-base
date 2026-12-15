import { expansion } from './expansion';
import type { Lesson, Packet } from './model';

export type DeviceKind =
  | 'desktop'
  | 'laptop'
  | 'mobile'
  | 'phone'
  | 'router'
  | 'switch'
  | 'firewall'
  | 'server'
  | 'dns'
  | 'dhcp'
  | 'wireless'
  | 'cloud';
export type Medium = 'ethernet' | 'wireless' | 'fiber' | 'tunnel';
export type VisualProfile = {
  scenario: string;
  principle: string;
  lens: string;
  fields: string[];
  devices: DeviceKind[];
  medium: Medium;
  states: string[];
};
const profile = (
  scenario: string,
  principle: string,
  lens: string,
  fields: string[],
  devices: DeviceKind[],
  states: string[],
  medium: Medium = 'ethernet',
): VisualProfile => ({ scenario, principle, lens, fields, devices, states, medium });
// Original bounded visual narratives. States describe the teaching observation after an event;
// they are not substitutes for the complete protocol state machines.
export const visuals: Record<string, VisualProfile> = {
  ...Object.fromEntries(expansion.map(({ base, profile }) => [base.id, profile])),
  ethernet: profile(
    'Two workstations exchange traffic through a learned switch.',
    'Learning uses the source MAC; forwarding uses the destination MAC.',
    'MAC forwarding table',
    ['Source MAC', 'Destination MAC', 'Egress'],
    ['desktop', 'switch', 'desktop'],
    ['Learn A on port 1', 'Forward to port 2', 'Learn B on port 2', 'Forward to port 1'],
  ),
  arp: profile(
    'A workstation resolves its neighbor before sending IPv4 traffic.',
    'A broadcast asks everyone on the link; the matching host replies directly.',
    'Neighbor cache',
    ['Target IPv4', 'Sender IPv4', 'Sender MAC'],
    ['desktop', 'server', 'laptop'],
    ['192.0.2.20 → unresolved', '192.0.2.20 → 02:00:00:00:00:20'],
  ),
  ipv4: profile(
    'A client reaches a server on a different IPv4 subnet.',
    'Routing changes the link envelope and TTL, not the end-to-end addresses.',
    'Forwarding decision',
    ['Destination', 'TTL', 'Protocol'],
    ['desktop', 'router', 'server'],
    [
      'Select default gateway',
      'Route to 198.51.100.0/24',
      'Select return gateway',
      'Route to 192.0.2.0/24',
    ],
    'fiber',
  ),
  ipv6: profile(
    'A routed IPv6 exchange crosses one gateway.',
    'Each forwarding hop decrements Hop Limit; routers do not fragment IPv6.',
    'IPv6 forwarding',
    ['Destination', 'Hop Limit', 'Next Header'],
    ['laptop', 'router', 'server'],
    ['Neighbor resolved', 'Hop Limit 64 → 63', 'Return route selected', 'Hop Limit 64 → 63'],
    'fiber',
  ),
  icmp: profile(
    'An engineer tests reachability using an echo exchange.',
    'Match the identifier, sequence and returned payload; a timeout is ambiguous.',
    'Echo correlation',
    ['Type', 'Identifier', 'Sequence'],
    ['laptop', 'server'],
    ['Echo outstanding: 42 / 1', 'Matching echo received'],
  ),
  icmpv6: profile(
    'An engineer checks reachability over IPv6.',
    'ICMPv6 runs directly over IPv6 and is essential to IPv6 operation.',
    'IPv6 echo correlation',
    ['Type', 'Identifier', 'Sequence'],
    ['laptop', 'server'],
    ['ICMPv6 type 128 sent', 'ICMPv6 type 129 received'],
  ),
  tcp: profile(
    'A browser opens a reliable byte stream to a web service.',
    'SYN consumes one sequence number in each independent sequence space.',
    'TCP connection state',
    ['Flags', 'Sequence', 'Acknowledgment'],
    ['laptop', 'server'],
    [
      'Client: SYN-SENT · server: LISTEN',
      'Client: SYN-SENT · server: SYN-RECEIVED',
      'Both peers: ESTABLISHED',
    ],
  ),
  udp: profile(
    'A sensor sends two samples to a collector.',
    'Datagrams retain message boundaries; UDP supplies no retry or ordering guarantee.',
    'Datagram delivery',
    ['Source port', 'Destination port', 'Payload'],
    ['mobile', 'server'],
    ['Sample 0001 sent', 'Sample 0002 sent', 'Application sends its own reply'],
  ),
  stp: profile(
    'Three bridges exchange root information.',
    'The lowest bridge identifier wins; these BPDUs do not demonstrate all port elections.',
    'Root election',
    ['Root ID', 'Bridge ID', 'Root path cost'],
    ['switch', 'switch', 'switch'],
    ['A proposes priority 32768', 'B advertises priority 24576', 'C learns the better root B'],
  ),
  ospf: profile(
    'Two routers synchronize selected link-state information.',
    'Neighbor discovery precedes database synchronization; full SPF is outside this trace.',
    'Adjacency and database',
    ['Packet type', 'Area', 'Router ID', 'LSA'],
    ['router', 'router'],
    [
      'Hello received',
      'Bidirectional neighbor seen',
      'Database summary exchanged',
      'Missing LSA requested',
      'LSA installed',
      'Receipt acknowledged',
    ],
  ),
  bgp: profile(
    'Two private autonomous systems exchange a route.',
    'BGP advertises reachability and policy attributes over an established TCP session.',
    'BGP control plane',
    ['My AS', 'Hold time', 'AS_PATH', 'NLRI'],
    ['router', 'router'],
    [
      'A sends OPEN',
      'B sends OPEN',
      'A confirms parameters',
      'Session established',
      '203.0.113.0/24 learned via AS 64512',
    ],
    'fiber',
  ),
  http: profile(
    'A browser resolves a name, opens TCP and fetches a small document.',
    'DNS resolution, stream setup and the HTTP exchange are distinct dependencies.',
    'Web request dependencies',
    ['Name', 'Address', 'Flags', 'Method', 'Status'],
    ['laptop', 'dns', 'server'],
    [
      'DNS query outstanding',
      'Address cached',
      'TCP SYN-SENT',
      'TCP SYN-RECEIVED',
      'TCP established',
      'Request sent',
      'Response body: Hello',
    ],
  ),
  https: profile(
    'A browser authenticates a service before exchanging protected HTTP.',
    'A protected record does not expose the application plaintext on the network.',
    'Trust and confidentiality',
    ['TLS version', 'Cipher suite', 'Messages', 'Inner content'],
    ['laptop', 'server'],
    [
      'Offer TLS parameters',
      'Select shared parameters',
      'Validate server identity',
      'Finish transcript checks',
      'Protected request',
      'Protected response',
    ],
    'tunnel',
  ),
  websocket: profile(
    'A browser upgrades an HTTP connection for duplex messaging.',
    'Client masking is required framing, not encryption.',
    'Upgrade and frame state',
    ['Status', 'Opcode', 'MASK', 'Decoded payload', 'Payload'],
    ['laptop', 'server'],
    [
      'Upgrade requested',
      'Connection upgraded',
      'Masked client frame',
      'Unmasked server frame',
      'Close sent',
      'Close acknowledged',
    ],
  ),
  webrtc: profile(
    'Two browsers negotiate audio through a signaling service.',
    'Signaling, ICE connectivity and protected media are separate operations.',
    'Signaling versus media',
    ['Description', 'Protocol', 'Message', 'Media'],
    ['laptop', 'cloud', 'mobile'],
    [
      'Offer to signaling service',
      'Offer reaches peer',
      'Answer to signaling service',
      'Answer reaches initiator',
      'ICE pair check',
      'Pair validated',
      'SRTP media after omitted DTLS setup',
    ],
    'wireless',
  ),
  sip: profile(
    'Two lab desk phones establish and end a call.',
    'SIP sets up the session; the voice media takes its own negotiated path.',
    'Call dialog',
    ['Method', 'Status', 'CSeq', 'Body'],
    ['phone', 'phone'],
    [
      'Calling',
      'Remote phone ringing',
      'Call accepted',
      'Dialog confirmed',
      'Termination requested',
      'Dialog closed',
    ],
  ),
  rtsp: profile(
    'A viewer negotiates playback from a camera server.',
    'RTSP controls the session; RTP carries media separately.',
    'Media control session',
    ['Method', 'CSeq', 'Session', 'Transport'],
    ['laptop', 'server'],
    [
      'Describe media',
      'SDP received',
      'Allocate transport',
      'Session created',
      'Start playback',
      'Playback accepted',
    ],
  ),
  dns: profile(
    'A client asks a caching resolver for a known web address.',
    'The response matches the transaction ID; hierarchy queries are outside this cached example.',
    'Resolver answer',
    ['Transaction ID', 'QNAME', 'RDATA', 'TTL'],
    ['laptop', 'dns'],
    ['www.example.com → pending', 'www.example.com → 192.0.2.30'],
  ),
  dhcp: profile(
    'A new client acquires a lease from a local DHCP server.',
    'DORA correlates messages by xid; an offer alone is not an active lease.',
    'Lease acquisition',
    ['Message type', 'xid', 'yiaddr', 'Lease seconds'],
    ['laptop', 'dhcp', 'desktop'],
    ['SELECTING', 'Offer received', 'REQUESTING', 'BOUND: 192.0.2.100 for 3600 s'],
  ),
  ftp: profile(
    'An authenticated client downloads a file in passive mode.',
    'Control commands and file bytes use different TCP connections.',
    'Control versus data',
    ['Channel', 'Command', 'Reply', 'Address tuple'],
    ['laptop', 'server'],
    [
      'Service ready',
      'Passive mode requested',
      'Server data port 50000',
      'File requested',
      'Transfer starting',
      'Hello on data connection',
      'Transfer complete',
    ],
  ),
  tftp: profile(
    'A lab client downloads a five-byte file.',
    'The server selects a transfer port; a short DATA block signals the final block.',
    'Stop-and-wait transfer',
    ['Opcode', 'Block', 'UDP', 'Payload bytes'],
    ['laptop', 'server'],
    ['Read requested on port 69', 'Block 1 received: 5 bytes', 'Block 1 acknowledged'],
  ),
  smtp: profile(
    'A mail sender submits one message to a mail server.',
    'Envelope recipients and message headers serve different purposes.',
    'Mail transaction',
    ['Command', 'Reply', 'Body'],
    ['laptop', 'server'],
    [
      'Sender proposed',
      'Sender accepted',
      'Recipient proposed',
      'Recipient accepted',
      'Data requested',
      'Ready for data',
      'Message terminated',
      'Server accepts responsibility',
    ],
  ),
  pop3: profile(
    'An authenticated mail client retrieves and deletes one message.',
    'DELE marks a message; successful QUIT commits deletion.',
    'Mailbox transaction',
    ['Command', 'Response', 'Message'],
    ['laptop', 'server'],
    [
      'Request mailbox totals',
      'One message reported',
      'Retrieve message 1',
      'Message delivered',
      'Mark for deletion',
      'Deletion marked',
      'Enter update state',
      'Deletion committed',
    ],
  ),
  imap: profile(
    'An authenticated client reads a message without setting Seen.',
    'Tagged responses correlate commands; untagged responses carry mailbox data.',
    'Mailbox selection',
    ['Command', 'Untagged', 'Tagged', 'Body'],
    ['laptop', 'server'],
    [
      'Select INBOX',
      'Mailbox selected',
      'Fetch with BODY.PEEK[]',
      'Body delivered without setting Seen',
    ],
  ),
  ntp: profile(
    'A client estimates clock offset from four timestamps.',
    'Offset = ((T2 − T1) + (T3 − T4)) / 2; delay = (T4 − T1) − (T3 − T2).',
    'Clock estimate (milliseconds)',
    ['T1', 'T2', 'T3', 'T4'],
    ['laptop', 'server'],
    ['T1 = 1000 ms', 'Offset +3 ms · round-trip delay 18 ms'],
  ),
  snmp: profile(
    'A manager polls a device uptime counter.',
    'The request ID correlates the response; the OID identifies a managed object.',
    'Management polling',
    ['Request ID', 'OID', 'TimeTicks'],
    ['laptop', 'router'],
    ['sysUpTime requested', '12345 hundredths of a second'],
  ),
  syslog: profile(
    'A router reports a link failure and recovery.',
    'Priority combines facility and severity; logging is not proof of delivery.',
    'Event severity',
    ['PRI', 'APP-NAME', 'MSG'],
    ['router', 'server'],
    ['Facility 16 · warning (4)', 'Facility 16 · notice (5)'],
  ),
  mqtt: profile(
    'A broker forwards a QoS 1 publication to a subscriber.',
    'Packet identifiers and acknowledgments are scoped to each connection.',
    'Publish / subscribe',
    ['Packet', 'Packet identifier', 'Topic', 'QoS'],
    ['laptop', 'server', 'mobile'],
    [
      'Subscription requested',
      'QoS 1 granted',
      'Publisher message 7',
      'Publisher acknowledged',
      'Subscriber message 9',
      'Subscriber acknowledged',
    ],
  ),
  smb: profile(
    'A client negotiates SMB and opens a file on a share.',
    'Session, tree and file identifiers refer to different resources.',
    'File access scope',
    ['Command', 'Dialect', 'Tree ID', 'File ID'],
    ['desktop', 'server'],
    [
      'Negotiate dialect',
      'SMB 3.1.1 selected',
      'Request share access',
      'Tree ID 1 assigned',
      'Open readme.txt',
      'File handle returned',
    ],
  ),
  rtp: profile(
    'A phone sends 20 ms packets of 8 kHz audio.',
    'Sequence counts packets; timestamp counts sampling ticks. Neither guarantees delivery.',
    'Media playout',
    ['Sequence', 'Timestamp', 'SSRC', 'Payload type'],
    ['phone', 'phone'],
    ['Sequence 100 · sample 8000', 'Sequence 101 · sample 8160', 'Sequence 102 · sample 8320'],
  ),
  tls: profile(
    'A client authenticates a TLS 1.3 server.',
    'Encryption begins before the certificate flight; identity still needs validation.',
    'Handshake trust',
    ['supported_versions', 'selected_version', 'Messages', 'Inner content'],
    ['laptop', 'server'],
    [
      'Client parameters offered',
      'Handshake keys derived',
      'Verify certificate and transcript',
      'Client Finished',
      'Application keys in use',
    ],
    'tunnel',
  ),
  ssh: profile(
    'An administrator opens a secure terminal session.',
    'Host authentication and user authentication are separate checks.',
    'Secure session',
    ['Message', 'Algorithm', 'Service', 'Channel type'],
    ['laptop', 'server'],
    [
      'Client version sent',
      'Server version received',
      'Client algorithm proposal',
      'Shared algorithms chosen',
      'Client switches to new keys',
      'Server switches to new keys',
    ],
    'tunnel',
  ),
  ipsec: profile(
    'Two gateways protect an inner IP packet using ESP tunnel mode.',
    'Outer addresses route the tunnel; the protected inner packet is separate.',
    'Tunnel envelope',
    ['Outer source', 'Outer destination', 'SPI', 'Sequence'],
    ['firewall', 'firewall'],
    [
      'Encapsulate and protect',
      'Reverse direction uses another SA',
      'Advance outbound anti-replay sequence',
    ],
    'tunnel',
  ),
  ikev2: profile(
    'Two gateways negotiate keys and authenticate a VPN.',
    'IKE SA protects control traffic; Child SA protects the tunneled traffic.',
    'Security associations',
    ['Exchange', 'Message ID', 'Protection', 'Result'],
    ['firewall', 'firewall'],
    [
      'Initiator proposals and DH',
      'Responder selects suite',
      'Authenticate initiator',
      'Initial Child SA established',
    ],
    'tunnel',
  ),
  radius: profile(
    'A network access server asks an AAA server to authenticate a user.',
    'A challenge carries state into a new request; accept is an authorization outcome.',
    'Access decision',
    ['Code', 'Identifier', 'State'],
    ['wireless', 'server'],
    ['Access-Request 42', 'Challenge 42', 'Access-Request 43', 'Access-Accept 43'],
  ),
  tacacs: profile(
    'A router separates administrative login from command authorization.',
    'Authentication and authorization use distinct TACACS+ sessions.',
    'Administrative AAA',
    ['Type', 'Sequence', 'Session ID', 'Status'],
    ['router', 'server'],
    [
      'Start session 42',
      'Request username',
      'Continue authentication',
      'Login accepted',
      'Authorize show version: session 43',
      'Command authorized',
    ],
  ),
  kerberos: profile(
    'A client obtains tickets before contacting a service.',
    'A TGT and a service ticket have different recipients; secret material is conceptual.',
    'Ticket journey',
    ['Message', 'Ticket', 'Service'],
    ['laptop', 'server', 'server'],
    [
      'Ask KDC for TGT',
      'TGT returned',
      'Request service ticket',
      'Service ticket returned',
      'Present service ticket',
      'Service authenticates itself',
    ],
    'tunnel',
  ),
  '802-1x': profile(
    'A wireless supplicant authenticates before gaining network access.',
    'EAPOL stays on the access link; the authenticator relays to backend AAA.',
    'Controlled port',
    ['EAP code', 'EAP type', 'Backend', 'Port state'],
    ['mobile', 'wireless', 'server'],
    [
      'Port unauthorized',
      'Identity requested',
      'Identity supplied',
      'RADIUS request',
      'Backend acceptance',
      'Port authorized',
    ],
    'wireless',
  ),
  wireguard: profile(
    'Two peers establish an encrypted routed tunnel.',
    'Each direction has a receiver index and independent replay counter.',
    'Peer tunnel state',
    ['Message type', 'Sender index', 'Receiver index', 'Counter'],
    ['router', 'router'],
    [
      'Initiation sent',
      'Responder establishes keys',
      'Send to receiver 77, counter 0',
      'Send to receiver 42, counter 0',
    ],
    'tunnel',
  ),
};

export function visualState(lesson: Lesson, packet?: Packet) {
  const profile = visuals[lesson.id];
  const at = packet ? lesson.packets.indexOf(packet) : -1;
  const state =
    packet?.visual?.state ?? (profile?.states[at] || packet?.info || 'Local preparation');
  const delivery =
    packet?.visual?.delivery ??
    (packet?.fields.Destination === '255.255.255.255' ||
    packet?.fields['Ethernet destination'] === 'ff:ff:ff:ff:ff:ff'
      ? 'broadcast'
      : 'unicast');
  return { profile, state, delivery, outcome: packet?.visual?.outcome ?? 'delivered' };
}

export function packetTargets(lesson: Lesson, packet: Packet) {
  return visualState(lesson, packet).delivery === 'broadcast'
    ? lesson.endpoints.filter((e) => e.id !== packet.from).map((e) => e.id)
    : [packet.to];
}

export function timeline(lesson: Lesson) {
  return lesson.stages.flatMap((_, stage) => {
    const packets = lesson.packets
      .map((p, index) => ({ stage: p.stage, index }))
      .filter((p) => p.stage === stage);
    return packets.length ? packets : [{ stage, index: -1 }];
  });
}

/** A deterministic normalized clock. Rendering and animation never advance protocol state themselves. */
export class PlaybackClock {
  fraction = 0;
  duration = 800;
  running = false;
  advance(milliseconds: number) {
    if (!this.running) return false;
    this.fraction = Math.min(1, this.fraction + Math.max(0, milliseconds) / this.duration);
    return this.fraction === 1;
  }
  reset() {
    this.fraction = 0;
  }
}
