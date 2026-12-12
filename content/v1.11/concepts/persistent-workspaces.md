---
title: "Persistent interactive Workspaces"
description: "Create, attach, stop and delete human-led workspaces without confusing them with finite Tasks."
---

The resource requires product v1.3.0 or later. Install the controller and CRDs from
the same release. Product v1.3.2 automatically delivers editor extension
0.7.0 to fresh managed Che-Code workspaces. Existing Workspaces with committed
sessions require v1.3.3 or later for delivery on a controlled stop/start.
See [installation](/v1.11/operations/installation/).

`AutocodeWorkspace` (`acw`) declares a fully configured, persistent experimentation
environment in the managed namespace. It uses the same Agent → Runtime → optional
Environment chain as a Task, including the installed Che editor, registry tools,
bootstrap, generated files, artifacts, MCP configuration and browser-user policy.
It is not a reusable execution target for Tasks.

Repository devfiles are optional from v1.6.1. Native DWO bootstrap applies a usable
root `devfile.yaml` or `.devfile.yaml`; its no-usable-devfile result automatically
selects the installed platform defaults. The editor/tools remain an Autocode
contribution on either path. See [repository devfiles](/v1.11/concepts/repository-devfiles/),
including the empty/unreadable-file fallback policy. No setup, ready session or
terminal attach is permitted against the initial bootstrap Pod.

| Boundary | `AutocodeTask` | `AutocodeWorkspace` |
| --- | --- | --- |
| Purpose | Scheduled, finite coding request | Human-led interactive experimentation |
| DevWorkspace/session identity | `ac-<Task UID>` | `acw-<Workspace UID>` |
| Git after preparation | Task work branch and result policy | User-owned checkout; no Task branch or result checks |
| Lifetime | Task startup/execution deadlines and completion | Explicit desired `Running` or `Stopped`; no Task timeout/TTL |
| Admission | Consumes a Task slot while admitted | No Task admission or concurrency reservation |

Tasks require instructions. A Workspace can start in three ways:

| Request | What starts in tmux |
| --- | --- |
| No instructions and no launch mode, or explicit `Shell` without instructions | A prepared Bash shell |
| Nonempty instructions, with launch mode omitted or `Agent` | The managed Runtime with the initial prompt |
| `spec.launchMode: Agent` without instructions | The managed Runtime interactively, without a prompt or Agent prefix |

