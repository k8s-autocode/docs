---
title: Plan a team deployment
description: Decide what belongs in the base installation, what needs extra permissions and what to operate separately.
---

Start with [one enrolled namespace and a no-model Task](/v1.12/getting-started/administrator/). Keep the first installation small. Developers can submit Tasks with Kubernetes credentials, attach to existing sessions and retrieve changes without a dashboard, an HTTP interaction service or a Git publication service.

## Before inviting a team

1. [Review who can do what](/v1.12/operations/security/). A user who can change a Runtime can change the commands other users run. A user with Pod exec access can do more than observe an agent.
2. [Choose workload identities](/v1.12/concepts/service-accounts/) separately from human access. Verify an intended user can submit work and an unrelated user cannot. Keep personal credentials out of shared workspaces.
3. [Validate one provider](/v1.12/guides/providers/) on your actual editor image and architecture. Check checkout, model access and sandboxing independently. [Recorded platform trials](/v1.12/operations/platforms/) describe what was tested, not a blanket compatibility promise.
4. [Set a cleanup policy](/v1.12/operations/tasks/#retention-and-cleanup) and inspect storage usage. Stopped environments can still use storage. Task concurrency doesn't limit the number of persistent Workspaces.

## Add only the capabilities you need

| Capability | What to operate | What changes |
| --- | --- | --- |
| Browser dashboard | [Mission Control](/v1.12/operations/mission-control/) | Users sign in with an existing identity. The dashboard doesn't grant workload permissions. |
| Publish Git changes outside agent code | [Trusted completion helper](/v1.12/operations/optional-services/) | Scope repository write access and protect the helper's credentials. |
| Delegate work from an MCP client | [MCP service](/v1.12/guides/mcp/) | Configure a namespace-scoped client and separate bridge access. |
| Reuse one private login | [Credential sync](/v1.12/guides/credential-sync/) | Grant only approved workloads access to the same account. [Test isolation and rotation](/v1.12/operations/credential-sync-validation/) first. |
| Observe agent activity | [Runtime events](/v1.12/concepts/runtime-events/) | Treat activity as advisory. [Transcripts](/v1.12/operations/mission-control/#activity-is-not-a-transcript) need separate consent, storage and retention. |

## Keep it running

Start with [a failing Task's conditions](/v1.12/operations/troubleshooting/), then use [queue and startup behavior](/v1.12/operations/tasks/#queue-startup-and-retries) and [metrics](/v1.12/operations/tasks/#metrics-and-events) to identify wider problems. Before changing versions, [plan an upgrade and rollback](/v1.12/operations/upgrades/) with the matching release assets.

Product v1.12.0, commit `348c649851c2daddeed1f0b3484e7d493c072152`.
