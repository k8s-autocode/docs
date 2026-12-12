---
title: "Glossary"
description: "Understand the terms used throughout Autocode procedures."
---

| Term | Meaning |
| --- | --- |
| Provider | Independently packaged Che AI Tool Registry entry, not a controller-side driver |
| Provider tag | Exact installed registry selection; not proof an image is runnable on this platform |
| Injector | Provider container that supplies tool files to the workspace |
| DevWorkspace | Native platform resource and runtime created for a Task or Workspace |
| DWO | DevWorkspace Operator, responsible for clone/bootstrap, Pods, mounts and platform lifecycle |
| Personal namespace | Namespace associated with one actual Che user; not identity inferred from an Agent |
| Shared/headless | Namespace for authorized Kubernetes execution, without a synthetic Che browser owner |
| Native session | Tool-specific resumable state; not the tmux server name |
| Launch intent | Durable controller checkpoint preventing blind replay after uncertainty |
| Materialization | Copying approved artifact or Secret content into a workspace |
| Trusted completion | Isolated helper commits/pushes a quiesced tree without workspace Git hooks/config |
| Retention | Keeping a stopped DevWorkspace; not guaranteed credential sharing or provider revocation |

Start with the [resource model](/v1.11/concepts/resource-model/), then the [developer](/v1.11/getting-started/developer/) or [administrator](/v1.11/getting-started/administrator/) quickstart.

## Release scope

Product v1.11.0, commit `ab222644ea4f6f92e0294423cd51036deac3cb02`. Implementation and recorded validation are distinct; a procedure is not a claim that it was executed on every platform.
