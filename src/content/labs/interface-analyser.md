---
key: "interface-analyser"
slug: "interface-analyser"
title: "Network Interface Performance Analyser using Python"
description: "Estimate an average input rate from two synthetic interface counter samples."
published: "2026-12-13"
updated: "2026-12-13"
draft: false
domain: "automation"
topic: "python"
difficulty: "Introductory"
icon: "activity"
category: "Network observability"
status: "Learning exercise"
environment: "Python 3 · Synthetic counter samples"
tags: ["python","observability"]
related: ["python-toolkit","interface-mib"]
references: [{"label":"IETF · RFC 2863, The Interfaces Group MIB","url":"https://www.rfc-editor.org/rfc/rfc2863.html"}]
---

## Objective and inputs

Convert a change in octets to a rate in bits per second. Use two readings for the same simulated interface, with no counter reset between them.

## Calculate the rate

For counters $C_1$ and $C_2$ separated by $\Delta t$ seconds, the average input rate is

$$
r = \frac{8(C_2-C_1)}{\Delta t}
$$

```python
def rate_bps(previous, current, seconds):
    if seconds <= 0 or current < previous:
        raise ValueError("Check interval and counter continuity")
    return (current - previous) * 8 / seconds

print(rate_bps(100_000, 350_000, 2))
```

## Verification

The difference of 250,000 octets represents 2,000,000 bits. Dividing by two seconds gives an expected 1,000,000 bits per second. Repeat the calculation with an unchanged counter and expect zero.

## Troubleshooting and limitations

A falling count can indicate wraparound or a reset. Discard ambiguous samples. For actual counters also check interface identity, sampling times and discontinuity indicators. This exercise cannot detect short bursts or establish a live interface’s performance.
