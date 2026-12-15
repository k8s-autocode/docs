---
title: Ask Codex about a repository
description: Ask Codex to read the sample repository, watch it work and check how the Task finished.
---

Use this read-only exercise to check model access and process completion on the public documentation repository. For a change you can save and test, [review an agent’s patch](/v1.12/guides/review-changes/) instead.

## Before you begin

This run **can incur model charges**. Confirm that your administrator has [configured Codex for new Tasks](/v1.12/getting-started/administrator/#install-provider-entries-in-the-existing-registry), including private authentication, model access and a working sandbox. Logging in on your laptop or in a different Workspace isn't sufficient. Use an account without Git write access for this exercise. A prompt isn't a permission boundary.

[Log in and set your namespace](/v1.12/getting-started/login/). Check the Agent:

```sh
: "${WORKSPACE_NAMESPACE:?Set your enrolled namespace}"
kubectl get autocodeagent codex-coder -n "$WORKSPACE_NAMESPACE" \
  -o custom-columns=RUNTIME:.spec.runtimeRef,ENVIRONMENT:.spec.environmentRef
```

Expect `codex` and `coding-tools`. The [Runtime](/examples/v1.12/codex-runtime.yaml) starts `codex exec` and waits for it to exit. If your team uses OMP instead, follow [Review an agent's patch](/v1.12/guides/review-changes/), which uses manual completion.

## 1. Submit a question

Save [codex-task.yaml](/examples/v1.12/codex-task.yaml) locally. The complete request is:

```yaml
apiVersion: autocode.k8s-autocode.dev/v1alpha1
kind: AutocodeTask
metadata:
  name: hello-codex
spec:
  agentRef: codex-coder
  source:
    repository: https://github.com/k8s-autocode/docs.git
    revision: ec3417ff4801d40cdc73b9821001c33ab435dd71
  instructions: Read README.md and report the repository purpose. Do not change files, commit, push or create a pull request.
  timeout: 15m
  startupTimeout: 10m
  workspaceRetention: Always
  completionPolicy:
    changes: Optional
    pullRequest: Optional
    gitMode: Agent
```

For this exercise, change `workspaceRetention: Always` to `workspaceRetention: Never` in your local file before submitting. That removes the temporary checkout after the run. Keep `changes: Optional` because a correct answer doesn't need to change a file.

```sh
kubectl create -n "$WORKSPACE_NAMESPACE" -f codex-task.yaml
kubectl get autocodetask hello-codex -n "$WORKSPACE_NAMESPACE" --watch \
  -o custom-columns=PHASE:.status.phase,WORKSPACE:.status.workspace.name
```

If `create` reports `AlreadyExists`, stop. Don't attach to or delete an existing Task. Pick a new name in the YAML and use it throughout. Otherwise, look for `Running`. If the Task finishes quickly, go straight to step 3. **Ctrl+C** only stops watching.

## 2. See the answer while the tool is running

In a second terminal with the same namespace variable and [autocodectl installed](/v1.12/guides/install-cli/), attach without sending input:

```sh
autocodectl task attach hello-codex -n "$WORKSPACE_NAMESPACE" --readonly
```

Look for an answer identifying the repository as the documentation site. To detach, press **Ctrl+b**, release both keys, then press **d**. You can also use the [browser editor](/v1.12/operations/tasks/#attach-through-the-editor) if your namespace has a browser owner.

A quick process can exit before you attach. Task status records the outcome, not the model's answer. It cannot replay a finished terminal. If you need a continuing conversation, [open a Workspace](/v1.12/getting-started/first-workspace/).

## 3. Check what finished

When the watch reports a terminal phase, stop the watch and inspect the result:

```sh
kubectl get autocodetask hello-codex -n "$WORKSPACE_NAMESPACE" \
  -o custom-columns=PHASE:.status.phase,EVIDENCE:.status.completionEvidence,BASE:.status.result.baseCommit,HEAD:.status.result.headCommit
```

Expect `Succeeded`, `ProcessExit` and the same commit in both columns. This shows no new commit, not necessarily a clean working tree. Inspect `status.result` for `dirty` or `changed` before concluding the checkout was unchanged. Autocode checks the process and Git policy, not the quality of the answer.

If the Task failed, [diagnose it](/v1.12/operations/troubleshooting/) before retrying. An unknown provider tag, missing login and unsupported sandbox require different fixes. Never paste credentials into a Task or disable sandboxing to get a successful exit.

## 4. Clean up

```sh
kubectl delete autocodetask hello-codex -n "$WORKSPACE_NAMESPACE"
```

If you kept `Always`, the stopped development environment is retained. Follow [retention and cleanup](/v1.12/operations/tasks/#retention-and-cleanup) before removing it.

**Next:** [Review a change before completion](/v1.12/guides/review-changes/) or [run Tasks from the CLI](/v1.12/operations/task-cli/).

Product v1.12.0, commit `348c649851c2daddeed1f0b3484e7d493c072152`.
