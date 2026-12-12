---
title: "ADR 0001: Declarative Runtime, Agent and immutable Task"
description: "Understand the historical decision, consequences and its current release qualifications."
---

> Historical decision with current qualifications: This decision records its original implementation era. Current behavior is defined by this release snapshot and the linked operational guides, not by an old proof-of-concept.


Status: accepted for the v0.1 alpha implementation; extended by
[ADR 0002](/v1.11/architecture/adr-0002-environment-parameters-files/) (Environment, parameters, generated
files, optional Runtime tool). The v1.0 compatibility freeze and forward-version
policy are recorded in [architecture](/v1.11/architecture/overview/#resource-and-api-contract).
This decision is not a runtime compatibility claim.

## Context

The controller must orchestrate detached coding-agent execution and human
intervention through reusable CLI declarations without introducing provider
switches, a parallel tool registry, a custom workspace image or blind goal replay.
Runtime authors and namespace administrators hold code-execution authority; this is
not an untrusted multi-tenant job sandbox.

## Decision

Use three namespaced `autocode.k8s-autocode.dev/v1alpha1` resources:

- Runtime declares the installed-registry provider/tag, bootstrap, literal launch
  argv, required executables, working directory, non-secret env and completion strategy.
- Agent references a same-namespace Runtime and declares a reusable instruction
  prefix and timeout default. Personal browser identity comes from the Namespace.
- Task references a same-namespace Agent and declares immutable source/revision,
  instructions, optional timeout and workspace retention. Metadata annotations handle
  authorized cancellation and manual completion; they do not mutate request spec.

Use installed editor flattening and registry lifecycle injection with administrator-
provisioned namespace access, restricted workspace configuration and credentials.
Derive task-owned workspace/tmux identity from Task UID. Persist launch intent and
pod identity before launch, observe actual process exit, and fail visibly on lost
committed state rather than replaying instructions. Keep status bounded to current
state/Conditions and identity, not terminal output history. `ProcessExit` reports
process success only; `Manual` requires authorized live-session attestation.

## Alternatives considered

- **Controller-side provider drivers:** couple orchestration to each CLI's flags and
  recovery semantics. Rejected for v0.1 in favor of Runtime argv declarations; real
  provider-specific native resume remains explicit, not guessed.
- **A second tool catalog or custom agent workspace image:** duplicates platform
  registry/editor administration and provenance. Rejected; use Che's installed
  registry and editor with declared compatible bootstrap.
- **Patchable Task instructions or automatic relaunch after pod/session loss:**
  obscures request identity and risks repeating agent side effects. Rejected; create
  a new explicit request or perform inspected native recovery instead.
- **Full terminal history in Kubernetes status:** unbounded etcd writes and potential
  credential leakage. Rejected; bounded authorized capture stays outside status.

## Consequences

Runtime authors must know their actual CLI API, model compatibility, architecture,
bootstrap prerequisites and container boundary. Namespace markers do not substitute
for scoped user access. Secret mounts must exist before launch; configuration-induced
pod replacement loses tmux. A crash after launch intent but before process creation
can fail a Task instead of retrying; the design does not promise exactly-once tools.

Terminal Task status does not validate code or automatically erase workspace data.
Retain/delete behavior is ownership-safe and applies during Task deletion. A Runtime
using headless execution may expose output but not interactive intervention.
v1.0 freezes the documented `v1alpha1` contract without promoting it to a Kubernetes
`v1` API. Validation on one platform does not establish portability to other
platforms or production isolation certification.



Read [architecture](/v1.11/architecture/overview/), [security](/v1.11/operations/security/) and [provider guidance](/v1.11/guides/providers/) for current boundaries.

## Release scope

Product v1.11.0, commit `ab222644ea4f6f92e0294423cd51036deac3cb02`. Implementation and recorded validation are distinct; a procedure is not a claim that it was executed on every platform.
