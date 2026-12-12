---
title: "Task operations"
description: "Observe, attach, complete, cancel and recover finite coding tasks safely."
---

For the terminal workflow, [start a Task and retrieve its changes with autocodectl](/v1.12/operations/task-cli/). This page covers the underlying lifecycle, editor takeover, Kubernetes commands and optional authenticated interaction. Check [platform evidence](/v1.12/operations/platforms/) for validation boundaries.
Provision identity, model configuration and credentials using
[installation](/v1.12/operations/installation/) **before** applying a Task.

For persistent experimentation rather than finite Task execution, use the
[Workspace operations guide](/v1.12/concepts/persistent-workspaces/); browser
disconnect is not a stop operation.

The optional [Mission Control dashboard](/v1.12/operations/mission-control/) uses your Kubernetes permissions. Program activity is advisory, not a completion signal.

## Observe current state

Set `WORKSPACE_NAMESPACE` to the managed namespace and `TASK` to the actual Task name.
The samples use `hello-world`:

```sh
: "${WORKSPACE_NAMESPACE:?Set the managed namespace}"
TASK=hello-world
kubectl get autocodetask "$TASK" -n "$WORKSPACE_NAMESPACE" -o wide
kubectl get autocodetask "$TASK" -n "$WORKSPACE_NAMESPACE" \
  -o jsonpath='{.status.phase}{"\n"}{range .status.conditions[*]}{.type}{": "}{.reason}{" : "}{.message}{"\n"}{end}'
```

The normal phases are `Pending → Starting → Running → Succeeded | Failed | Cancelled`.
Missing Agent/Runtime/Environment references leave a Task Pending
(`AgentNotFound`, `RuntimeNotFound`, `EnvironmentNotFound`), as do missing or
unusable artifact and MCP inputs (`ArtifactSourceNotFound`, `MCPServerNotFound`,
`ConfigMapUnavailable`, `SecretUnavailable`, including Secrets not labeled
`autocode.k8s-autocode.dev/materialize=true`); these are retried every minute.
Workspace/container startup leaves it Starting. Configuration is validated before
any workspace is created and fails the Task with one of these reasons:

