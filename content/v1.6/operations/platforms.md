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

Both snapshots implement installed registry resolution, init/bundle injection, optional native root-devfile bootstrap, final-Pod gating and separate Task/Workspace ownership. Deterministic API/controller tests cover template composition, identity fencing, recovery intent and failure semantics. Fixtures are not real Che UI or platform-authentication proof. Source tests and released code identify implementation, not a live operational guarantee.

Persistent Workspaces and local editor integration have recorded fixture/local validation; shared multi-user Che browser editing is not validated. Headless namespaces retain Kubernetes-RBAC terminal access without a synthetic Che owner. Native nested Codex sandbox support under restricted container security remains a live gate; never substitute full access to obtain a passing demonstration.

## v1.6 boundary

No v1.7 CLI or credential-sync code is included in this snapshot. Native editor/manual tmux interaction and existing per-workspace storage boundaries remain the relevant procedures.

## Record a new deployment result

State product tag/SHA, exact Che/Dev Spaces and DWO versions, node architecture, editor and resolved injector image digests, tested login/model/sandbox path, source/recovery/completion scenarios and cleanup results. Use synthetic repositories and credentials when possible. Keep private cluster identities, hostnames, tokens and raw transcripts out of public evidence. Report unexecuted scenarios as pending, not supported.

## Release scope

Product v1.6.2, commit `a13c82fbf51c27a2a55391c30833560a0fbf6b61`. Implementation and recorded validation are distinct; a procedure is not a claim that it was executed on every platform.
