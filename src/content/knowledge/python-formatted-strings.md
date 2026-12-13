---
key: "python-formatted-strings"
slug: "python-formatted-strings"
title: "Python formatted strings"
description: "Use f-strings to turn interface data into readable reports and configuration lines."
published: "2026-12-13"
updated: "2026-12-13"
draft: false
domain: "automation"
topic: "python"
difficulty: "Introductory"
subtopic: "strings"
icon: "braces"
tags: ["python","automation"]
related: ["python-variables","ios-generator","python-docs"]
references: [{"label":"Python tutorial · Formatted string literals","url":"https://docs.python.org/3/tutorial/inputoutput.html#formatted-string-literals"}]
---

## From a value to a line of text

An interface counter is a number. Its label, unit and displayed precision belong to the report. Keeping the two separate makes the original value available for calculations.

Prefix a string with `f` and place an expression inside braces. Python evaluates each expression when it builds the string.

```python
port = "GigabitEthernet0/1"
rate_mbps = 7.256
print(f"{port} received {rate_mbps:.2f} Mbps")
```

The resulting line is:

```text
GigabitEthernet0/1 received 7.26 Mbps
```

## Control the format

The part after the colon is a format specification. Here, `.2f` requests a fixed-point number with two digits after the decimal point. The variable still holds `7.256`.

| Specification | Purpose | Example |
| --- | --- | --- |
| `:.1f` | One decimal place | `7.3` |
| `:04d` | Pad an integer with zeroes | `0007` |
| `:<10` | Left-align a field | A column of port names |

## Build a configuration preview

Use one string per line so a reviewer can compare the generated text with the intended configuration. This example only prints text.

```python
label = "LAB-UPLINK"
lines = [f"interface {port}", f" description {label}"]
print("\n".join(lines))
```

> **Check the input.** A newline in a label would produce an extra command line. Validate the allowed characters and length before rendering configuration.

## Literal braces

Double a brace to display it literally. For example, `f"{{{port}}}"` produces `{GigabitEthernet0/1}`. For structured output such as JSON, use the corresponding serializer.
