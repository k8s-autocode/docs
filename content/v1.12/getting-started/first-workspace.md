---
title: Open a persistent Workspace
description: Start a remote shell, verify the checkout, then stop and reopen it without starting a model.
---

Use a **Workspace** when you want to explore code yourself or work alongside an agent. Unlike a [Task](/v1.12/guides/review-changes/), it has no completion deadline or result policy. You own the checkout. Other Tasks always get their own development environments.

## Before you begin

[Log in](/v1.12/getting-started/login/) to a namespace with the [readme-check Agent](/v1.12/getting-started/administrator/#verify-as-the-intended-developer). You don't need a model account. You need `kubectl`, [autocodectl](/v1.12/guides/install-cli/) and permission to create, read, watch, patch and delete Workspaces and [attach to a terminal](/v1.12/operations/tasks/#native-terminal-access).

## 1. Prepare the checkout

Save [readme-workspace.yaml](/examples/v1.12/readme-workspace.yaml) locally. This time there are no instructions. Autocode prepares the checkout and starts an interactive shell instead of running the Git check.

```yaml
apiVersion: autocode.k8s-autocode.dev/v1alpha1
kind: AutocodeWorkspace
metadata:
  name: readme-shell
spec:
  agentRef: readme-check
  source:
    repository: https://github.com/k8s-autocode/docs.git
    revision: ec3417ff4801d40cdc73b9821001c33ab435dd71
  state: Running
```

In your **local terminal**, use the namespace your administrator gave you:

```sh
: "${WORKSPACE_NAMESPACE:?Set your enrolled namespace}"
kubectl create -n "$WORKSPACE_NAMESPACE" -f readme-workspace.yaml
kubectl wait autocodeworkspace/readme-shell -n "$WORKSPACE_NAMESPACE" \
  --for=jsonpath='{.status.phase}'=Running --timeout=10m
```

If creation reports `AlreadyExists`, stop and choose a different name. If the wait times out, inspect `kubectl describe autocodeworkspace readme-shell -n "$WORKSPACE_NAMESPACE"` privately. Check [startup problems](/v1.12/operations/troubleshooting/) before trying to attach.

## 2. Connect and leave a marker

```sh
autocodectl workspace attach readme-shell -n "$WORKSPACE_NAMESPACE"
```

In the **remote shell**, check the Git revision and find the heading yourself. Create a small file outside the repository to test persistence:

```sh
cd /projects/source
git rev-parse HEAD
git grep -F -e '# Autocode documentation' -- README.md
mktemp "$HOME/autocode-lesson.XXXXXX"
```

The commit must match the YAML. Look for `README.md:# Autocode documentation` and note the path printed by `mktemp`.

Press **Ctrl+b**, release both keys, then press **d**. You're back in your local shell. Detaching leaves the session running; it doesn't stop the Workspace or prevent platform idle limits.

## 3. Stop and start it again

Save any work before stopping. In the **local terminal**, stop the Workspace and wait until the platform confirms it:

```sh
kubectl patch autocodeworkspace readme-shell -n "$WORKSPACE_NAMESPACE" \
  --type=merge -p 'spec: {state: Stopped}'
kubectl wait autocodeworkspace/readme-shell -n "$WORKSPACE_NAMESPACE" \
  --for=jsonpath='{.status.phase}'=Stopped --timeout=5m
```

Now start it again:

```sh
kubectl patch autocodeworkspace readme-shell -n "$WORKSPACE_NAMESPACE" \
  --type=merge -p 'spec: {state: Running}'
kubectl wait autocodeworkspace/readme-shell -n "$WORKSPACE_NAMESPACE" \
  --for=jsonpath='{.status.phase}'=Running --timeout=10m
autocodectl workspace attach readme-shell -n "$WORKSPACE_NAMESPACE"
```

In the **remote shell**, run `ls "$HOME"/autocode-lesson.*`. Look for the same path. The file survived because the home directory is persistent. The shell process itself is new. Remove only the marker you created, using its exact path, then detach again.

## 4. Keep or remove the Workspace

To keep the checkout without leaving it running, repeat the stop command above. If you no longer need it, save your work elsewhere and delete **only your example** from the local terminal:

```sh
kubectl delete autocodeworkspace readme-shell -n "$WORKSPACE_NAMESPACE"
```

The controller removes its development environment. The platform controls storage retention. Never delete a shared volume as tutorial cleanup.

**Next:** [Prepare a shell with Codex installed](/v1.12/concepts/persistent-workspaces/#create-and-connect) or [configure automatic interactive launch](/v1.12/concepts/persistent-workspaces/#switch-a-prepared-shell-to-an-interactive-agent) with a compatible Runtime. Neither this Git check nor a one-shot `codex exec` command is an interactive agent.

Product v1.12.0, commit `348c649851c2daddeed1f0b3484e7d493c072152`.