An explicit shell cannot receive instructions. Check the [Runtime launch arguments](/v1.11/guides/runtime-authoring/#interactive-agent-launch) before using promptless startup. A goal-mode or one-shot command requiring a prompt is not suitable.

Three Workspaces may run alongside one admitted Task with `--concurrency=1`.
Kubernetes requests, limits, quotas and platform policy still govern resource
consumption. No Task `workspaceRef`, current-workspace execution action or MCP
redirect exists; every Task creates its own isolated Task-owned DevWorkspace.

## Create and connect

Provision the platform, restricted workspace configuration, intended browser user,
private model authentication and any required Git credentials as described in
[installation](/v1.11/operations/installation/). Install the exact registry provider/tag
selected by the existing Runtime first. The [example](/examples/v1.11/workspace.yaml)
uses the existing `codex-coder` Agent from [agent.yaml](/examples/v1.11/agent.yaml).
Download the example as `workspace.yaml`. Choose your repository, revision and enrolled namespace before creating the resource:

```sh
: "${WORKSPACE_NAMESPACE:?Set the enrolled namespace}"
kubectl apply -n "$WORKSPACE_NAMESPACE" -f workspace.yaml
kubectl get acw codex-playground -n "$WORKSPACE_NAMESPACE" -o wide
kubectl get acw codex-playground -n "$WORKSPACE_NAMESPACE" \
  -o jsonpath='{.status.workspace.url}{"\n"}{range .status.conditions[*]}{.type}{": "}{.reason}{" : "}{.message}{"\n"}{end}'
```

The example deliberately omits instructions. Attach to its shell and choose when
to start a tool yourself. Both modes still prepare Runtime/Environment registry
tools, bootstrap, generated files, artifacts and MCP configuration. Shell mode
does not execute Runtime launch or native recovery identity/check/resume commands.
It runs `bash --noprofile --norc -i`, bypassing profile and rc startup files to avoid
implicitly starting programs. Bootstrap is still trusted setup code; do not use it
to launch an agent implicitly.

Manually typed tool commands do not inherit the Runtime's launch arguments.
Supply any needed native profile/configuration options yourself; generated files
are present, but no automatic launcher or command wrapper is installed.

The Agent and its Runtime/Environment references resolve in the Workspace's
namespace. Typed parameter precedence is Runtime defaults → Agent values →
Workspace overrides. Agent `defaultTimeout` and Runtime completion strategy do not
create a persistent Workspace deadline or completion contract. Configuration and
browser access are checked before launch; a missing reference or repairable
configuration failure is retried rather than becoming a terminal Task result.
Version referenced configuration deliberately; it is not dynamically switched
under an already committed session.

Optional [`spec.serviceAccount`](/v1.11/concepts/service-accounts/) selects an approved identity.
Its account annotations and derived DWOC are reconciled independently, including
while stopped; this does not rerun artifact delivery, bootstrap or initial launch.

The controller delivers the [editor extension](/v1.11/operations/tasks/#attach-through-the-editor)
through its namespace-scoped `autocode-editor` ConfigMap, auto-mounted at
`/etc/autocode-editor/autocode-takeover.vsix` and included in the generated
Che-Code `DEFAULT_EXTENSIONS`. Fresh editor profiles need no manual VSIX install
or editor token; existing profiles may require an explicit
[extension update](/v1.11/operations/tasks/#attach-through-the-editor).
Grant workspace trust and use **Attach to agent** and **Detach from agent** in the
browser editor, authorized by existing Che workspace terminal/exec access.
Attach selects only the injected Workspace kind/UID's exact `acw-UID` session and
live pane; this local liveness check is not Kubernetes current-owner or lifecycle
status attestation. Detach validates this editor's client PID/TTY membership and
releases only that client. These actions work for both the managed shell and
managed agent, without relaunching either. Closing the browser or terminal leaves
the tmux session and programs running. Reopening the same live workspace reconnects
to that session; session-wide detach remains an explicitly confirmed fallback.

For a local terminal, use `autocodectl workspace list` and `autocodectl workspace
attach NAME`. The generated `acw-<full UID>` selects the same Workspace. A
shell-only Workspace opens its existing managed shell; attaching never starts a
stopped Workspace. See [native terminal access](/v1.11/operations/tasks/#native-terminal-access).

Use [workspace refresh](/v1.11/concepts/artifacts-and-mcp/#kubelet-delivery-and-refresh) to preview and update one pinned ImageVolume artifact in a detached managed shell. Restart does not reinstall artifacts.

## Switch a prepared shell to an interactive agent

This is a one-way change. Save work and detach. Review the current Runtime, its native recovery commands, and its compatibility with the prepared directory, environment and parameters. Do not promote the sample shell with an unmodified one-shot Runtime. Use a new Workspace if setup files or the checkout must change.

```sh
: "${WORKSPACE_NAMESPACE:?Set the enrolled namespace}" "${WORKSPACE:?Set the prepared shell name}"
kubectl patch acw "$WORKSPACE" -n "$WORKSPACE_NAMESPACE" --type=merge -p '{"spec":{"state":"Stopped"}}'
kubectl wait acw/"$WORKSPACE" -n "$WORKSPACE_NAMESPACE" --for=jsonpath='{.status.phase}'=Stopped --timeout=180s || exit 1
kubectl patch acw "$WORKSPACE" -n "$WORKSPACE_NAMESPACE" --type=merge -p '{"spec":{"launchMode":"Agent"}}' || exit 1
kubectl patch acw "$WORKSPACE" -n "$WORKSPACE_NAMESPACE" --type=merge -p '{"spec":{"state":"Running"}}'
kubectl wait acw/"$WORKSPACE" -n "$WORKSPACE_NAMESPACE" --for=condition=Ready --timeout=5m || exit 1
autocodectl workspace attach "$WORKSPACE" -n "$WORKSPACE_NAMESPACE"
```

The controller uses the current Runtime without replaying checkout, bootstrap or file installation. Detach with Ctrl-b, then d. While a managed Task or Workspace agent is live, the controller reports activity to Che machine-exec during session checks, even with no attached client. Check the Workspace's `IdleProtection` condition. This requires curl, a compatible loopback endpoint and a working controller with exec access. Shell-only sessions get no such protection. Explicit stops, deadlines, administrative limits and evictions still apply.

## Stop, restart and recovery

In addition to changing `spec.state`, you may promote a stopped shell to `Agent` while it stays stopped. Agent reference, source, instructions and typed
parameter overrides are immutable, including adding/removing overrides. Create a
new Workspace for a different request. Start/stop is explicit:

```sh
kubectl patch acw codex-playground -n "$WORKSPACE_NAMESPACE" --type=merge \
  -p '{"spec":{"state":"Stopped"}}'
kubectl wait acw/codex-playground -n "$WORKSPACE_NAMESPACE" \
  --for=jsonpath='{.status.phase}'=Stopped --timeout=180s
kubectl patch acw codex-playground -n "$WORKSPACE_NAMESPACE" --type=merge \
  -p '{"spec":{"state":"Running"}}'
```

Stop shuts down the managed session where possible and stops, but does not delete,
the owned DevWorkspace. Persistent home/projects storage and recorded native
identity remain. Initial source preparation is checkpointed; later user branches,
commits, uncommitted changes and remotes are not reset on controller retry or
restart. User-created configuration outside Autocode-managed session state remains
user-owned. DWO owns initial clone/bootstrap; Autocode does not create a second
checkout or reset the repository to repeat initialization.

Controller restart rediscovers a live session without relaunching it. In shell
mode, pod replacement or stop/start on a different pod recreates only the shell,
and only after the previous execution pod is confirmed gone or terminal.
Same-pod shell loss never starts a duplicate. Manually started programs are never
automatically resumed or replayed; attach and invoke the tool's native resume
command yourself if needed.

In either agent mode, pod replacement or stop/start resumes the managed
agent only when the Runtime declares compatible native recovery, the identity
was recorded, and the previous execution pod is confirmed gone or terminated.
The attempted recovery pod is persisted before execution, including uncertain exec
outcomes. Same-pod session loss never launches a duplicate agent or replays the
initial instructions. Missing native state, an exited agent, an unsupported
recovery Runtime or exhausted recovery bound is reported through Conditions;
repair the underlying state or create a new Workspace rather than expecting
automatic goal replay.

Existing Runtime `$(task.*)` placeholders and GoTemplate `.Task` fields describe
the current execution owner for both resource kinds. For a Workspace,
`$(task.stateDir)` is `/home/user/.local/state/k8s-autocode/acw-<UID>` and
`$(task.instructions)` is its initial context in agent mode and empty in shell
mode, regardless of the Agent instruction prefix. Existing placeholders remain
available in both modes. Generated-file location `Task` means
that owner's isolated state directory. No fake Task is created. Task-scoped
RuntimeEvents capabilities are not issued to Workspaces and optional telemetry
does not block their launch.

## Delete and storage boundaries

```sh
kubectl delete acw codex-playground -n "$WORKSPACE_NAMESPACE"
```

The finalizer validates exact Workspace ownership, stops the session, removes only
its isolated Autocode session/native/generated state, deletes its DevWorkspace and
waits for that object to disappear. A stopped workspace may start an editor pod
solely to access its volume for cleanup; the agent is not launched or resumed.
`StateCleanupPending` means platform/storage access or safe cleanup needs repair.
`DevWorkspaceFinalizationPending` means native DWO/garbage-collector finalization
is still running. The editor/tool contribution remains protected until the
DevWorkspace is completely gone, including with foreground deletion; it is then
collected before namespace cleanup permissions are removed. Do not remove
finalizers indiscriminately to bypass a native cleanup failure.
No unrelated DevWorkspace is adopted, stopped or deleted. Shared user HOME/projects,
credentials, platform-retained PVCs and backups are not broadly erased; their
retention remains a platform/storage policy, not an Autocode retention API.

See [platform evidence](/v1.11/contributing/development/#validation-records). API/controller fixtures are not a real Che UI; deployment-specific Workspace validation remains separate.

## Release scope

Product v1.11.0, commit `ab222644ea4f6f92e0294423cd51036deac3cb02`. Implementation and recorded validation are distinct; a procedure is not a claim that it was executed on every platform.
