---
key: "cisco-ios-cli"
slug: "cisco-ios-cli"
title: "Introduction to Cisco IOS and CLI"
description: "Read the prompt, recognize command modes and inspect the state of a lab router."
published: "2026-12-13"
updated: "2026-12-13"
draft: false
domain: "network-engineering"
topic: "routing-and-switching"
difficulty: "Introductory"
subtopic: "ios"
icon: "terminal"
tags: ["cisco-ios","routing"]
related: ["basic-routing-switching","ios-generator","cisco-reference"]
references: [{"label":"Cisco DevNet · Understanding the Cisco IOS CLI","url":"https://developer.cisco.com/docs/iox/isr-4000asr-1000-series-device-setup-phase-2-understanding-the-cisco-ios-command-line-interface-cli/"}]
---

## Read the prompt first

Cisco IOS uses command modes. The prompt tells you which set of commands is available. On a practice router named R1, the hostname stays the same as you move between modes.

| Prompt | Mode | Typical use |
| --- | --- | --- |
| `R1>` | User EXEC | Basic inspection |
| `R1#` | Privileged EXEC | Detailed operational checks |
| `R1(config)#` | Global configuration | Device settings |
| `R1(config-if)#` | Interface configuration | Settings for one port |

## Inspect an interface

In an isolated simulator, open the console and use the following commands from user EXEC. The prompts are omitted so the block can be copied.

```text
enable
show ip interface brief
```

Read the interface name, assigned address, status and protocol together. An unassigned address can be appropriate on a switch port. An administratively shut interface needs a different investigation from an enabled port with no carrier.

> **Lab note.** Interface identifiers vary by platform. Check the inventory before using a sample name.

## Navigate command modes

From privileged EXEC, enter configuration mode and select an existing port. The example returns to privileged EXEC without changing any port settings.

```text
configure terminal
interface GigabitEthernet0/0
exit
end
```

## Find a command

Use `?` to see choices in the current mode. A space before the question mark, as in `show ip ?`, asks for the next argument. Record both the prompt and the command when documenting a failure.
