---
title: "Architecture and lifecycle"
description: "Trace ownership, workspace assembly, reconciliation and completion without private source access."
---

## Responsibilities

![A user submits work to Kubernetes. The workload controller requests a DevWorkspace, while a separate namespace controller prepares permissions and configuration. The workspace platform starts the checkout and agent.](/assets/diagrams/execution.svg)

Independent providers package tools and publish registry assets. Che/Dev Spaces owns the installed registry, editor definitions, security, native DevWorkspace lifecycle and storage. Autocode consumes those installed inputs, generates DevWorkspaces and owns invocation, request orchestration, bounded state/recovery, artifact delivery and result policy. There is no provider-specific orchestration driver or second registry.

The workload controller discovers execution CRs, Namespaces and DevWorkspaces cluster-wide, then gates sensitive work on live namespace enrollment/readiness and namespace-local permissions. A separate privileged namespace controller manages enrollment scaffolding. Leader Leases and administrator policy remain installation-local. Task admission reservations are namespace-local and include Starting and Running requests.

The executor validates actual owner, workspace, container and Pod UID before Kubernetes exec. The optional interaction service provides bounded capture/literal input, not arbitrary exec or resource patching. The semantic MCP deployment has a namespace-scoped client role and separate bridge capability, not workspace/Secret/exec authority. The isolated completion helper holds Git authority outside untrusted workspace code.

## Resource and API contract

