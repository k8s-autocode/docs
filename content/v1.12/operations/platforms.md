---
title: "Platform evidence and limitations"
description: "Separate recorded live platform flows from deterministic fixtures and pending validation gates."
---

## Recorded combinations, not a certification matrix

| Recorded platform | Exercised boundary |
| --- | --- |
| OpenShift Dev Spaces 3.30.2, Kubernetes 1.34.9, amd64 | Historical controller/editor execution with restricted-v2 SCC and persistent home/projects |
| Eclipse Che 7.122.0, DWO 0.43.0, Kubernetes 1.35.9, arm64 | Historical real controller Task with installed OpenCode, model-generated edit, result inspection and stop/start |

These records predate portions of the current native-devfile/provider migration. They are not minimum supported versions, proof of every CLI/model, or current DWO-version certification. Do not extrapolate older manually installed OMP/Codex flows into validation of the independent provider path. Installed registry selection and image-platform compatibility must be checked again after provider updates.

## What the release evidence establishes

This release implements installed registry resolution, init/bundle injection, optional native root-devfile bootstrap, final-Pod gating and separate Task/Workspace ownership. Deterministic API/controller tests cover template composition, identity fencing, recovery intent and failure semantics. Fixtures are not real Che UI or platform-authentication proof. Source tests and released code identify implementation, not a live operational guarantee.

Persistent Workspaces and local editor integration have recorded fixture/local validation; shared multi-user Che browser editing is not validated. Headless namespaces retain Kubernetes-RBAC terminal access without a synthetic Che owner. Native nested Codex sandbox support under restricted container security remains a live gate; never substitute full access to obtain a passing demonstration.

## Dev Spaces 3.31.5 shell trial

Autocode v1.7.0 on OpenShift 4.22.25 (Kubernetes 1.35.10, amd64), Dev Spaces 3.31.5 and DevWorkspace Operator 1.1.1, in an enrolled non-production namespace:

- The original Go sample failed with `BootstrapUpdateFailed`: admission rejected command IDs already defined in its parent (`build-image`, `deploy`, `deployk8s`). A devfile merge error is not an absent devfile.
- The corrected sample using [the docs repository](/examples/v1.12/workspace.yaml) selected `PlatformDefault`. The shell-only Workspace recorded the exact pinned source commit. The editor and Codex v0.163.0 injectors exited successfully and the final container had `codex`, Git, Bash and `timeout`, but not `tmux`.
- The Workspace reported `BootstrapFailed` before a session started. A running Pod and an installed CLI are not sufficient. This trial predates [automatic tmux setup in v1.7.1](/v1.12/guides/runtime-authoring/#automatic-tmux-setup). That change has not been validated on this cluster.

Both test Workspaces, their DevWorkspaces and the temporary Agent, Runtime and Environment were removed. No Task, inference, login, sandbox, attach, restart, browser identity or least-privilege validation is claimed. This trial does not establish upstream Che behavior.

## Historical v1.7 boundaries

Native CLI attachment was exercised on disposable Kind with real API reads, Pod exec, concurrent tmux PTYs and synthetic DevWorkspace metadata. OpenShift Dev Spaces and upstream Che native CLI validation remain pending.

Credential synchronization has disposable Kind transport evidence: projected tokens/TokenReview, synthetic file-backed Codex login, rename propagation and fresh-Pod consumption after deleting original Pods and restarting the broker. Actual installed-DWO final-Pod mount isolation and real provider OAuth login/refresh remain unproven in that evidence. The [disposable validation procedure](/v1.12/operations/credential-sync-validation/) lists the required installed-platform assertions. Concurrent provider refresh safety is not established by sequential opaque-byte synchronization.

## Mission Control and activity

In v1.8.0, a disposable OpenShift deployment exercised OAuth login and logout. Hosted OMP reported activity; the tested Codex model selection was rejected. This is not validation of Kubernetes OIDC, transcript storage or every model.

## Task CLI on OpenShift

The [v1.12 CLI validation record](/v1.12/operations/task-cli/#validation-scope) covers creation, observation, diagnosis, retrieval and manual completion against a v1.11.0 controller. It does not supersede the separate provider, authentication and sandbox gates above.

## Record a new deployment result

State product tag/SHA, exact Che/Dev Spaces and DWO versions, node architecture, editor and resolved injector image digests, tested login/model/sandbox path, source/recovery/completion scenarios and cleanup results. Use synthetic repositories and credentials when possible. Keep private cluster identities, hostnames, tokens and raw transcripts out of public evidence. Report unexecuted scenarios as pending, not supported.

## Release scope

Product v1.12.0, commit `348c649851c2daddeed1f0b3484e7d493c072152`. Implementation and recorded validation are distinct; a procedure is not a claim that it was executed on every platform.
