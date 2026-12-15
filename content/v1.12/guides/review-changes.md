---
title: Review an agent’s patch
description: Ask OMP to fix the mobile layout, bring the patch back to your laptop and test it before completing the Task.
---

The bug: a page displays at desktop width on a phone. An agent will edit a fresh checkout of [the original page](https://github.com/octocat/Spoon-Knife/blob/d0dd1f61b33d64e29d8bc1372a94ef6a2fee76a9/index.html). You’ll get a local patch without giving the agent push access.

![Submit a Task, wait for the edit, fetch the patch while running, then test locally. Accept by completing or reject by cancelling.](/assets/diagrams/review.svg)

## Before you begin

- [Log in from a terminal](/v1.12/getting-started/login/) and [install autocodectl v1.12](/v1.12/guides/install-cli/). You need Git, `kubectl` and permission to create, read, watch, patch and delete Tasks and [inspect the live checkout](/v1.12/operations/task-cli/#retrieve-before-completion).
- Ask for [omp-coder](/examples/v1.12/omp-agent.yaml) with the [Manual Runtime](/examples/v1.12/omp-runtime.yaml), [Environment](/examples/v1.12/environment.yaml) and working [model access in new Tasks](/v1.12/guides/providers/#omp). This run can incur charges. Use an identity without Git write credentials. Instructions alone can’t prevent a push.
- Save [mobile-task.yaml](/examples/v1.12/mobile-task.yaml) in the parent directory of the [local exercise](/v1.12/getting-started/developer/). Start there, **outside** `autocode-sample`. If you skipped the exercise, first run `git clone https://github.com/octocat/Spoon-Knife.git autocode-sample`.

## 1. Prepare a clean comparison

```sh
: "${WORKSPACE_NAMESPACE:?Set your enrolled namespace}"
base=d0dd1f61b33d64e29d8bc1372a94ef6a2fee76a9
git -C autocode-sample worktree add --detach ../autocode-review "$base"
kubectl get autocodeagent omp-coder -n "$WORKSPACE_NAMESPACE" \
  -o jsonpath='{.spec.runtimeRef}{"\n"}'
kubectl get autocoderuntime omp -n "$WORKSPACE_NAMESPACE" \
  -o jsonpath='{.spec.completionStrategy}{"\n"}'
```

Expect a new `autocode-review` directory, `omp` and `Manual`. Stop if the Runtime uses `ProcessExit`: it may finish before you can retrieve the patch. Your local edit stays in the original directory.

## 2. Submit the fix once

Read `mobile-task.yaml`. Check the repository, full commit and instructions. The Task requires a change, not a pull request. First ask Kubernetes to validate it:

```sh
kubectl create -n "$WORKSPACE_NAMESPACE" --dry-run=server -f mobile-task.yaml -o yaml
```

If the preview is correct, submit **once**. Capture the new Task’s UID so later commands can detect a replacement with the same name.

```sh
TASK_UID=$(kubectl create -n "$WORKSPACE_NAMESPACE" -f mobile-task.yaml -o jsonpath='{.metadata.uid}')
: "${TASK_UID:?Stop and check the create result}"
printf 'Task UID: %s\n' "$TASK_UID"
autocodectl task status mobile-viewport -n "$WORKSPACE_NAMESPACE"
```

If creation times out or returns `AlreadyExists`, stop and inspect the existing request. Don’t attach to or delete someone else’s work. If you submitted through [Mission Control](/v1.12/guides/dashboard/), use its UID and skip creation here.

## 3. Wait for the edit

Repeat the status command until the UID matches and the phase is `Running`. Then watch without sending input:

```sh
autocodectl task attach mobile-viewport -n "$WORKSPACE_NAMESPACE" --readonly
```

When the agent stops editing, detach with **Ctrl+b**, then **d**. Don’t exit the tool or complete the Task. If startup stalls, [inspect the last successful step](/v1.12/operations/troubleshooting/).

## 4. Retrieve and test the patch

```sh
autocodectl task diff mobile-viewport -n "$WORKSPACE_NAMESPACE" --uid "$TASK_UID"
autocodectl task fetch mobile-viewport -n "$WORKSPACE_NAMESPACE" \
  --uid "$TASK_UID" --output mobile-agent.patch
git -C autocode-review apply --stat ../mobile-agent.patch
git -C autocode-review apply --check ../mobile-agent.patch
```

The first two commands take separate snapshots. If there’s no change, `fetch` writes no file. It won’t overwrite an existing patch. Review the saved file in a trusted viewer. Expect one viewport declaration in `index.html` and width limits in `styles.css`, with no scripts, other paths or binary changes. Only apply it if you trust every line:

```sh
git -C autocode-review apply ../mobile-agent.patch
git -C autocode-review diff --check
git -C autocode-review diff -- index.html styles.css
```

Open `autocode-review/index.html`. Reload in a 375 px phone view. Verify `document.documentElement.clientWidth` and `document.documentElement.scrollWidth` both return `375` and zoom still works. Compare with your original exercise. The two patches don’t have to be byte-identical.

## 5. Accept or reject

**Accept:** request completion while the Task is running. This does not commit your local edit.

```sh
autocodectl task complete mobile-viewport -n "$WORKSPACE_NAMESPACE" --uid "$TASK_UID"
autocodectl task watch mobile-viewport -n "$WORKSPACE_NAMESPACE" --timeout 5m
```

Check for the same UID, `ManualAttestation` and `Succeeded`. A completion request alone is not success. **Reject:** [cancel instead](/v1.12/operations/tasks/#request-cancellation-from-the-terminal) and wait for the terminal phase. Cancellation does not undo remote side effects.

After confirming ownership and terminal status, remove the Task with `kubectl delete autocodetask mobile-viewport -n "$WORKSPACE_NAMESPACE"`. `Never` removes its remote environment. Your patch and worktree remain local. Once the review tree is clean and any wanted work is saved, remove it with `git -C autocode-sample worktree remove ../autocode-review`.

**Next:** [Use your own repository](/v1.12/guides/overview/#work-on-your-own-repository) or [start from an approved GitHub issue](/v1.12/guides/github-webhooks/).

Product v1.12.0, commit `348c649851c2daddeed1f0b3484e7d493c072152`.
