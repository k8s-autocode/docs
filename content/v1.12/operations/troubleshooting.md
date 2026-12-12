---
title: "Troubleshooting and observability"
description: "Diagnose the responsible layer before changing security, storage or immutable requests."
---

## Capture only bounded safe evidence

Start with `autocodectl task diagnose NAME -n NAMESPACE`. Add `-o json` for the same findings and evidence references in machine-readable form. Check access gaps and stale identities before acting on a diagnosis. [Permissions and evidence limits](/v1.12/operations/task-cli/#diagnose-a-failed-or-stuck-task).

Inspect the owning Task/Workspace phase, Conditions, workspace/container and Pod UID, then namespace Events. Do not dump Secrets, complete Pod environments, prompt contents or raw terminal transcripts into public reports. Status is current state, not an audit/event history. Start with [Task observation](/v1.12/operations/tasks/#observe-current-state).

| Symptom | Responsible boundary and action |
| --- | --- |
| Namespace not ready | Compare UID-bound readiness, bootstrap Events and administrator admission/RBAC. Do not forge ownership markers. |
| Pending references | Create the named namespace-local Agent/Runtime/Environment or approved artifact/MCP input; do not resubmit duplicate Tasks. |
| ToolUnresolvable | Inspect exact installed provider/tag, injection pattern and collisions; safely merge a missing entry through provider tooling. |
| Bootstrap never finishes | Inspect actual native clone/devfile diagnostics and contribution preservation; do not treat clone exit zero as final readiness. |
| `BootstrapUpdateFailed` | Inspect the project-clone error and admission decision. Duplicate command IDs inherited from a parent devfile can prevent the update even with correct RBAC. |
| `BootstrapFailed` after checkout | Check `bash`, `timeout`, `git`, `tmux -V` and the selected tool in the final container, not the injector. If tmux is missing, check [automatic setup prerequisites](/v1.12/guides/runtime-authoring/#automatic-tmux-setup), especially egress and runtime libraries. |
| Wrong source revision | Correct the immutable request with a new object; never silently accept a fallback branch. |
| Sandbox failure | Validate the actual CLI/kernel/security combination; never replace the requested sandbox with full access. |
| Pod replaced/session missing | Inspect recorded launch and native recovery state; same-pod loss is not permission to replay. |
| CompletionUncertain | Inspect remote branch/PR and durable checkpoint before another Task. Failed does not imply no remote effect. |
| Finalizer blocked | Restore scoped cleanup access, storage and DWO finalization; do not remove finalizers to conceal failure. |

## Storage and mounts

Check PVC capacity and filesystem free space, not just quota. Retained stopped workspaces can exhaust a shared user claim and prevent injector subdirectory creation. PVC expansion requires StorageClass support. If a shared PVC remains Terminating, inspect Used By and remove only completed cleanup Pods proven to belong to deleted workspaces; never delete active or unrelated Pods/data.

Watched Secret/ConfigMap updates can replace Pods and destroy tmux. Plan updates after finish/cancel or with explicit compatible native recovery. Identity/configuration repair is not live artifact refresh. For credential sync, a fetch failure is not an empty first-login key and a broker outage is not revocation. A 409 means stale generation: preserve conflicting versions privately, stop writers and reconcile/relogin rather than forcing stale bytes. See [credential sync](/v1.12/guides/credential-sync/).

## Metrics

The metrics Service exposes port 8080 and should remain cluster-internal; allow only approved monitoring namespaces/pods. Task phase gauges, queue depth and active Tasks are derived from CRs. Duration/startup histograms and failure/retry/native-recovery counters help diagnose behavior but best-effort counters are not durable billing or restart-proof accounting.

Use autocode_queue_depth and autocode_active_tasks to separate dependency-blocked waiting from active reservations. Correlate failure reasons with Conditions and current platform Events before tuning timeouts. Increasing startupTimeout cannot make an incompatible tool/model work. See the [metrics and Events contract](/v1.12/operations/tasks/#metrics-and-events) and [platform limitations](/v1.12/operations/platforms/).

## Release scope

Product v1.12.0, commit `348c649851c2daddeed1f0b3484e7d493c072152`. Implementation and recorded validation are distinct; a procedure is not a claim that it was executed on every platform.
