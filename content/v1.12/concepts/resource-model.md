---
title: "Resource model"
description: "Learn which resource owns configuration, finite work, persistent sessions and namespace access."
---

Autocode runs coding tools inside an existing Che or OpenShift Dev Spaces installation. It does not install that platform or provide model access. An administrator prepares enrollment, trusted providers and authentication; users submit work within their Kubernetes permissions.

| Resource | Responsibility |
| --- | --- |
| Runtime | One tool invocation, native configuration, parameters, completion and optional recovery |
| Environment | Additive tools, utility setup, files, artifacts, MCP and editor resources |
| Agent | Reusable Runtime plus optional Environment, parameter values and instruction prefix |
| Task | Immutable finite request with Git input, instructions, deadlines and result policy |
| Workspace | Persistent human-led environment, with explicit Running/Stopped intent |
| ArtifactSource | Ordered reviewed file delivery, including skills and rules |
| MCPServer | Agent-neutral server definition rendered by a Runtime into native configuration |
| Namespace | Cluster-scoped enrollment and declared human access to its namesake namespace |

All execution resources and their references are namespace-local. Enrollment does not itself give a person access; Kubernetes RBAC and Che identity remain separate. A Pod ServiceAccount is workload identity, not the browser user. Trusted Runtime, Environment and ArtifactSource authors have code-execution authority.

## Choose a Task or Workspace

![A Runtime and optional Environment define one Agent. A Task uses it for a finite run and a Workspace uses it for an independent persistent checkout.](/assets/diagrams/resources.svg)

Use a [Task](/v1.12/operations/tasks/) when completion, timeout, queueing and Git result inspection matter. Use a [Workspace](/v1.12/concepts/persistent-workspaces/) to experiment, start tools manually or preserve a human-owned checkout. Tasks cannot target an existing Workspace. Without instructions the default is a managed shell; set `spec.launchMode: Agent` to launch interactively instead; a Task always requires instructions.

## Follow one execution

1. Resolve Agent, Runtime, Environment and referenced inputs in the requesting namespace.
2. Validate parameters, generated files, tool references and target paths before provisioning.
3. Native DWO clones the requested revision and selects a root devfile or platform defaults.
4. Discover a final ready execution Pod; bootstrap Pods cannot receive Autocode execution.
5. Prepare source and artifacts, run trusted Environment then Runtime setup, render files and verify executables.
6. Persist launch identity, then start the task-owned tmux session. Observe the actual session after controller restart rather than replaying the goal.
7. For Tasks, collect completion evidence, quiesce the process, inspect Git results and enforce policy before cleanup.

Continue with [Runtime authoring](/v1.12/guides/runtime-authoring/), [repository devfiles](/v1.12/concepts/repository-devfiles/) and the [API reference](/v1.12/api/autocodetask/).

## Release scope

Product v1.12.0, commit `348c649851c2daddeed1f0b3484e7d493c072152`. Implementation and recorded validation are distinct; a procedure is not a claim that it was executed on every platform.
