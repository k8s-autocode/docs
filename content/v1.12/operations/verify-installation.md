---
title: Verify the installation without a model
description: Test checkout, execution and cleanup in an enrolled namespace with kubectl and a fixed Git check.
---

Use this smoke test after installation or an upgrade. It runs Git in a real DevWorkspace without a provider or model credential. To try a coding change instead, [review an agent’s patch](/v1.12/guides/review-changes/).

## Before you begin

[Log in from a terminal](/v1.12/getting-started/login/) with your developer identity. Use an [enrolled namespace with the readme-check Agent](/v1.12/getting-started/administrator/#verify-as-the-intended-developer). You don't need `autocodectl` or a dashboard.

## 1. Check your access

Replace `team-dev` with the namespace your administrator gave you. Run the following commands in the same terminal. Check the context before creating anything.

```sh
export WORKSPACE_NAMESPACE=team-dev
kubectl config current-context
kubectl get autocodeagent readme-check -n "$WORKSPACE_NAMESPACE" \
  -o jsonpath='{.spec.runtimeRef}{"\n"}'
kubectl auth can-i create autocodetasks -n "$WORKSPACE_NAMESPACE"
```

Expect the Runtime name `readme-check` and `yes`. You also need to get, watch and delete your Task. If the Agent is missing, send your administrator the [Runtime YAML](/examples/v1.12/readme-runtime.yaml) and [Agent YAML](/examples/v1.12/readme-agent.yaml). A Runtime defines the command to run; changing one grants control over what executes in other people's workspaces.

## 2. Submit the request

Save [readme-task.yaml](/examples/v1.12/readme-task.yaml) in the current directory, or copy this YAML into a file with that name:

```yaml
apiVersion: autocode.k8s-autocode.dev/v1alpha1
kind: AutocodeTask
metadata:
  name: check-readme
spec:
  agentRef: readme-check
  source:
    repository: https://github.com/k8s-autocode/docs.git
    revision: ec3417ff4801d40cdc73b9821001c33ab435dd71
  instructions: "# Autocode documentation"
  timeout: 5m
  workspaceRetention: Never
  completionPolicy:
    changes: Optional
    pullRequest: Optional
    gitMode: Agent
```

The `readme-check` Runtime passes `instructions` to `git grep` as literal search text. The quotes keep `#` from starting a YAML comment. `changes: Optional` lets a check succeed without editing files.

```sh
kubectl create -n "$WORKSPACE_NAMESPACE" -f readme-task.yaml
```

Look for `check-readme created`. If the name already exists, stop. Don't delete someone else's Task. Choose a unique `metadata.name` and use it in the remaining commands.

## 3. Watch the checkout and execution

```sh
kubectl get autocodetask check-readme -n "$WORKSPACE_NAMESPACE" --watch \
  -o custom-columns=NAME:.metadata.name,PHASE:.status.phase,WORKSPACE:.status.workspace.name
```

`Pending` means the request is waiting. During `Starting`, the platform creates a development environment and checks out the pinned commit. `Running` can pass too quickly to see. When you see `Succeeded`, `Failed` or `Cancelled`, press **Ctrl+C**. If the phase doesn't change for several minutes, stop watching and [check the reason](/v1.12/operations/troubleshooting/). Stopping the watch doesn't cancel the Task.

## 4. Verify the result

```sh
kubectl get autocodetask check-readme -n "$WORKSPACE_NAMESPACE" \
  -o custom-columns=PHASE:.status.phase,EVIDENCE:.status.completionEvidence,BASE:.status.result.baseCommit
```

Expected result:

```text
PHASE       EVIDENCE      BASE
Succeeded   ProcessExit   ec3417ff4801d40cdc73b9821001c33ab435dd71
```

Git found the heading and exited with code zero. Autocode checked the Git result. Compare `BASE` to the revision in the YAML.

**If the result differs**, inspect the reasons before deleting anything:

```sh
kubectl get autocodetask check-readme -n "$WORKSPACE_NAMESPACE" \
  -o jsonpath='{range .status.conditions[*]}{.type}{": "}{.reason}{"\n"}{end}'
```

`AgentNotFound` or `RuntimeNotFound` means a named dependency is missing in this namespace. For startup failures, check [checkout and workspace diagnostics](/v1.12/operations/troubleshooting/). The five-minute execution timeout doesn't include queue and workspace startup time.

## 5. Clean up

After the Task reaches a terminal phase, remove your request:

```sh
kubectl delete autocodetask check-readme -n "$WORKSPACE_NAMESPACE"
```

`workspaceRetention: Never` tells Autocode to remove the Task's development environment. Leave the reusable Agent, Runtime and shared storage in place. If you need to stop early, [cancel the running Task](/v1.12/operations/tasks/#request-cancellation-from-the-terminal) first.

## Next steps

[Run a coding agent on the same repository](/v1.12/getting-started/first-agent/) to replace the fixed check with a natural-language request. If you prefer a terminal you can return to, [open a Workspace](/v1.12/getting-started/first-workspace/).

Product v1.12.0, commit `348c649851c2daddeed1f0b3484e7d493c072152`.
