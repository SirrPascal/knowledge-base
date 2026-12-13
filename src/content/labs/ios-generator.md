---
key: "ios-generator"
slug: "ios-generator"
title: "Cisco IOS Configuration Generator using Python"
description: "Generate a small IOS interface description from validated Python values and inspect the text offline."
published: "2026-12-13"
updated: "2026-12-13"
draft: false
domain: "automation"
topic: "python"
difficulty: "Introductory"
icon: "terminal"
category: "Network automation"
status: "Learning exercise"
environment: "Python 3 · Offline text output"
tags: ["python","cisco-ios","automation"]
related: ["python-toolkit"]
references: [{"label":"Python tutorial · Formatted string literals","url":"https://docs.python.org/3/tutorial/inputoutput.html#formatted-string-literals"},{"label":"Cisco DevNet · Understanding the Cisco IOS CLI","url":"https://developer.cisco.com/docs/iox/isr-4000asr-1000-series-device-setup-phase-2-understanding-the-cisco-ios-command-line-interface-cli/"}]
---

## Learning objectives

Separate lab input, formatting and verification. This small exercise is a synthetic example, independent of any saved device configuration or original source file.

## Scenario and requirements

Prepare a description for a simulated uplink. Keep the port fixed, reject multi-line labels and produce exactly two lines. No device connection is needed.

## Implementation

```python
import re

def render_port(label):
    if not re.fullmatch(r"[A-Z0-9-]{1,32}", label):
        raise ValueError("Use 1–32 uppercase letters, digits or hyphens")
    return f"interface GigabitEthernet0/1\n description {label}"

print(render_port("LAB-UPLINK"))
```

## Verification

Compare the printed preview to the expected text below. Try an empty label, a space and an embedded newline. Each should raise a value error.

```text
interface GigabitEthernet0/1
 description LAB-UPLINK
```

## Troubleshooting and limits

If both commands appear on one line, inspect the newline separator. This checks formatting only. Platform compatibility and application to a running simulator require separate evidence.
