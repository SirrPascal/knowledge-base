import { expansion } from './expansion';
import { udp } from './serialization';
import { lesson, type Lesson, type Packet } from './model';
import { visuals } from './visuals';
export type Scenario = {
  id: string;
  lessons: string[];
  title: string;
  symptom: string;
  diagnostic: string;
  correction: string;
  wrong: string;
  reference: string;
  interruption?: (typeof expansion)[number]['failure']['interruption'];
};
export const scenarios: Scenario[] = [
  {
    id: 'no-route',
    lessons: ['ipv4'],
    title: 'Missing destination route',
    symptom: 'The datagram reaches the gateway and stops.',
    diagnostic:
      'The router has neither a matching destination prefix nor a default route. Inspect the destination and the ingress observation.',
    correction: 'Restore the destination route',
    wrong: 'Change the DNS cache lifetime',
    reference: 'https://www.rfc-editor.org/rfc/rfc1812.html',
  },
  {
    id: 'mtu-df',
    lessons: ['ipv4'],
    title: 'Datagram exceeds egress MTU',
    symptom: 'A 1428-byte IPv4 datagram reaches an egress interface with MTU 1280.',
    diagnostic:
      'The DF flag prohibits router fragmentation. An ICMP fragmentation-needed reply is outside this bounded ingress trace.',
    correction: 'Reduce the sender datagram size to fit the path MTU',
    wrong: 'Increase the IPv4 TTL',
    reference: 'https://www.rfc-editor.org/rfc/rfc1191.html',
  },
  {
    id: 'wrong-neighbor',
    lessons: ['arp'],
    title: 'Wrong next-hop address',
    symptom: 'No LAN host owns the configured gateway address.',
    diagnostic:
      'The ARP request targets 192.0.2.99. Compare that target with the two LAN hosts and the intended next hop.',
    correction: 'Correct the configured next-hop address',
    wrong: 'Increase the TCP receive window',
    reference: 'https://www.rfc-editor.org/rfc/rfc826.html',
  },
  {
    id: 'syn-loss',
    lessons: ['tcp'],
    title: 'First SYN lost',
    symptom: 'The connection waits for a retransmission.',
    diagnostic:
      'Compare the two SYN sequence numbers. A lost SYN has not consumed additional sequence space.',
    correction: 'Restore delivery and retry the connection',
    wrong: 'Increment the initial sequence number for the retry',
    reference: 'https://www.rfc-editor.org/rfc/rfc6298.html',
  },
  {
    id: 'udp-loss',
    lessons: ['udp'],
    title: 'Second datagram lost',
    symptom: 'The collector receives sample 0001 but misses sample 0002.',
    diagnostic:
      'UDP has no transport retry. A later application reply is not proof that both samples arrived.',
    correction: 'Restore the path and add application loss handling',
    wrong: 'Wait for UDP to retransmit automatically',
    reference: 'https://www.rfc-editor.org/rfc/rfc768.html',
  },
  {
    id: 'dns-unreachable',
    lessons: ['dns'],
    title: 'Resolver unreachable',
    symptom: 'The DNS query receives no answer.',
    diagnostic:
      'The trace shows a query followed by a local timeout, not an NXDOMAIN response. Check reachability to the configured resolver.',
    correction: 'Restore the configured resolver path',
    wrong: 'Disable certificate validation',
    reference: 'https://www.rfc-editor.org/rfc/rfc1035.html',
  },
  {
    id: 'dhcp-silent',
    lessons: ['dhcp'],
    title: 'No DHCP offer',
    symptom: 'The client remains in SELECTING without a lease.',
    diagnostic:
      'DISCOVER is a broadcast. This model drops it at the local link; verify the VLAN or relay path before changing the client address.',
    correction: 'Restore the DHCP broadcast or relay path',
    wrong: 'Treat a previous offer as a confirmed lease',
    reference: 'https://www.rfc-editor.org/rfc/rfc2131.html',
  },
  {
    id: 'tls-name',
    lessons: ['tls', 'https'],
    title: 'Certificate name mismatch',
    symptom: 'The client rejects the server identity and sends no application request.',
    diagnostic:
      'Encryption alone does not prove that the certificate identifies the requested hostname. The grouped certificate event is conceptual, not ciphertext.',
    correction: 'Install a valid certificate for the requested name',
    wrong: 'Disable server identity verification',
    reference: 'https://www.rfc-editor.org/rfc/rfc9525.html',
  },
  {
    id: 'rtp-loss',
    lessons: ['rtp'],
    title: 'Audio packet loss',
    symptom: 'The receiver is missing sequence 101.',
    diagnostic:
      'The sender emitted 100, 101 and 102; the middle packet was lost. Timestamp spacing still represents the sampling clock.',
    correction: 'Restore the media path and monitor receiver loss',
    wrong: 'Change the sampling clock to hide the missing packet',
    reference: 'https://www.rfc-editor.org/rfc/rfc3550.html',
  },
  {
    id: 'rtp-jitter',
    lessons: ['rtp'],
    title: 'Variable arrival delay',
    symptom: 'Sequence 101 arrives after sequence 102.',
    diagnostic:
      'Sender packetization stays at 20 ms. The receiver sees arrival order 100, 102, 101; playout buffering must tolerate delay variation.',
    correction: 'Reduce delay variation and size the playout buffer',
    wrong: 'Assume sequence numbers always match arrival order',
    reference: 'https://www.rfc-editor.org/rfc/rfc3550.html',
  },
  {
    id: 'sip-rejected',
    lessons: ['sip'],
    title: 'Call rejected by policy',
    symptom: 'INVITE receives 403 Forbidden; the call never reaches ringing.',
    diagnostic:
      'This is a final SIP error response, followed by ACK. It is not a packet timeout or a media-path failure.',
    correction: 'Correct the simulated caller authorization policy',
    wrong: 'Open unrelated RTP ports to bypass SIP policy',
    reference: 'https://www.rfc-editor.org/rfc/rfc3261.html',
  },
  {
    id: 'voip-one-way',
    lessons: ['voip-lab'],
    title: 'One-way audio at the firewall',
    symptom: 'Signaling succeeds, but inbound media to the desk phone is dropped.',
    diagnostic:
      'SIP/TLS and media have separate paths. The outbound media observation includes the NAT mapping; the reverse direction hits the simulated media policy.',
    correction: 'Permit the negotiated return media flow',
    wrong: 'Disable TLS on the SIP signaling connection',
    reference: 'https://www.rfc-editor.org/rfc/rfc8445.html',
  },
  {
    id: 'voip-register',
    lessons: ['voip-lab'],
    title: 'Desk phone registration rejected',
    symptom: 'The cloud PBX returns 403 to REGISTER.',
    diagnostic:
      'The TLS path is usable, but this synthetic account is not authorized by the PBX. Registration and media connectivity are independent.',
    correction: 'Correct the simulated PBX registration policy',
    wrong: 'Change the audio codec to repair registration',
    reference: 'https://www.rfc-editor.org/rfc/rfc3261.html',
  },
  {
    id: 'voip-turn',
    lessons: ['voip-lab'],
    title: 'Relay allocation unavailable',
    symptom: 'The mobile client has no usable relay candidate.',
    diagnostic:
      'In this bounded scenario the direct ICE path is unavailable, so a successful TURN allocation is required for the mobile media leg.',
    correction: 'Restore access to the configured TURN relay',
    wrong: 'Assume SIP registration creates a TURN allocation',
    reference: 'https://www.rfc-editor.org/rfc/rfc8656.html',
  },
  ...expansion.map(({ failure }) => failure),
];
function localEnding(l: Lesson, title: string, description: string) {
  l.stages.push({ title, description });
}
function finalize(l: Lesson) {
  l.packets.forEach((p, i) => {
    p.id = i + 1;
  });
  return l;
}
export function scenarioLesson(base: Lesson, id: string): Lesson {
  const scenario = scenarios.find((s) => s.id === id && s.lessons.includes(base.id));
  if (!scenario) return base;
  const l = structuredClone(base);
  l.omissions +=
    ' Failure scenarios are deterministic teaching branches. Drop markers are local observations, not bytes carried on the wire.';
  if (scenario.interruption) {
    const { packet, changes, outcome } = scenario.interruption;
    const p = l.packets[packet - 1]!;
    l.packets.length = packet;
    l.stages.length = p.stage + 1;
    if (changes) {
      Object.assign(p.fields, changes);
      // A changed semantic record must never retain unrelated base bytes.
      if (p.bytes)
        l.omissions +=
          ' The modified event is shown as fields only. Its original frame is omitted.';
      delete p.bytes;
      delete p.wireLayers;
      p.size = null;
    }
    p.visual = {
      ...p.visual,
      outcome,
      stopAt: outcome === 'dropped' ? 0.56 : 1,
      state: scenario.title,
    };
    p.info = scenario.title;
    p.explanation = scenario.diagnostic;
    l.stages[p.stage] = { title: p.info, description: p.explanation };
    localEnding(l, scenario.symptom, scenario.diagnostic);
  } else if (['no-route', 'mtu-df', 'wrong-neighbor'].includes(id)) {
    const p = l.packets[0]!;
    l.packets = [p];
    l.stages = l.stages.slice(0, 1);
    if (id === 'mtu-df') {
      const ethernet = p.bytes!.slice(0, 14),
        link = p.wireLayers![0]!;
      udp(p, Array(1400).fill(0), p.fields.Source!, p.fields.Destination!);
      p.bytes!.splice(0, 14, ...ethernet);
      p.wireLayers![0] = link;
      Object.assign(p.fields, { 'IP total length': '1428', DF: '1', 'Egress MTU (local)': '1280' });
    }
    if (id === 'wrong-neighbor') {
      p.fields['Target IPv4'] = '192.0.2.99';
      p.bytes![41] = 99;
      p.explanation =
        'Every LAN host sees the request for 192.0.2.99. No host matches the address.';
      p.visual = { state: 'Resolution pending' };
    } else {
      p.visual = { outcome: 'blocked', state: scenario.title, stopAt: 1 };
      p.explanation = scenario.diagnostic;
    }
    l.stages[0]!.description = p.explanation;
    localEnding(l, 'Local forwarding result', scenario.symptom);
  } else if (id === 'syn-loss') {
    const first = l.packets[0]!,
      retry = structuredClone(first);
    first.visual = { outcome: 'dropped', state: 'Client: SYN-SENT · first SYN lost' };
    retry.info = 'Retransmitted SYN';
    retry.explanation =
      'The initial 1-second teaching RTO expires. Retransmit SYN with the same sequence number; no connection is established yet.';
    retry.visual = { state: 'Client: SYN-SENT · retry sequence 1000' };
    retry.time = 1;
    l.packets = [first, retry, ...l.packets.slice(1)];
    l.packets.forEach((p, i) => {
      p.stage = i;
      if (i > 1) p.time = 1 + (i - 1) * 0.012;
    });
    l.stages = l.packets.map((p) => ({ title: p.info, description: p.explanation }));
    l.packets[2]!.visual = { state: 'Server: SYN-RECEIVED · ACK 1001' };
    l.packets[3]!.visual = { state: 'Both peers: ESTABLISHED after retry' };
  } else if (id === 'udp-loss' || id === 'rtp-loss') {
    l.packets[1]!.visual = { outcome: 'dropped', state: 'Lost on path · receiver gets no copy' };
    l.packets[1]!.explanation +=
      ' This transmission is dropped in the selected scenario; its bytes describe the sender-side observation only.';
  } else if (id === 'dns-unreachable' || id === 'dhcp-silent') {
    l.packets = l.packets.slice(0, 1);
    l.stages = l.stages.slice(0, 1);
    l.packets[0]!.visual = { outcome: 'dropped', state: 'No response reaches the client' };
    localEnding(l, 'Local timeout', scenario.diagnostic);
  } else if (id === 'tls-name') {
    l.packets = l.packets.slice(0, 3);
    l.stages = l.stages.slice(0, 3);
    l.packets[2]!.visual = {
      outcome: 'blocked',
      state: 'Identity validation failed · connection aborted',
      stopAt: 1,
    };
    l.packets[2]!.explanation =
      'The client receives the authentication flight but rejects the certificate name. The red stop marks local validation, not a middlebox drop.';
    localEnding(l, 'Abort before application data', scenario.diagnostic);
  } else if (id === 'rtp-jitter') {
    l.packets = [l.packets[0]!, l.packets[2]!, l.packets[1]!];
    l.packets.forEach((p, i) => {
      p.time = [0.01, 0.05, 0.08][i]!;
      p.stage = i;
      p.visual = { state: `Receiver arrival ${i + 1} · sequence ${p.fields.Sequence}` };
      p.explanation += ` Receiver capture time: ${p.time.toFixed(3)} s; sender sampling time is unchanged.`;
    });
    l.stages = l.packets.map((p) => ({
      title: `Arrival: sequence ${p.fields.Sequence}`,
      description: p.explanation,
    }));
  } else if (id === 'sip-rejected') {
    const invite = l.packets[0]!;
    const response: Packet = {
      ...structuredClone(invite),
      from: '1',
      to: '0',
      time: 0.012,
      stage: 1,
      info: '403 Forbidden',
      fields: { Status: '403', CSeq: '1 INVITE' },
      explanation: 'The SIP peer refuses this call under the simulated policy.',
      visual: { state: 'Final failure: 403 Forbidden' },
    };
    const ack: Packet = {
      ...structuredClone(invite),
      time: 0.024,
      stage: 2,
      info: 'ACK for failed INVITE',
      fields: { Method: 'ACK', CSeq: '1 ACK' },
      explanation:
        'ACK completes the non-2xx INVITE transaction; no dialog or media session was established.',
      visual: { state: 'Failed transaction acknowledged' },
    };
    l.packets = [invite, response, ack];
    l.stages = l.packets.map((p) => ({ title: p.info, description: p.explanation }));
  } else if (id === 'voip-one-way') {
    const p = l.packets.find((p) => p.info === 'Return media to desk phone')!;
    p.visual = {
      ...p.visual,
      outcome: 'blocked',
      state: 'Firewall drops negotiated return media',
      stopAt: 1 / 3,
    };
    p.explanation =
      'The sender emits media, but the simulated firewall rule drops it on the return path. The desk phone receives no audio.';
  } else if (id === 'voip-register' || id === 'voip-turn') {
    const at = l.packets.findIndex(
      (p) => p.info === (id === 'voip-register' ? 'Desk phone registered' : 'TURN allocation'),
    );
    l.packets = l.packets.slice(0, at + 1);
    l.stages = l.stages.slice(0, at + 1);
    const p = l.packets[at]!;
    p.info = id === 'voip-register' ? 'REGISTER rejected: 403' : 'TURN allocation fails';
    p.fields =
      id === 'voip-register'
        ? { Status: '403', CSeq: '1 REGISTER' }
        : { Result: 'No relay allocation' };
    p.visual = { outcome: 'blocked', state: p.info };
    p.explanation = scenario.diagnostic;
    l.stages[at] = { title: p.info, description: p.explanation };
    localEnding(l, 'Stop before call setup', scenario.symptom);
  }
  // Keep stage explanations synchronized with any changed packet outcome.
  for (const stage of l.stages) {
    const packet = l.packets.find((p) => p.info === stage.title);
    if (packet) stage.description = packet.explanation;
  }
  return finalize(l);
}

