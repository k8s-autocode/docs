---
title: Review an agent's patch
description: Use OMP to edit one file, fetch the change without Git push access and finish the Task after review.
---

You'll bring a small documentation change back to a clean local checkout. The important order is **inspect, fetch, verify, then complete**. The first three steps need a running Task. You can't fetch from a stopped development environment.

## Before you begin

- Use [autocodectl v1.12](/v1.12/guides/install-cli/), Git and `kubectl`. Set `WORKSPACE_NAMESPACE` to your enrolled namespace.
- Ask your administrator for the [OMP Agent](/examples/v1.12/omp-agent.yaml), its [Runtime](/examples/v1.12/omp-runtime.yaml) and [Environment](/examples/v1.12/environment.yaml). Confirm [OMP and its native model profile](/v1.12/guides/providers/#omp) work in a **new Task**. Use an approved account without Git write credentials. This exercise consumes model usage.
- Confirm you can create, watch and patch Tasks and [read the running checkout](/v1.12/operations/task-cli/#retrieve-before-completion). `pods/exec` is a powerful permission. Don't request it for untrusted workloads.

## 1. Prepare a clean local copy

Use the `autocode-sample` clone from [the local check](/v1.12/getting-started/developer/#try-the-check-locally). From its parent directory, create a **new** working tree at the exact commit the Task will use:

```sh
: "${WORKSPACE_NAMESPACE:?Set your enrolled namespace}"
base=ec3417ff4801d40cdc73b9821001c33ab435dd71
git -C autocode-sample worktree add --detach ../autocode-review "$base"
kubectl get autocoderuntime omp -n "$WORKSPACE_NAMESPACE" \
  -o jsonpath='{.spec.completionStrategy}{"\n"}'
```

Expect `Manual`. Stop if it says `ProcessExit`: the tool could finish and the workspace could disappear before you get the patch.

## 2. Start a Task that waits for review

```sh
autocodectl task start readme-edit -n "$WORKSPACE_NAMESPACE" \
  --agent omp-coder --repository https://github.com/k8s-autocode/docs.git \
  --revision "$base" --timeout 30m --workspace-retention Never \
  --instructions 'Change only the README.md heading Develop and preview to Preview the documentation locally. Do not commit or push. Stop editing and wait for review.'
```

Copy the UID from the creation receipt. In the same terminal, run the following and paste it at the prompt:

```sh
printf 'Task UID: '
read -r TASK_UID
: "${TASK_UID:?Use the UID from the creation receipt}"
autocodectl task status readme-edit -n "$WORKSPACE_NAMESPACE"
```

Compare the UID. Once the Task is `Running`, use `autocodectl task attach readme-edit -n "$WORKSPACE_NAMESPACE" --readonly` to see when OMP has stopped editing. Press **Ctrl+b**, release, then **d** to detach. Don't exit OMP or wait for the Task to succeed yet.

## 3. Preview and save the change

```sh
autocodectl task diff readme-edit -n "$WORKSPACE_NAMESPACE" --uid "$TASK_UID"
autocodectl task fetch readme-edit -n "$WORKSPACE_NAMESPACE" \
  --uid "$TASK_UID" --output readme-edit.patch
```

Look for just the requested heading change. The two commands take separate snapshots. If there are no changes, `fetch` writes no file. If the file exists, choose another name; the CLI won't overwrite it. Treat the patch as untrusted and potentially sensitive.

## 4. Check the saved patch locally

```sh
git -C autocode-review apply --stat ../readme-edit.patch
git -C autocode-review apply --check ../readme-edit.patch
```

Expect one changed file and a silent successful check. These commands do not apply the patch. Open `readme-edit.patch` in a trusted text viewer and review every line. Reject unexpected paths, binary content or extra changes. Only then apply it in the new working tree:

```sh
git -C autocode-review apply ../readme-edit.patch
git -C autocode-review diff --check
git -C autocode-review diff -- README.md
```

You now have a local, uncommitted edit. Nothing was pushed. Keep this checkout until you've saved any work you want.

## 5. Finish the remote run

If you accept the result, ask Autocode to complete the still-running Task:

```sh
autocodectl task complete readme-edit -n "$WORKSPACE_NAMESPACE" --uid "$TASK_UID"
autocodectl task watch readme-edit -n "$WORKSPACE_NAMESPACE" --timeout 5m
```

Check for the same UID, `ManualAttestation` and `Succeeded`. The completion request alone isn't success. If you reject the edit, [cancel instead](/v1.12/operations/tasks/#request-cancellation-from-the-terminal). For an error, [diagnose the Task](/v1.12/operations/troubleshooting/) before retrying.

Once terminal, delete your Task with `kubectl delete autocodetask readme-edit -n "$WORKSPACE_NAMESPACE"`. The `Never` policy removes the remote environment. Your patch and working tree stay local. Once the tree is clean and its work is safely saved elsewhere, remove it with `git -C autocode-sample worktree remove ../autocode-review`.

**Next:** [Adapt the workflow to your own repository](/v1.12/operations/task-cli/) or [configure trusted publication](/v1.12/operations/optional-services/) if your team needs pull requests instead of local patches.

Product v1.12.0, commit `348c649851c2daddeed1f0b3484e7d493c072152`.
