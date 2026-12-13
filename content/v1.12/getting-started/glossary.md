---
title: "Glossary"
description: "Look up the names you see in a request, a terminal session or a cluster."
---

## Your first run

| Term | Meaning |
| --- | --- |
| [Task](/v1.12/getting-started/developer/) | One request to run a tool against a specific Git revision. It has a deadline and a result. |
| [Workspace](/v1.12/getting-started/first-workspace/) | A development environment you can stop and restart. You own its checkout. |
| [Agent](/v1.12/api/autocodeagent/) | A named tool configuration you can reuse, not a running process. |
| [Runtime](/v1.12/api/autocoderuntime/) | How to start the tool, pass instructions and recognize completion. |
| [Environment](/v1.12/api/autocodeenvironment/) | Optional tools, setup, files and editor resources shared by Agents. |
| Enrolled namespace | A Kubernetes namespace the administrator has prepared for Autocode. Access still depends on permissions. |
| [autocodectl](/v1.12/guides/install-cli/) | The local command-line client. It uses your existing Kubernetes identity. |
| tmux | The terminal program that keeps the remote shell or agent alive when you disconnect. |
| [Manual completion](/v1.12/operations/task-cli/#request-completion-or-cancel) | A person requests completion while the Task is running. Autocode still checks the result policy. |
| Process exit | The tool finishing successfully triggers result checks instead of waiting for a person. |

## Platform and operations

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

Start with the [resource model](/v1.12/concepts/resource-model/), then the [developer](/v1.12/getting-started/developer/) or [administrator](/v1.12/getting-started/administrator/) quickstart.

## Release scope

Product v1.12.0, commit `348c649851c2daddeed1f0b3484e7d493c072152`. Implementation and recorded validation are distinct; a procedure is not a claim that it was executed on every platform.