Read the [resource model](/v1.12/concepts/resource-model/) for the eight resources and [generated API reference](/v1.12/api/autocodetask/) for fields. Product version v1.x retains API v1alpha1. Task specs are immutable, Workspace configuration is immutable except desired state and [one-way shell promotion while stopped](/v1.12/concepts/persistent-workspaces/#switch-a-prepared-shell-to-an-interactive-agent), and same-namespace references remain the boundary. Runtime/Environment/Agent declarations are trusted mutable reusable inputs, not an immutable full Task snapshot. Version them under new names rather than editing them during startup.

Launch records preserve deadline, completion policy, effective non-secret parameters, recovery commands and target/session identity. They do not freeze every referenced Secret, registry image or configuration object. Status is bounded current state, not a terminal/event log. Native tool sessions and tmux sessions have different identities.

## Workspace assembly

1. An explicit owner determines the workspace/session identity: `ac-<Task UID>`
   or `acw-<Workspace UID>`, with separate type-specific name/UID labels and an
   exact controller owner reference. Name collisions and other-owner labels are refused.
2. Personal namespaces use the observed `che.eclipse.org/username`, never a user
   embedded in a reusable Agent. Che workspace labels and SubjectAccessReviews must
   allow that user workspace read, pod read and terminal exec. Metadata is not an
   access grant. Shared namespaces support headless execution and Kubernetes-RBAC
   terminal access without a synthetic user; shared Che browser editor access is
   unsupported and explicit browser requests fail. Automatic namespace Secret
   mounts are rejected in shared namespaces; existing Secret settings are not changed.
3. The namespace-local DevWorkspaceOperatorConfig must disable privilege escalation,
   drop ALL capabilities with none added, persist home, and prohibit native Pod/
   container overrides of identity/security fields before bootstrap starts.
4. The initial DevWorkspace declares the `source` Git project and requested
   revision with native bootstrap enabled. DWO clones it and applies a usable root
   devfile. Its specific no-usable-devfile result instead authorizes automatic
   platform-default composition, preserving the same projects, attributes,
   identity, storage and durable editor/tool contribution. Selection follows
   native-style policy, including empty/unreadable files, not an absence proof.
5. The backend discovers exactly one labeled registry ConfigMap, parses
   `registry.json` and resolves each requested provider/tag (Runtime tool, then
   Environment tools) to exactly one entry. Identical references are injected once;
   conflicting tags or overlapping `/injected-tools` paths are rejected. Each tool's
   `init`/`bundle` injection uses the shared volume, a preStart copy and a postStart
   setup; the installed registry, not a k8s-autocode parallel registry, owns tool
   metadata. Environment editor resources replace the editor contribution's
   requests/limits; DWO adds them to the repository container's resources.
6. Exactly one ready CheCluster supplies the dashboard URL and optional plugin-
   registry URL. DWO applies the durable editor/tool contribution and resolves
   repository parents/plugins. Autocode waits for selection and bootstrap-attribute removal,
   reads DWO's mounted effective metadata to select the final execution container,
   and requires final-Pod readiness before source adoption, setup or agent launch.
   Initial bootstrap Pods are explicitly non-executable. See
   [repository devfiles](/v1.12/concepts/repository-devfiles/) for precedence,
   source-revision validation, no-devfile behavior and native failure diagnostics.

Attach/detach commands have no startup-event binding. The source controller embeds
extension 0.7.1 and maintains a managed namespace `autocode-editor` ConfigMap whose
`autocode-takeover.vsix` BinaryData entry is auto-mounted into DevWorkspaces at
`/etc/autocode-editor`. Generated Che-Code `DEFAULT_EXTENSIONS` includes that local
VSIX path while preserving existing defaults. This is declarative installation,
not a manual CLI bootstrap or network download; no credentials are delivered.
With the automatically delivered extension trusted,
`autocode-attach`/`autocode-detach` use its named-action
bridge and dedicated editor PTY; `autocode-detach-all` is the explicit confirmed
session-wide fallback. The extension also supplies visible single-click status-bar
actions. Commands fail if the extension bridge is unavailable; manual tmux fallback
is documented separately and never silently substitutes an unverified session.

## Launch, state and failure

Workspace readiness precedes execution. The executor chooses a ready, nonterminating
pod by workspace ID and runtime container, refusing multiple ready targets. It
verifies that the container's `$HOME` is the persistent DevWorkspace home. Source
preparation verifies origin/clean input, records the resolved source SHA in a Git
base ref and checks out a deterministic task/attempt-owned work branch from it.
Artifacts are then materialized in order, Environment then Runtime bootstrap run,
Environment then Runtime generated files are written atomically, and required
executables are verified. The execution clock includes source preparation, artifacts,
bootstrap and file generation, not workspace startup. Materialized artifact identities
are recorded in `status.artifacts`.

Launch intent and target UID are persisted **before** tmux launch. A dedicated
`tmux -L ac-<UID>` server owns an `agent` window. `remain-on-exit` is set before the
agent can exit, so fast exits remain observable. Existing sessions are inspected,
not respawned. The controller polls the actual pane/process state, not an optimistic
"launched" flag. Current status includes workspace/session identity, exit code,
phase, timestamps/deadline and Conditions, not an unbounded event log.

Controller restart rediscovers a matching live session. Admission reservations and
priority/FIFO order are stored in CRs; leader election and serial admission protect the
namespace concurrency bound. Launch intent without a session fails rather than
replaying an original goal. Pod replacement can resume only a previously recorded
native ID using snapshotted Runtime identity/check/resume commands. The prior pod must
be gone/terminated, and a replacement task session must not already be live. Same-pod
session loss fails conservatively. Bounded pre-launch retries and bounded native resumes
are distinct. Neither promises exactly-once side effects or preserves OS processes.

`ProcessExit` exit 0 or authorized live `Manual` attestation supplies completion
evidence. Nonzero exit, or exit before manual attestation, fails. On completion the
controller checkpoints evidence, quiesces a live session and inspects the final Git
tree before evaluating policy. `changes: Required` rejects a no-change result;
`pullRequest: Required` rejects missing/nonmatching PR evidence or uncommitted work.
This validates declared result identity, not code correctness, tests or review.
Cancellation/deadline stop the matching session; terminal phases are final.
Terminal cleanup stops retained workspaces, or deletes according to
`Always`/`OnFailure`/`Never`; Task/workspace TTLs use persisted terminal timestamps.
Deletion finalization checks ownership and stops/orphans or deletes only the owned
workspace. Provider-side and PVC retention remain separate platform policies.

## Git result and interaction boundaries

`status.result` holds `baseCommit`, `baseBranch`, `branch`, `headCommit`, `dirty`,
`changed` and optional `pullRequestURL`, `pullRequestNumber`, `pullRequestState`.
The branch includes a digest of namespace/name/UID and a positive attempt number;
display names alone cannot identify work. Inspection verifies branch identity and
base ancestry. Dirty tracked/untracked work or a committed diff counts as changes;
a validated unchanged snapshot is distinct from missing result evidence.

In `Agent` mode the agent manages commits/pushes/PR creation. If an explicit base
branch and controller GitHub read credential are configured, the controller
discovers PRs through GitHub and validates exactly one open or merged PR against
both repository identities, work branch, current head SHA and PR destination branch.
Agent-printed URLs are not evidence, closed-unmerged PRs are not accepted, and forks
are not this workflow. The destination's current SHA is not required to equal the
Task's pinned source SHA: that branch may advance after source preparation.

`Trusted` mode streams the quiesced tree (excluding `.git`) to an operator-configured
HTTPS helper outside the workspace. It rebuilds metadata in private scratch, fetches
the pinned source, stages/commits changes, pushes without force and creates/verifies
a PR only when required. It never imports workspace Git config/hooks or executes
archive files. GitHub credentials are helper-only; the controller/helper capability
is also absent from workspaces. Archive links/special files and unsafe paths are
rejected. Durable `TrustedCompletionCommitted` intent precedes external effects;
restart without a durable validated result fails `CompletionUncertain`, not replay.
Even a transport/operation failure can leave a remote branch or PR: review remote
state before creating another Task.

The optional interaction listener is disabled in the core deployment. Local editor
actions require neither this listener nor its credentials. Server-side
namespace-scoped bridge credentials authorize bounded Task capture and literal input.
Output sanitization removes terminal/bidi controls, not arbitrary secrets. Neither
operation stores terminal history/messages in etcd. The bridge's server-side
consumer is the v0.6 MCP server, which holds only a bridge capability. Deployment
keys, TLS/CA trust and exact allowlists are in [installation](/v1.12/operations/installation/).



## Decision records

- [ADR 0001: Declarative Runtime, Agent and immutable Task](/v1.12/architecture/adr-0001-runtime-task-contract/)
- [ADR 0002: Environments, typed parameters and generated configuration](/v1.12/architecture/adr-0002-environment-parameters-files/)
- [ADR 0003: Generic artifacts, target policy and Runtime-neutral MCP](/v1.12/architecture/adr-0003-artifacts-and-mcp/)
- [ADR 0004: Dynamic namespace enrollment and privilege-separated bootstrap](/v1.12/architecture/adr-0004-cluster-namespace-enrollment/)
- [ADR 0005: Native repository devfile bootstrap](/v1.12/architecture/adr-0005-native-repository-devfile-bootstrap/)

The older ADRs explain historical choices; read their release notes and current operational pages before treating old alternatives or permissions as installation instructions.

## Release scope

Product v1.12.0, commit `348c649851c2daddeed1f0b3484e7d493c072152`. Implementation and recorded validation are distinct; a procedure is not a claim that it was executed on every platform.
