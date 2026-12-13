---
key: "basic-routing-switching"
slug: "basic-routing-switching"
title: "Basic Cisco routing and switching laboratory"
description: "Trace a packet between two example subnets through a switch and a router."
published: "2026-12-13"
updated: "2026-12-13"
draft: false
domain: "network-engineering"
topic: "routing-and-switching"
difficulty: "Introductory"
icon: "network"
category: "Routing and switching"
status: "Learning exercise"
environment: "Isolated Cisco IOS simulator"
tags: ["routing","switching","cisco-ios"]
related: ["packet-tracer-lab-generator"]
downloads: [{"label":"Synthetic addressing plan (CSV)","url":"labs/addressing.csv"}]
references: [{"label":"Cisco DevNet · Understanding the Cisco IOS CLI","url":"https://developer.cisco.com/docs/iox/isr-4000asr-1000-series-device-setup-phase-2-understanding-the-cisco-ios-command-line-interface-cli/"}]
---

## Objective and scenario

Trace traffic between two hosts on separate documentation networks. Use a simulator with one router, one access switch and two hosts. Keep the exercise disconnected from real infrastructure.

## Topology

![Host A connects through switch SW1 to router R1, which connects directly to Host B.](./topology.svg)

## Device inventory and addressing plan

| Device | Interface | Address | Gateway |
| --- | --- | --- | --- |
| Host A | Ethernet | 192.0.2.10/24 | 192.0.2.1 |
| SW1 | Two access ports | Layer 2 only | — |
| R1 | Gi0/0 | 192.0.2.1/24 | — |
| R1 | Gi0/1 | 198.51.100.1/24 | — |
| Host B | Ethernet | 198.51.100.10/24 | 198.51.100.1 |

## Implementation

Connect Host A and R1’s first port to switch ports in the same access VLAN. Connect Host B to the second router port. Assign the host settings from the table. From global configuration mode on the simulated router, adapt the interface names to match the device.

```text
interface GigabitEthernet0/0
 ip address 192.0.2.1 255.255.255.0
 no shutdown
 exit
interface GigabitEthernet0/1
 ip address 198.51.100.1 255.255.255.0
 no shutdown
end
```

## Verification

```text
show ip interface brief
show ip route connected
```

Check for two active interfaces and their connected routes. From each host try its own gateway, then the other host. Record the observed replies.

## Troubleshooting and limits

If the local gateway is unreachable, inspect the port state, VLAN and mask first. If only the remote host fails, check its return gateway. These checks are proposed steps. No simulator run or saved file is claimed here.