| Reason | Fix |
| --- | --- |
| `InvalidParameters` | Unknown, missing required, mistyped or out-of-enum parameter; the message names it |
| `ConfigRenderFailed` | A generated file's path, content, name or mode is invalid or references an unset placeholder |
| `InvalidLaunchTemplate`, `InvalidBootstrapTemplate`, `InvalidEnvironmentTemplate` | Unknown or unset placeholder, or a disallowed environment name |
| `EnvironmentConflict` | Environment and Runtime set one variable to different values |
| `ToolUnresolvable` | A registry tool does not resolve to exactly one entry, is requested with two tags, or overlaps another tool's `/injected-tools` paths |
| `ArtifactTargetRejected` | An artifact target is outside `/home/user`/`/projects`, touches a reserved path, or a Git path escapes its repository |
| `ArtifactTargetConflict` | Two artifacts, or an artifact and a generated file, have equal or nested targets |
| Native devfile/clone/bootstrap failures | See [repository devfile diagnostics](/v1.12/concepts/repository-devfiles/#diagnose-bootstrap-failures); project-clone exit zero alone is not success |

Before launch, `ArtifactUnavailable` (an OCI download or payload failure) and
`ArtifactMaterializationFailed` (a workspace-side failure such as a symbolic-link
escape, an unreachable Git repository or a missing repository path) fail the Task.
Other provisioning/bootstrap errors (including generated-file write failures) fail
with actionable Conditions. Terminal phases are final; removing annotations or
changing Agent/Runtime/Environment does not restart a terminal Task. Task spec is
immutable: a changed request needs a new Task.

For OMP/Codex, inspect the installed registry entry before changing a Runtime:
`oh-my-pi/omp` uses `init`, `openai/codex` uses `bundle`, and the requested tag must
match exactly. Use provider-documented merge tooling to install missing entries,
preserving the administrator's existing registry and tagged-digest images. Never
repair a missing tool by downloading a CLI in bootstrap or replacing the registry.
Autocode injects these entries into generated DevWorkspaces directly; dashboard
selection is not evidence of generated-workspace injection. After injection, verify
the actual binary executes on that editor/architecture and that native login,
model protocol and sandbox work. A provider image release is not live validation.

Codex login/configuration is private native state, not generated configuration.
Keep it under the intended user's persistent home (or reviewed `CODEX_HOME`), with
owner-only permissions. Restart persistence applies to the same workspace; new Tasks
normally get new homes and do not inherit login. To opt specific private workspace
identities into sharing one login, see [credential synchronization](/v1.12/guides/credential-sync/).
See [Runtime authoring](/v1.12/guides/runtime-authoring/#codex-authentication-and-storage-boundaries).
If `workspace-write` cannot run under restricted workspace security, report the
incompatibility; never silently substitute full-access mode or grant pod privileges.

Status contains the workspace name/ID/URL, runtime container, selected pod name/UID,
task-owned tmux session, exit code when observed, execution timestamps/deadline,
completion-strategy/policy snapshots, effective non-secret `parameters`, materialized
`artifacts` (target, `Installed`/`Skipped`, resolved Git commit or OCI digest, and the
payload sha256 for non-Secret sources), bounded `result` and current Conditions.
`result` contains `baseCommit`, `baseBranch`, task work `branch`, `headCommit`,
`dirty`, `changed` and optional verified `pullRequestURL`, `pullRequestNumber`,
`pullRequestState` (`open` or `merged`). Nonempty inspected base/branch/head identify
result evidence; `changed:false` alone is not proof that inspection succeeded.
`observedGeneration` identifies the reconciled API generation. Status is not a
terminal log or event-history stream, and never contains generated file content
or Secret values.
Treat status URLs, parameters and terminal output as deployment-sensitive when
sharing reports.

Timeout resolves from Task `timeout`, Agent `defaultTimeout`, then the controller's
`30m` fallback. The execution clock starts immediately before source preparation,
bootstrap, file generation and launch, **not** while provisioning the workspace. Each
bootstrap command is also bounded to at most 120 seconds (and the remaining execution
deadline).
A deadline produces Failed/Timeout and stops the matching task session when reachable;
it is not a success or a guaranteed cleanup of all agent-created background jobs.

## Completion and cancellation

If you need a local copy of changes from a Manual Task, [review and fetch the patch](/v1.12/operations/task-cli/#retrieve-before-completion) **before** attesting. `autocodectl task complete NAME --uid UID` requests attestation; watch the result. A retained workspace is not a guarantee of an accessible running session.

Runtime `ProcessExit` supplies completion evidence only for an observed exit 0;
nonzero exit fails. `Manual` requires authorized attestation while the agent is
still live; exit before attestation fails even at 0. Neither mechanism alone means
Task success. The controller checkpoints evidence, stops a live task session,
inspects the quiesced Git result and evaluates the Task's policy:

```sh
kubectl annotate autocodetask "$TASK" -n "$WORKSPACE_NAMESPACE" \
  autocode.k8s-autocode.dev/complete=true --overwrite
```

Do not pre-set manual completion as a launch shortcut. Verify the work before
attesting. `complete=true` has no success effect for `ProcessExit`.

The default policy is `changes: Required`, `pullRequest: Optional`, `gitMode: Agent`.
Required changes can be a committed diff or dirty tracked/untracked work; a
no-change result fails `ChangesRequired`. Use `changes: Optional` deliberately for
read-only/no-change requests. Passing policy records Succeeded/
`CompletionPolicySatisfied`, not independent correctness, tests or code review.

DWO first clones and bootstraps the requested revision's root devfile. Autocode
validates that native checkout and creates a task/attempt-specific
`autocode/.../attempt-N` branch, pinning its commit as `baseCommit` and in a Git base
ref. It does not perform a second clone, fetch or reset.
Keep the agent on that work branch with the base as an ancestor; switching branches
or rewriting its identity fails result inspection. Prefer a commit SHA for the
request. `source.baseBranch` names the PR destination, **not** the checkout revision:
it is required for `pullRequest: Required` or `gitMode: Trusted`, and may advance
without invalidating the pinned source SHA.

In `Agent` mode the agent is responsible for commit/push/PR creation. PR discovery
needs an explicit base branch, a supported credential-free GitHub repository and
the controller-only `--github-token-file` read credential. Required PR evidence
must identify exactly one canonical open or merged PR matching both repositories,
task work branch, current head SHA and destination branch. Printed PR URLs, forks
and closed-unmerged PRs are not accepted. A required PR with uncommitted work fails
`PullRequestResultMismatch`; missing verified evidence fails `PullRequestRequired`.
Configured discovery errors fail `PullRequestValidationFailed`, even for an
optional PR. See [MCP and interaction deployment](/v1.12/guides/mcp/)
for credential and deployment boundaries.

In `Trusted` mode the agent only edits the tree. After quiescing, the controller
streams a bounded archive without `.git` to the isolated helper, which reconstructs
Git metadata, commits/pushes without force and creates/verifies a PR when required.
Its returned head can differ from workspace HEAD because the commit happens outside
the workspace. `pullRequest: Optional` does not ask the helper to create a PR.
Links/special files and oversized trees are unsupported by this mode.

Trusted completion persists `TrustedCompletionCommitted` before external effects.
A restart with that checkpoint and no durable validated result fails
`CompletionUncertain`; it must not replay the push/PR operation. `CompletionFailed`
after transport or helper failure can also leave remote effects. Inspect the remote
work branch and PR before deciding on a new Task, including when saving the result
checkpoint failed. Do not infer that Failed means nothing was pushed. Task cleanup
does not delete remote branches or PRs.

Cancellation is a metadata annotation, not a spec patch or a detach command:

```sh
kubectl annotate autocodetask "$TASK" -n "$WORKSPACE_NAMESPACE" \
  autocode.k8s-autocode.dev/cancel=true --overwrite
```

Cancellation stops the matching task-owned tmux session and records Cancelled. The
controller does not act on these annotations after terminal status. Namespace RBAC
must authorize the metadata mutation; it is not a separate controller HTTP endpoint.

## Request cancellation from the terminal

With the matching CLI and permission to get and patch Tasks, run:

```sh
autocodectl task cancel hello-world --context dev -n team
```

A full generated `ac-<UID>` also works and may require list permission. The CLI checks identity and resource version before setting the cancellation annotation. The request is asynchronous. Repeating it on a nonterminal Task is safe; terminal and deleting Tasks are rejected. Inspect the Task phase and retention policy before assuming the workspace is gone. Closing the terminal only detaches a client.

## Native terminal access

The public Homebrew tap serves macOS and Linux (arm64 or amd64). The archives
stay in the **private** GitHub release: you need read access to repository
contents. Sign in with `gh auth login` using an authorized account. Give
Homebrew's downloader a temporary credential scoped to `api.github.com`:

```sh
(
  set -eu
  umask 077
  dir=$(mktemp -d)
  trap 'rm -rf -- "$dir"' EXIT
  printf 'machine api.github.com login x-access-token password ' > "$dir/netrc"
  gh auth token --hostname github.com >> "$dir/netrc"
  printf 'netrc-file = "%s/netrc"\nnetrc-optional\n' "$dir" > "$dir/curlrc"
  HOMEBREW_CURLRC="$dir/curlrc" brew install k8s-autocode/tap/autocodectl
)
```

For an upgrade, run `brew update` and use `brew upgrade k8s-autocode/tap/autocodectl`
in place of `brew install` above. Do not enable shell tracing or share the
credential files. The formula verifies the archive SHA-256 before installation.
Alternatively, build with `make autocodectl` and put `.bin/autocodectl` on your
`PATH`, or install the CLI from a release containing the
`autocodectl_<tag>_<os>_<arch>.tar.gz` archive after checking `SHA256SUMS`.
Install `kubectl` or `oc` for attachment. Both lookup and exec use your
kubeconfig identity. No interaction service, token or editor is needed.

```sh
autocodectl workspace list --context dev -n team
autocodectl task list -A
autocodectl workspace attach -n team omp-playground
autocodectl task attach -n team --readonly hello-world
```

Without `--context` or `-n`, the current kubeconfig context and its namespace
apply. `-A` lists across namespaces when authorized; attach always uses one
namespace. Lists include stopped Workspaces and finished Tasks, for example:

```text
NAME            PHASE    AGENT  AGE
omp-playground  Running  omp    2d
sandbox         Stopped  codex  1h
```

Attach accepts the exact owner name or its generated DevWorkspace name (`acw-`
for a Workspace, `ac-` for a Task, followed by its full UID). A stopped owner,
replaced Pod or dead session is not an invitation to start another one. To
leave just your client, press **Ctrl-b**, release, then **d**. `--readonly`
restricts this tmux client, not the user's Kubernetes permissions: `pods/exec`
permits arbitrary commands, so grant it only to trusted users.

Minimum RBAC in the target namespace: `list` the requested owner kind for
discovery; `get` that kind for attach (also `list` for generated IDs); `get`
DevWorkspaces and DWO metadata ConfigMaps; `get,list` Pods; authorize `pods/exec`
for the local client's transport (`create` for POST, `get` for GET). No Secret,
Namespace, controller impersonation or write access to owners is needed.
`-A` requires cross-namespace list authorization for that owner kind. No Role or
RoleBinding is installed by the CLI. Kubernetes has no UID precondition on
`pods/exec`; target checks reject observed replacements but cannot make the final
read and exec atomic.

### Native attach smoke test

Run this procedure independently on OpenShift Dev Spaces and upstream Eclipse
Che; native CLI validation on each is pending until exercised on that platform.
On disposable Kind, both CLI resource kinds were exercised with real API reads,
Pod exec and concurrent tmux PTYs against synthetic DevWorkspace metadata. Name
and generated-ID attaches reached the same session and detaching one client
preserved the other. This does not certify Che or Dev Spaces.

1. List an enrolled namespace with a running shell-only Workspace, a stopped
   Workspace, a running Task and a finished Task. Verify phases and run `-A`
   once as a user allowed to list across namespaces.
2. Attach by owner name and, from another terminal, by generated DevWorkspace
   name. Check both reach the same shell or agent for each running kind. Resize
   the terminal and verify a full-screen application follows the new size.
3. In a personal namespace, attach the editor to the same session. Detach the
   native client and verify the editor and second client remain connected.
   Reattach with `--readonly` and verify normal input cannot change the shell.
4. Verify stopped/finished resources and a user without Pod exec permissions
   cannot attach; the attempt must not alter lifecycle. Never grant broader
   access just to make the check pass.

## Attach through the editor

For personal namespaces, open `.status.workspace.url` as the actual Namespace's
Che user and trust only the approved repository. Shared/headless namespaces do not
advertise a Che browser URL: authorized team members use namespace-scoped Kubernetes
terminal/exec access and the checked manual attach path below, or the authenticated
interaction service. Shared Che browser editing is not validated.
The source controller automatically delivers the
[0.7.1 extension](/v1.12/operations/tasks/#attach-through-the-editor) from its namespace-scoped
`autocode-editor` ConfigMap through
`/etc/autocode-editor/autocode-takeover.vsix` and Che-Code `DEFAULT_EXTENSIONS`.
Fresh editor profiles require no manual VSIX install, editor token or controller HTTPS setup.
Existing trusted Che terminal/exec access authorizes these local actions. Strict
owner-kind/UID and live-pane checks do not attest Kubernetes current ownership or
lifecycle phase. External MCP bridge authentication remains separate; keep bridge,
helper and controller credentials out of the workspace.

Upgrading the controller does not restart running agents to change their editor.
For an existing Workspace, a controlled stop/start adds the managed extension
defaults to its existing DevWorkspace before starting it. Keep its persistent
storage; do not delete and recreate the Workspace to apply this editor update.
An existing editor profile can retain an older installed extension even after the
mounted VSIX changes. To update its branding and package, run **Extensions: Install
from VSIX...**, select `/etc/autocode-editor/autocode-takeover.vsix`, and reload the
editor when prompted. This does not require deleting workspace data.

Click **Attach to agent** to open/focus the dedicated native PTY for the existing
session; repeated clicks reuse it and never launch another agent. **Detach from
agent** releases only this editor's exact tmux client PID/TTY, leaving other clients
and the agent running, and returns that terminal to a shell. Keep unrelated shell
work in another terminal: reattachment closes this dedicated takeover shell.
Closing the terminal likewise closes only its client.

The predefined Devfile tasks `autocode-attach` / `autocode-detach` use the same
extension bridge. `autocode-detach-all` and **Autocode: Detach ALL clients
(session-wide)** are explicitly confirmed all-client fallback, not normal release.
Without the installed/trusted extension bridge these tasks fail; use the checked
manual tmux fallback below rather than guessing a session. Detaching is neither
completion nor cancellation.

For tmux keyboard detach: press **Ctrl-b**, release both keys, then press **d**.
Do not use Ctrl-D, Ctrl-C, `exit`, `kill-session`, or a browser shortcut as a presumed
safe detach: those can reach/stop the agent instead. Inspect the actual terminal
behavior if the browser intercepts the prefix.

## Kubernetes terminal fallback

Capture the recorded target and verify that the pod UID still matches before exec:

```sh
POD=$(kubectl get autocodetask "$TASK" -n "$WORKSPACE_NAMESPACE" -o jsonpath='{.status.workspace.podName}')
POD_UID=$(kubectl get autocodetask "$TASK" -n "$WORKSPACE_NAMESPACE" -o jsonpath='{.status.workspace.podUID}')
CONTAINER=$(kubectl get autocodetask "$TASK" -n "$WORKSPACE_NAMESPACE" -o jsonpath='{.status.workspace.container}')
SESSION=$(kubectl get autocodetask "$TASK" -n "$WORKSPACE_NAMESPACE" -o jsonpath='{.status.session.name}')
: "${POD:?Task has no recorded pod}"
: "${POD_UID:?Task has no recorded pod UID}"
: "${CONTAINER:?Task has no recorded runtime container}"
: "${SESSION:?Task has no committed session}"
CURRENT_UID=$(kubectl get pod "$POD" -n "$WORKSPACE_NAMESPACE" -o jsonpath='{.metadata.uid}')
test "$CURRENT_UID" = "$POD_UID" || { printf '%s\n' 'Pod changed; do not attach to a replacement'; exit 1; }
kubectl exec -it -n "$WORKSPACE_NAMESPACE" "$POD" -c "$CONTAINER" -- \
  sh -c 'export PATH="/injected-tools/bin:$HOME/.local/bin:$PATH"; exec tmux -L "$1" attach-session -t "$1:agent"' sh "$SESSION"
```

Human commands cannot make the get/exec sequence atomic; stop if identity changes.
The controller executor additionally rechecks workspace/pod ownership before each
operation. Never choose the first pod from an ambiguous list or attach to a guessed
most-recent agent session.

From a **second terminal**, using the same checked target variables, detach all
clients of **this task only**:

```sh
kubectl exec -n "$WORKSPACE_NAMESPACE" "$POD" -c "$CONTAINER" -- \
  sh -c 'export PATH="/injected-tools/bin:$HOME/.local/bin:$PATH"; exec tmux -L "$1" detach-client -s "$1"' sh "$SESSION"
```

For a client-specific detach, list TTYs and select the intended client explicitly:

```sh
kubectl exec -n "$WORKSPACE_NAMESPACE" "$POD" -c "$CONTAINER" -- \
  sh -c 'export PATH="/injected-tools/bin:$HOME/.local/bin:$PATH"; exec tmux -L "$1" list-clients -t "$1" -F "#{client_tty}"' sh "$SESSION"
: "${CLIENT_TTY:?Set the exact TTY from the client list}"
kubectl exec -n "$WORKSPACE_NAMESPACE" "$POD" -c "$CONTAINER" -- \
  sh -c 'export PATH="/injected-tools/bin:$HOME/.local/bin:$PATH"; exec tmux -L "$1" detach-client -t "$2"' sh "$SESSION" "$CLIENT_TTY"
```

For a bounded diagnostic capture (may contain sensitive data):

```sh
kubectl exec -n "$WORKSPACE_NAMESPACE" "$POD" -c "$CONTAINER" -- \
  sh -c 'export PATH="/injected-tools/bin:$HOME/.local/bin:$PATH"; exec tmux -L "$1" capture-pane -p -S -100 -t "$1:agent.0"' sh "$SESSION"
```

The executor supports literal text plus Enter, bounded capture, PTY attach,
client-specific/session-wide detach and stop. The optional HTTP interaction API
exposes bounded bridge output/message operations for external consumers; it is
not a general exec/patch API or a public control CLI. A headless
CLI such as sample `opencode run` is not necessarily an interactive TUI:
attachment observes output, but sending text does not create provider-specific
intervention capabilities.

## Bounded interaction API

Local editor actions do not call a controller session endpoint or use an editor
capability. Their authorization is trusted Che terminal/exec access; local
liveness checks do not attest Kubernetes ownership or lifecycle status.

A server-side namespace-scoped **bridge** capability can call
`POST /interaction/output` with JSON `{namespace,name,taskUID,lines}`, or
`POST /interaction/message` with `{namespace,name,taskUID,message}`. The first
returns `{output}` for 1–200 requested lines capped at 32 KiB UTF-8; the second
returns `{accepted:true}` and sends up to 8 KiB nonblank literal UTF-8 followed by
Enter. Controls/bidi sequences are rejected in input. Output strips terminal and
bidi controls, **not arbitrary secrets**. Treat captured text as sensitive.

The bridge token authenticates only the calling service. Every remote interaction
also supplies `X-Autocode-User-Token` with the actual caller's Kubernetes bearer
token. Live TokenReview and SubjectAccessReviews require task-name `get` and
`create pods/exec` for the verified target Pod before any exec, including inspection.
Named-Pod RBAC is supported. Namespace capability entries reload after projected
credential-file updates; no operator restart is required to add a tenant.

Both operations re-resolve task/workspace/pod/session ownership; recreating a Task
at the same name cannot inherit the old UID's capability. HTTPS, exact Host/origin
policy, 64 KiB request bodies, 32 concurrent requests and a 10-second controller
request timeout bound access. No terminal history, messages or output are stored
in Task status or etcd, and no arbitrary exec, raw patch or Secret-read operation
exists. The MCP server is a bridge consumer ([MCP service](/v1.12/guides/mcp/)). See the
[interaction service guide](/v1.12/operations/optional-services/)
for credentials, TLS and deployment.

## Restart, loss and explicit recovery

A controller restart rediscovers a committed task session in the recorded pod and
observes its actual process/exit state; it does not relaunch. Launch intent is persisted
before starting tmux. If launch transport is uncertain, reconciliation inspects the
committed session. An absent committed session fails visibly instead of replaying.
This conservative boundary can fail a Task after a crash before launch actually
occurred; it is not an exactly-once agent/tool execution guarantee.

A stopped/restarting workspace is observed within the original execution deadline.
A deleted workspace fails as `WorkspaceLost`. A lost session on the same pod fails as
`SessionLost`: an orphaned native process might still exist, so it is not replayed.
Pod replacement may resume only a recorded native session under a Runtime `recovery`
declaration, after the previous pod is confirmed gone/terminated and no task tmux
session exists on the replacement. Persistent files survive according to platform
storage, but processes, tmux, in-flight requests and terminal clients do not.
Mount changes, Che profile injection, node disruptions and manual workspace stop/start
can all replace a pod.

Persistence depends on the CLI's actual data paths, not merely a persistent home
mount. The evaluated registry OpenCode wrapper defaults its XDG directories to
`/tmp/opencode-home`; those files disappear with the pod. Configure the Runtime's
XDG directory environment explicitly under the persistent home (for example
`$(task.stateDir)/opencode`) when native OpenCode metadata must survive. Generated
Runtime/Environment files are already written under the persistent home. This does
not preserve tmux. Automatic native resume requires an explicit declaration.

Agent CLIs share the editor's runtime container and its memory limit. During v0.2
validation the evaluated editor's 1Gi limit OOM-killed the container shortly after
OMP launched; the controller correctly failed the Task as `WorkspaceLost` without
replay. Set `editorResources` on the Environment (the sample uses a 4Gi limit) for
memory-hungry CLIs, within namespace quota.

Runtime `recovery.identity` must print exactly one task-owned non-secret native
identifier/path; the controller records it while the initial process is live.
`recovery.check` validates that state on the replacement pod and `recovery.resume`
uses `$(task.nativeSession)`, never a most-recent-session heuristic or original prompt.
The declaration is snapshotted before launch; changing a Runtime cannot change it.
`maxAttempts` bounds pod-replacement resumes. Resume intent is persisted before exec.
Uncertain transport is inspected without repeating resume on the same pod. Missing,
ambiguous or incompatible native state fails visibly. This is not exactly-once tool
execution; inspect partial changes and side effects before choosing recovery policy.

## Retention and cleanup

`workspaceRetention: Always` (default) preserves a stopped terminal workspace;
`OnFailure` preserves Failed/Cancelled workspaces and deletes successful ones;
`Never` deletes all terminal workspaces. `workspaceTTLSeconds` deletes a retained
workspace after its persisted finish time. `ttlSecondsAfterFinished` deletes the Task
after its finish time; its finalizer still applies retention. Deleting an active Task
stops its session and retains/deletes according to the same policy. Cleanup checks Task
ownership and object UID; it cannot delete an unrelated workspace.

```sh
kubectl delete autocodetask "$TASK" -n "$WORKSPACE_NAMESPACE"
```

Deletion uses a finalizer; if cleanup fails, inspect controller errors/Conditions and
fix authorization or target availability. Do not remove the finalizer to hide failure.
Retained workspaces are stopped while their Task remains their owner; Task deletion
removes only the matching owner reference. Workspace deletion is not a claim that
every PVC, snapshot, remote branch or provider-side session is erased: follow the
platform's storage/data retention policy. Inspect retained volumes before manual
cleanup. Do not delete the managed namespace or unrelated user resources.

With runtime events enabled, terminal cleanup/deletion first erases the bearer in
the Task-owned `ac-events-<Task UID>` Secret. Its replay-fence tombstone remains
until Task-owner garbage collection, even if the workspace is retained. A failed
Secret update blocks terminal finalization: restore controller Secret get/update
access rather than deleting the Secret, relabeling it materializable, or removing
the Task finalizer. Input ConfigMaps/Secrets, namespace ownership/configuration and
helper credentials are never Task cleanup targets.

Before deleting a controller installation, stop new submissions, finish or cancel
all Tasks and let their finalizers complete under the existing controller/RBAC.
Export requests and inspect retained workspace/PVC and remote Git/provider data.
Do not delete CRDs as an uninstall/upgrade shortcut: deleting a CRD deletes its
objects and can bypass the intended recoverable controller cleanup path. Refer to
the [versioned API upgrade procedure](/v1.12/operations/upgrades/).

Retained workspaces can exhaust a shared per-user PVC even when their Tasks have
failed or their pods have stopped. Insufficient free space can prevent injector
containers from creating their volume subdirectories. Check both PVC capacity
and filesystem free space before attributing a workspace-start timeout to the agent
or scheduler. Expansion requires a supporting StorageClass; otherwise follow the
platform's reviewed retention/cleanup procedure rather than deleting unrelated data.

When the last workspace of a per-user claim is deleted, the DevWorkspace Operator
deletes the shared claim after its cleanup Jobs. Leftover *completed* cleanup pods
still reference the claim and keep it `Terminating`; new workspaces then fail with
`Shared PVC is in terminating state`. Inspect `kubectl describe pvc` "Used By" and
remove only those completed cleanup pods of deleted workspaces.

## Queue, startup and retries

`--concurrency=1` is the default. Admission sorts runnable Tasks by priority descending,
creation time ascending and immutable UID ascending. Starting and Running reservations
both consume slots, persisted in `status.admittedAt` before provisioning. Queue time
does not consume `startupTimeout` (default `10m`); admitted workspace/bootstrap/agent
startup does. Execution time remains bounded by Task/Agent timeout. Dependency-blocked
Tasks wait without a slot; invalid configuration fails before creating a workspace.
Leader election is mandatory; the controller discovers enrolled namespaces cluster-wide. Do not start a competing controller installation for each namespace.

`retryPolicy.maxRetries` (0–10) allows fresh **pre-launch** attempts for provisioning,
startup, target or bootstrap failures, with `backoffSeconds` (default 10).
`status.retryCount`, `retryAt` and `lastFailureReason` survive restart. Artifacts/config
failures and any committed agent launch are not fresh-goal retries. Native resume is a
different bounded mechanism and never resets the original execution deadline.

## Metrics and Events

The deployment exposes `/metrics` on the `k8s-autocode-metrics` Service port 8080.
The ingress NetworkPolicy permits monitoring namespaces labeled
`autocode.k8s-autocode.dev/monitoring=true`; keep metrics cluster-internal.
`autocode_tasks{namespace,phase}`, `autocode_queue_depth{namespace}` (including
dependency-blocked Tasks) and `autocode_active_tasks{namespace}` are collected from
current CRs, not process-local counters.
Histograms `autocode_task_duration_seconds` and `autocode_workspace_startup_seconds`
track execution and admission-to-first-live-agent time. Counters
`autocode_task_failures_total{reason}`, `autocode_task_retries_total` and
`autocode_native_recoveries_total` are best-effort operational signals, not durable
accounting across controller restarts.

Dashboard queries: `autocode_queue_depth`, `autocode_active_tasks`,
`sum(rate(autocode_task_failures_total[5m]))`, and
`histogram_quantile(0.95, sum(rate(autocode_workspace_startup_seconds_bucket[5m])) by (le))`.
Lifecycle Events contain only phase and stable reason, never prompts, generated content,
remote stderr or terminal history. Use `kubectl get events` in the managed namespace.

## Release scope

Product v1.12.0, commit `348c649851c2daddeed1f0b3484e7d493c072152`. Implementation and recorded validation are distinct; a procedure is not a claim that it was executed on every platform.
