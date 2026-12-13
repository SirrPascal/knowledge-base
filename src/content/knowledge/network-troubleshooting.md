---
key: "network-troubleshooting"
slug: "network-troubleshooting"
title: "Network troubleshooting methodology"
description: "Narrow a fault by comparing a failing path with a working one and testing one hypothesis at a time."
published: "2026-12-13"
updated: "2026-12-13"
draft: false
domain: "network-engineering"
topic: "troubleshooting"
difficulty: "Introductory"
icon: "activity"
tags: ["troubleshooting","routing"]
related: ["basic-routing-switching","interface-analyser"]
references: [{"label":"Cisco · Troubleshooting overview (PDF)","url":"https://www.cisco.com/en/US/docs/internetworking/troubleshooting/guide/tr1901.pdf"}]
---

## Describe the symptom

Write down the source, destination, protocol, expected behavior and time. “A lab host cannot reach its gateway after a cable move” gives a starting point that “the network is down” leaves open.

## Bound the fault

Check whether another host on the same segment can reach the gateway. Compare its interface state and addressing with the failing host. A working neighbor narrows the search, but it cannot prove every shared component is healthy.

| Observation | Next check |
| --- | --- |
| No link indicator | Cable and port state |
| Link present, neighbor unreachable | VLAN membership and subnet mask |
| Gateway reachable, remote service fails | Return route and service availability |

## Test one explanation

Predict what you would see if your hypothesis were true. If a moved cable connects to a different VLAN, the access port membership should differ from the intended design. Inspect it before making a change.

## Verify and record

Repeat the original failing operation and a neighboring control test. Save the sanitized before and after observations, identify what changed and record how to reverse it.

> **Scope matters.** A successful ping tests one kind of reachability. Repeat the application operation that exposed the fault.
