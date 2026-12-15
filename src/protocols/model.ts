export type ProtocolId = 'tcp' | 'arp';
export type Field = { name: string; value: string; explanation: string };
export type Event = {
  from: string;
  to: string;
  message: string;
  state: string;
  explanation: string;
  fields: Field[];
  time: number;
};
export type Protocol = {
  id: ProtocolId;
  name: string;
  layer: string;
  purpose: string;
  architecture: string;
  security: string;
  lab: string;
  question: string;
  answer: string;
  reference: string;
};
export const protocols: Protocol[] = [
  {
    id: 'tcp',
    name: 'Transmission Control Protocol',
    layer: 'Transport · OSI 4',
    purpose:
      'TCP provides an ordered byte stream with reliability and flow control between applications.',
    architecture:
      'This lesson models an active opener and a listening server. TCP runs over IP. The three-way handshake synchronizes sequence numbers before data transfer. RFC 9293 consolidates the specification originally published in RFC 793.',
    security:
      'TCP does not encrypt or authenticate application data. Applications need additional protection such as TLS. A timeout alone cannot identify a firewall as the cause.',
    lab: 'Run the successful handshake, then drop the first SYN. Compare the sequence number of the original and retried SYN. Restore normal delivery and replay.',
    question: 'Why does the SYN acknowledgment advance by one?',
    answer: 'SYN consumes one sequence number even though it carries no application data.',
    reference: 'https://www.rfc-editor.org/rfc/rfc9293.html',
  },
  {
    id: 'arp',
    name: 'Address Resolution Protocol',
    layer: 'Link · OSI 2 boundary',
    purpose:
      'ARP resolves an IPv4 next-hop address to an Ethernet hardware address on a local link.',
    architecture:
      'Published in RFC 826 in 1982, ARP uses Ethernet directly, not IP or transport ports. A request is broadcast; this lesson models a unicast reply. For a remote destination, resolve the gateway, not the remote host. IPv6 uses Neighbor Discovery instead.',
    security:
      'ARP has no built-in authentication. Forged replies can poison neighbor caches. This synthetic model sends no traffic and does not model spoofing.',
    lab: 'Observe the broadcast request and unicast reply. Switch to no reply. Explain why sending an IP packet cannot proceed without a resolved next-hop MAC address.',
    question: 'Does an ARP request use a TCP or UDP port?',
    answer: 'Neither. ARP is carried directly in Ethernet using EtherType 0x0806.',
    reference: 'https://www.rfc-editor.org/rfc/rfc826.html',
  },
];
const field = (name: string, value: string | number, explanation: string): Field => ({
  name,
  value: String(value),
  explanation,
});
export function simulate(id: ProtocolId, failure: boolean, initial = 1000): Event[] {
  if (!Number.isInteger(initial) || initial < 0 || initial > 4294967295)
    throw new Error('Initial sequence must be an integer from 0 to 4294967295.');
  if (id !== 'tcp' && id !== 'arp') throw new Error('Unknown protocol');
  const events: Event[] = [];
  const add = (
    from: string,
    to: string,
    message: string,
    state: string,
    explanation: string,
    fields: Field[],
    time: number,
  ) => events.push({ from, to, message, state, explanation, fields, time });
  if (id === 'tcp') {
    const next = (initial + 1) >>> 0;
    const header = (flags: string, seq: number, ack: number, reverse = false) => [
      field(
        'Source port',
        reverse ? 443 : 49152,
        'Synthetic application endpoint; ports are 16 bits.',
      ),
      field(
        'Destination port',
        reverse ? 49152 : 443,
        '443 is illustrative; this lesson does not simulate TLS.',
      ),
      field(
        'Flags',
        flags,
        'SYN synchronizes sequence numbers; ACK validates the acknowledgment field.',
      ),
      field(
        'Sequence number',
        seq,
        '32-bit position in the byte stream. SYN consumes one sequence number.',
      ),
      field(
        'Acknowledgment number',
        ack,
        flags.includes('ACK')
          ? 'Next sequence number expected from the peer.'
          : 'Ignored because ACK is not set.',
      ),
    ];
    add(
      'Client',
      'Server',
      'SYN',
      failure ? 'SYN-SENT / LISTEN' : 'SYN-SENT / SYN-RECEIVED',
      failure
        ? 'The first SYN is dropped before reaching the server.'
        : 'The server receives a connection request.',
      header('SYN', initial, 0),
      0,
    );
    if (failure)
      add(
        'Client',
        'Server',
        'SYN retransmission',
        'SYN-SENT / SYN-RECEIVED',
        'An illustrative 1000 ms timeout triggers one retry using the same sequence number. Real timers and retry limits vary.',
        header('SYN', initial, 0),
        1000,
      );
    add(
      'Server',
      'Client',
      'SYN, ACK',
      'ESTABLISHED / SYN-RECEIVED',
      'The client receives the server sequence number and acknowledgment.',
      header('SYN, ACK', 7000, next, true),
      failure ? 1010 : 10,
    );
    add(
      'Client',
      'Server',
      'ACK',
      'ESTABLISHED / ESTABLISHED',
      'The server receives the final acknowledgment. Both endpoints can exchange data.',
      header('ACK', next, 7001),
      failure ? 1020 : 20,
    );
  } else {
    const header = (reply: boolean) => [
      field('EtherType', '0x0806', 'Ethernet carries ARP directly.'),
      field('Opcode', reply ? 2 : 1, '1 is request; 2 is reply.'),
      field(
        'Sender IPv4',
        reply ? '192.0.2.20' : '192.0.2.10',
        'Synthetic documentation address on the same local link.',
      ),
      field(
        'Sender MAC',
        reply ? '02:00:00:00:00:20' : '02:00:00:00:00:10',
        'Locally administered synthetic Ethernet address.',
      ),
      field('Target IPv4', reply ? '192.0.2.10' : '192.0.2.20', 'IPv4 next hop being resolved.'),
      field(
        'Ethernet destination',
        reply ? '02:00:00:00:00:10' : 'ff:ff:ff:ff:ff:ff',
        'Request is broadcast; reply is unicast in this example.',
      ),
    ];
    add(
      'Host A',
      'Local link',
      'ARP request',
      'Neighbor unresolved',
      'Who has 192.0.2.20? Tell 192.0.2.10.',
      header(false),
      0,
    );
    if (failure)
      add(
        'Host A',
        'Local link',
        'No reply observed',
        'Neighbor unresolved',
        'The observation window ended without a reply. Check link, VLAN and next-hop address; this observation cannot identify the cause.',
        [],
        1000,
      );
    else
      add(
        'Host B',
        'Host A',
        'ARP reply',
        'Neighbor resolved',
        'Host A learns 192.0.2.20 → 02:00:00:00:00:20.',
        header(true),
        10,
      );
  }
  return events;
}
export function move(index: number, action: 'next' | 'previous' | 'reset', length: number) {
  return action === 'reset'
    ? 0
    : Math.max(0, Math.min(length - 1, index + (action === 'next' ? 1 : -1)));
}
