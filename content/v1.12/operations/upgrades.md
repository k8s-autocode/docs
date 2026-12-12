---
title: "Upgrade, rollback and uninstall"
description: "Preserve API objects, execution checkpoints and retained data during a controlled release change."
---

## Before changing a deployment

1. Record deployed image digests, CRDs, RBAC, admission policies, platform/editor/registry versions and storage policy. Back up requests and retained data through the approved private backup system; status may include deployment-sensitive URLs and non-secret parameters.
2. Stop new submissions. Finish or cancel active Tasks and let finalizers complete while the old controller and permissions remain available. Stop persistent Workspaces deliberately; browser detach is not stop.
3. Review the target release API and policy changes. Apply matching generated CRDs and all administrator-owned prerequisites, including admission policies/bindings and scoped platform-reader permissions, before starting its controllers. Do not delete/recreate CRDs as an upgrade strategy.
4. Update controller and namespace-controller images as one reviewed release. Update optional helper/MCP images and editor delivery only within their documented boundaries. Never deploy a direct-managed controller over an OLM-owned installation.
5. Verify controller leadership/readiness, namespace UID readiness and existing stopped objects before a disposable new request. Exercise source/bootstrap, real tool login and result policy on the actual installed platform; a moving provider tag can change independently of the controller.

## Compatibility

Product v1.x retains Kubernetes API v1alpha1; it is not an API v1 migration. Existing accepted field meanings and same-namespace references remain the contract. Optional fields/status may grow. Consumers must tolerate unknown status fields and Conditions. There is no conversion webhook or implemented multi-version storage migration. Admission enforces Task immutability; changing a request requires a new Task.

The v1.7 release adds autocodectl and optional Runtime credentialSync. v1.6.2 lacks the credential-sync binary and fields. Do not opt a Runtime into broker-backed delivery and then roll back its controller without a reviewed plan to stop workloads, remove that dependency and preserve/revoke credentials. The credential Secret outlives workspaces and requires separate retention.

For upgrades from before v1.8, apply matching platform RBAC before starting the new operator. [Mission Control](/v1.12/operations/mission-control/) and the transcript service are separate, optional installs. Neither existing workloads nor the presence of activity records imply consent to store transcripts.

For v1.10 and later, use `hostNetwork=true`, `hostPID=true` and `hostIPC=true` in the [managed override restrictions](/examples/v1.12/workspace-config.yaml). Restricting the fields without their values can block volume-only overrides on DWO 1.1.1. Keep the host isolation policy enforced. Check image volume support before selecting [kubelet artifact delivery](/v1.12/concepts/artifacts-and-mcp/#kubelet-delivery-and-refresh).

v1.11 added interactive [Workspace agent launch](/v1.12/concepts/persistent-workspaces/#switch-a-prepared-shell-to-an-interactive-agent) and idle protection. Do not rely on an older controller to honor `launchMode`. v1.12 adds [Task lifecycle and retrieval commands](/v1.12/operations/task-cli/) to the CLI. Upgrade the local binary separately from the controller and check `autocodectl --version`. Existing permissions still apply; grant only the actions each caller needs.

## Rollback

Quiesce work first. Confirm the older binary understands every persisted request and launch/recovery/status checkpoint now in use. Rolling back an image is not proof of data compatibility; retain a backup and test the exact path in a disposable scope. Never restore an older CRD that drops new fields or reinterpret a committed launch as permission to replay the original goal. If trusted completion is uncertain, inspect remote branches/PRs before resubmitting.

## Uninstall

Finish/cancel Tasks and delete intended Workspace CRs through normal finalizers while the controllers still have cleanup access. Inspect retained DevWorkspaces/PVCs, provider sessions, remote Git results, credential storage and backups separately. Then remove controller-owned installation resources according to the chosen deployment method. Never delete Che, the shared registry or unrelated namespaces as an Autocode uninstall shortcut. Deleting a CRD deletes its objects and can bypass recoverable cleanup; it is not a routine uninstall first step. See [Task cleanup](/v1.12/operations/tasks/#retention-and-cleanup).

## Release scope

Product v1.12.0, commit `348c649851c2daddeed1f0b3484e7d493c072152`. Implementation and recorded validation are distinct; a procedure is not a claim that it was executed on every platform.