export const voipLab = lesson(
  'voip-lab',
  'VoIP lab',
  'Office to cloud voice connectivity',
  'Application',
  'Composite educational workflow',
  'DHCP, DNS, SIP over TLS, ICE / TURN and RTP / SRTP',
  'Follow a desk phone, desktop client and mobile client through service discovery, registration and a conference media path.',
  'Synthetic vendor-neutral example. No employer configuration, account data, real certificates or live calls. Production port policies depend on the actual provider.',
  'https://www.rfc-editor.org/rfc/rfc3261.html',
  [
    'Desk phone',
    'LAN services',
    'Firewall / NAT',
    'Cloud PBX',
    'TURN relay',
    'Mobile client',
    'Desktop client',
  ],
  [
    [
      'DHCP lease',
      1,
      0,
      'Protocol=DHCP|yiaddr=192.0.2.10|Router=192.0.2.1|DNS=192.0.2.20',
      'The final DHCP ACK provides the desk phone address and service options. Earlier DORA messages are covered in the DHCP lesson.',
    ],
    [
      'PBX name resolved',
      1,
      0,
      'Protocol=DNS|Name=pbx.example.com|Address=203.0.113.30',
      'The phone receives a synthetic DNS answer for the PBX. Query and any service-discovery lookups are abbreviated.',
    ],
    [
      'Desk phone secure signaling',
      0,
      3,
      'Protocol=TLS|Transport=TCP 5061|Server name=pbx.example.com',
      'A grouped TLS handshake authenticates the PBX. It crosses the NAT gateway; cryptographic records are conceptual.',
    ],
    [
      'REGISTER',
      0,
      3,
      'Protocol=SIP/TLS|Method=REGISTER|CSeq=1 REGISTER',
      'The phone sends an authenticated registration over TLS; an earlier authentication challenge is assumed complete.',
    ],
    [
      'Desk phone registered',
      3,
      0,
      'Protocol=SIP/TLS|Status=200|CSeq=1 REGISTER',
      'The registrar accepts the phone contact binding. This does not test the media path.',
    ],
    [
      'Desktop registration',
      6,
      3,
      'Protocol=SIP/TLS|Method=REGISTER|Result=200 OK (grouped exchange)',
      'The desktop client also registers over a protected signaling session. The request and response are grouped here.',
    ],
    [
      'Mobile signaling',
      5,
      3,
      'Protocol=HTTPS|Result=Authenticated session',
      'A mobile application uses an authenticated cloud signaling API. The application API is illustrative, not a vendor specification.',
    ],
    [
      'TURN allocation',
      5,
      4,
      'Protocol=TURN|Transport=UDP|Relayed address=203.0.113.40:50000',
      'An authenticated allocation succeeds. Direct mobile connectivity is unavailable in this scenario, so a relay candidate is needed. Permissions and channel binding are abbreviated.',
    ],
    [
      'Call invitation',
      0,
      3,
      'Protocol=SIP/TLS|Method=INVITE|Body=SDP offer',
      'The phone invites a cloud conference. SDP describes media parameters; media does not travel inside SIP messages.',
    ],
    [
      'Media negotiated',
      3,
      0,
      'Protocol=SIP/TLS|Status=200|Body=SDP answer',
      'The PBX accepts with negotiated media details. The final ACK is abbreviated. This model anchors media in the cloud.',
    ],
    [
      'ICE relay path checked',
      5,
      4,
      'Protocol=STUN|Result=Candidate pair nominated',
      'Connectivity checks validate the mobile relay path. TURN allocation alone does not prove that media will flow.',
    ],
    [
      'Desk phone outbound media',
      0,
      3,
      'Protocol=RTP|Source before NAT=192.0.2.10:5004|Source after NAT=198.51.100.1:62000',
      'Illustrative NAT translates the outbound UDP source. This leg uses RTP for inspectability; a secure deployment should negotiate SRTP.',
    ],
    [
      'Return media to desk phone',
      3,
      0,
      'Protocol=RTP|Public destination=198.51.100.1:62000|Translated destination=192.0.2.10:5004',
      'The return flow matches the NAT mapping and simulated media policy. Signaling success alone cannot guarantee this step.',
    ],
    [
      'Desktop protected audio',
      6,
      3,
      'Protocol=SRTP|Media=audio',
      'The desktop client exchanges protected audio with the conference service. Keys and ciphertext are not synthesized.',
    ],
    [
      'Mobile audio to relay',
      5,
      4,
      'Protocol=SRTP via TURN|Media=audio',
      'TURN relays the mobile media; SRTP protection belongs to the media endpoints.',
    ],
    [
      'Relay forwards media',
      4,
      3,
      'Protocol=SRTP|Media=audio',
      'The relay forwards the protected media to the negotiated cloud peer. No actual media or network traffic is generated.',
    ],
  ],
);
voipLab.endpoints.forEach((e, i) => {
  e.address = [
    '192.0.2.10',
    '192.0.2.20',
    '198.51.100.1',
    '203.0.113.30',
    '203.0.113.40',
    'Mobile network',
    '192.0.2.60',
  ][i]!;
});
voipLab.packets.forEach((p) => {
  p.protocol = p.fields.Protocol!;
  if (
    (['0', '6'].includes(p.from) && p.to === '3') ||
    (p.from === '3' && ['0', '6'].includes(p.to))
  ) {
    p.visual = { path: [p.from, '2', p.to] };
  }
});
voipLab.omissions =
  'Composite conceptual workflow, not a serialized capture or vendor configuration. Some events group requests and responses. DHCP discovery, DNS requests, TLS records, SIP authentication, ACK, TURN permissions and DTLS-SRTP negotiation are abbreviated. No real encryption, media or traffic is generated. The cloud service anchors this example conference; actual provider topologies vary.';
visuals[voipLab.id] = {
  scenario: voipLab.purpose,
  principle: 'Registration, NAT traversal and bidirectional media must each succeed.',
  lens: 'Voice service dependencies',
  fields: ['Protocol', 'Result', 'Source before NAT', 'Source after NAT', 'Translated destination'],
  devices: ['phone', 'dhcp', 'firewall', 'cloud', 'server', 'mobile', 'laptop'],
  medium: 'tunnel',
  states: voipLab.packets.map((p) => p.info),
};
