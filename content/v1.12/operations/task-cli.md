---
title: "autocodectl: run a Task and retrieve changes"
description: "Install the CLI, submit a reviewed request, diagnose failures, save a Git patch and request manual completion."
---

Use `autocodectl` v1.12 to work from a terminal with your Kubernetes identity. You can bring changes back without giving the agent Git push access. For this workflow, choose a **Manual** Runtime and ask the agent to stop editing and wait for review. A ProcessExit Task can finish and lose its workspace before you fetch. Use the configured publication workflow instead if you need durable results after completion.

For a guided example with a known repository, [review an agent's patch](/v1.12/guides/review-changes/). To look up one command, start here:

| Goal | Commands |
| --- | --- |
| [Find existing work](/v1.12/guides/install-cli/#check-the-installation) | `task list`, `workspace list` |
| [Create a Task](#review-and-submit) | `task start --dry-run`, `task start` |
| [Check progress](#observe-one-task) | `task status`, `task watch`, `task attach` |
| [Bring changes home](#retrieve-before-completion) | `task diff`, `task fetch` |
| [Finish or stop](#request-completion-or-cancel) | `task complete`, `task cancel` |
| [Investigate a failure](#diagnose-a-failed-or-stuck-task) | `task diagnose` |
| [Use a persistent session](#workspace-commands) | `workspace attach`, `workspace refresh` |

## Install and select a namespace

Follow the [Homebrew and archive instructions](/v1.12/guides/install-cli/). The public tap does not grant access to private binaries. If you have no release access, obtain a checksum-verified archive from your administrator. Install `kubectl` or `oc` for attachment, retrieval and refresh. Check the installed version, context and namespace before creating anything:

```sh
autocodectl --version
autocodectl --help
autocodectl --context dev -n team task list
autocodectl --context dev -n team workspace list
```

Replace `dev`, `team` and `coder` throughout with your kubeconfig context, enrolled namespace and Agent. Use `--kubeconfig FILE` for an alternate configuration. Without overrides, the current kubeconfig context and namespace apply. Only list accepts `-A` or `--all-namespaces`. No command grants permissions or installs an Agent.

## Review and submit

Choose an enrolled namespace, an existing Agent and a commit already available from the remote. Check the Agent's Runtime, identity and repository permissions before trusting it with a checkout. The CLI uses your kubeconfig, not the controller's identity. It needs `get` on the Agent and Runtime, `create` on Tasks (including dry-run), and `get` on Tasks to verify an uncertain response. No Mission Control installation is needed.

From the corresponding checkout, set `REPOSITORY` to its credential-free HTTPS, SSH or Git URL. Put the instructions in `request.txt` outside the tracked changes you plan to review (nonblank UTF-8, no NUL, up to 1 MiB). Specify the expected edit and checks. For a manual handoff, tell the agent not to push or open a PR, and to leave its session running. For example:

```sh
: "${REPOSITORY:?Set the clone URL}"
revision=$(git rev-parse --verify 'HEAD^{commit}') || exit 1
set -- task start fix-parser --context dev -n team --agent coder \
  --repository "$REPOSITORY" --revision "$revision" \
  --instructions-file request.txt
autocodectl "$@" --dry-run
```

Review the server-defaulted JSON. It includes the instructions and parameter values. Do not put secrets in them or log the preview. Use `--instructions 'literal text'` instead of a file for a short request; the shell and local process list can expose command arguments. The CLI does not evaluate instruction text. Only use trusted Runtimes that pass it as data.

If the inputs are unchanged and you approve, run this in the same shell:

```sh
autocodectl "$@"
```

A full lowercase SHA-1 or SHA-256 commit ID is required, not a branch, tag or abbreviation. The CLI does not resolve refs, push local commits or prove remote access. The Agent and Runtime are referenced by name, not snapshotted. Every invocation gets a fresh request marker. A submission does its own server dry-run and sends at most one real create. It never updates an existing Task. If the reply is lost, the CLI reads the exact name and checks the marker, UID and admitted spec. If verification fails, inspect the named Task before deciding what to do. Do not automatically retry with another name.

- Use repeatable `--param NAME=VALUE` for declared, non-secret Runtime parameters. Overrides take precedence over Agent values and Runtime defaults. Booleans are `true` or `false`; integers are decimal. Enums and required values are checked.
- `--priority`, `--startup-timeout` and `--timeout` control scheduling, admitted startup and execution respectively. Use positive whole durations such as `1h30m`. Waiting in the queue is separate.
- Omit `--service-account` to preserve the installed identity behavior. Selecting a name does not grant access. `--transcript` explicitly opts into configured capture, which can retain sensitive content.
- Defaults are `--changes Required`, `--pull-request Optional`, `--git-mode Agent`. Use `--changes Optional` for a read-only task. `--git-mode Trusted` can publish changes; it and `--pull-request Required` need a canonical GitHub HTTPS URL, `--base-branch` and the relevant controller configuration. Optional PRs do not prevent an agent with Git credentials from publishing.
- Omit retention flags to inherit defaults. `--workspace-retention` accepts `Always`, `OnFailure` or `Never`. `--workspace-ttl-seconds` and `--ttl-seconds-after-finished` accept 0 through 315360000; explicit zero is distinct from omission.

## Observe one Task

```sh
autocodectl task status fix-parser --context dev -n team
autocodectl task watch fix-parser --context dev -n team --timeout 45m --activity
```

Status needs `get` on Tasks and returns 0 for a successful read, even for a failed Task. Watch also needs `list` and `watch`. It follows the UID found at its initial read. Compare that UID with the creation receipt. Reconnection refreshes the named snapshot; it never switches to a replacement. Deletion, replacement, lost access and API errors stop observation. A new invocation starts a new observation.

Only recorded timestamps, Conditions and Git evidence are displayed. No queue position or transition history is inferred. A dirty checkout is not a published change. Program activity (`--activity`) is advisory, may be stale or unavailable, and never establishes completion. Neither command attaches, sends input, reads transcripts or cancels work.

| Watch exit | Meaning |
| --- | --- |
| 0 | Task succeeded |
| 1 | API, identity or other operational error |
| 2 | Invalid command or flags |
| 3 | Task failed |
| 4 | Task cancelled |
| 5 | Observation timeout (default 30 minutes) |
| 130 | Ctrl+C stopped observation |

Watch timeout and Ctrl+C leave the Task and its terminal clients alone. A Manual Task can stay Running when the agent finishes editing. Use a second terminal or interrupt the watch before continuing.

```sh
autocodectl task attach fix-parser --context dev -n team --readonly
```

Detach with **Ctrl-b**, release both keys, then press **d**. This client cannot send input; `pods/exec` itself is not a read-only permission. Attach never starts a session.

## Retrieve before completion

Copy the Task UID from the creation receipt or compare it against `task status`. Set `TASK_UID` to that value. Passing it on each call prevents a replacement with the same name from being mistaken for this Task. The commands require a Running Task with a committed launch, a ready final Pod and a checkout on the expected work branch. Allow Task, DevWorkspace, Pod and workspace metadata ConfigMap reads, Pod listing and `pods/exec` creation.

```sh
: "${TASK_UID:?Set the original Task UID}"
autocodectl task diff fix-parser --context dev -n team --uid "$TASK_UID"
autocodectl task fetch fix-parser --context dev -n team --uid "$TASK_UID" \
  --output fix-parser.patch
```

`diff` escapes control characters and summarizes binary changes. `fetch` saves a binary-capable Git patch in a **new** file (default `NAME.patch`), not a branch, Git history or repository archive. Neither applies, pushes, completes or cancels work. No changes means no patch file. Output is limited to 32 MiB. The workspace needs Git, `sh`, `timeout` and temporary storage. An unresolved index, changed base or replaced execution target can prevent retrieval.

The patch describes final file contents relative to the pinned base, including committed, staged, unstaged and non-ignored untracked changes. It can contain secrets. Ignore rules are not a security boundary. These are separate reads, not a lock: stop writers first and review the **saved patch** even if you reviewed the preview. From a clean checkout at the reported base, inspect paths and content before choosing whether to apply:

```sh
git apply --stat fix-parser.patch
git apply --check fix-parser.patch
```

`--check` does not apply the patch or prove the code safe. Review new files, executable bits, symlinks, binary changes and build scripts. Only after approval run `git apply fix-parser.patch`, inspect the resulting working tree and run the relevant checks. If retrieval fails, keep the session alive while investigating. Do not complete just to retry a fetch.

## Request completion or cancel

For a still-running **Manual** Task, attest only after checking the result. This requires Task get and patch permission. The controller can publish changes or remove the workspace according to the original policy.

```sh
autocodectl task complete fix-parser --context dev -n team --uid "$TASK_UID"
autocodectl task watch fix-parser --context dev -n team --timeout 5m
```

A successful request sets the completion annotation; it is **not** a successful Task. Check the UID, terminal phase, completion evidence and Git result. A ProcessExit Task uses its own exit evidence. To abandon work instead, use [task cancel](/v1.12/operations/tasks/#request-cancellation-from-the-terminal). Neither command rolls back remote Git operations.

## Diagnose a failed or stuck Task

```sh
autocodectl task diagnose fix-parser --context dev -n team
autocodectl task diagnose fix-parser --context dev -n team -o json
```

Read each finding's evidence references and next action. For example, `deadline-exceeded` means the controller recorded a timeout, not that a model was slow. A missing Pod after cleanup cannot establish why startup failed. An `unknown` finding is not success. Both formats use the same IDs. The command performs no repairs, log reads, exec, Secret reads or replay. It omits free-form resource messages, prompts, environments and transcripts.

For complete visibility, allow `get` on the Task, namespace, referenced Agent, Runtime, Environment, owned DevWorkspace and recorded Pod, plus `list` on namespace Events. Denied, stale, missing or expired evidence can yield a partial report. Events are historical and filtered by UID. The report examines at most 16 conditions per resource, 24 container statuses and 20 Events per resource without following additional pages. See [troubleshooting](/v1.12/operations/troubleshooting/) for layer-specific checks.

## Workspace commands

`workspace list` and `workspace attach NAME [--readonly]` operate on persistent environments, not Task results. To update one pinned, non-Secret ImageVolume artifact in a prepared, detached shell use [workspace refresh](/v1.12/concepts/artifacts-and-mcp/#kubelet-delivery-and-refresh). For an automatically started interactive agent, see [Workspace launch modes](/v1.12/concepts/persistent-workspaces/).

## Validation scope

Product v1.12.0, commit `348c649851c2daddeed1f0b3484e7d493c072152`.

The v1.12 CLI candidate was exercised against the v1.11.0 controller on OpenShift 4.22.25 with Dev Spaces Operator 3.31.5 and DevWorkspace Operator 1.1.1. Tests covered dry-run, creation, conflict, status, watch timeout, Ctrl+C and cancellation. Diagnosis reported a real controller timeout and incomplete startup evidence. A separate Task using platform defaults produced a text change: preview and fetch agreed, `git apply --check` passed, a wrong UID was rejected and manual completion reached Succeeded. This is not certification of every repository devfile, upstream Eclipse Che or a v1.12 controller upgrade. Binary patches, lost create responses, expired watch versions, replacement and authorization loss were tested locally.
