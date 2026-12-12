---
title: Developer quickstart
description: Run a bounded task and a persistent workspace in an administrator-prepared namespace
---

# Developer quickstart

Release **v1.12.0**, commit `348c649851c2daddeed1f0b3484e7d493c072152`. Start with the shell-only Workspace if you want to check setup without running a model. Do not send an inference request until your administrator authorizes the provider, credentials and model cost.

Already have an Agent? [Use autocodectl to run a Task and retrieve a patch](/v1.12/operations/task-cli/) without writing a manifest. The quickstart below also works without the CLI.

## Before you start

Use your own namespace-scoped Kubernetes identity. An administrator must complete the [administrator quickstart](/v1.12/getting-started/administrator/), including enrollment, an installed `openai/codex:v0.163.0` bundle, private native authentication, compatible editor, persistent storage and Git. Autocode does not install Che, providers or models. Do not use a controller or bootstrap ServiceAccount as your user.

Set `WORKSPACE_NAMESPACE` locally to your approved namespace. These commands do not change the current context:

```sh
: "${WORKSPACE_NAMESPACE:?Set your approved namespace}"
kubectl auth can-i list autocodeagents -n "$WORKSPACE_NAMESPACE"
kubectl auth can-i create autocodetasks -n "$WORKSPACE_NAMESPACE"
kubectl auth can-i patch autocodetasks -n "$WORKSPACE_NAMESPACE"
kubectl auth can-i create autocodeworkspaces -n "$WORKSPACE_NAMESPACE"
kubectl auth can-i patch autocodeworkspaces -n "$WORKSPACE_NAMESPACE"
kubectl auth can-i get devworkspaces -n "$WORKSPACE_NAMESPACE"
kubectl auth can-i list pods -n "$WORKSPACE_NAMESPACE"
kubectl auth can-i create pods/exec -n "$WORKSPACE_NAMESPACE"
kubectl get autocodeagents,autocoderuntimes,autocodeenvironments -n "$WORKSPACE_NAMESPACE"
```

Expect `yes` for actions you intend to use. Runtime/Environment/Agent creation is trusted code-execution authority, not a prerequisite every developer should receive. If you cannot create them, ask the administrator to apply the exact examples or select an approved Agent instead. Get/list Events and Pods and get/delete your Task/Workspace are also needed for diagnosis/cleanup. Do not grant yourself broader privileges to bypass a denial.

Ask the administrator to confirm that the namespace ready annotation equals its current UID; namespace GET is not required for this developer path. That readiness does not establish model authentication or browser ownership. These examples omit `spec.serviceAccount`, so the DevWorkspace Operator selects the workload identity. It is not your browser identity. An explicit empty `serviceAccount: {}` requests the Autocode-managed `autocode-agent` instead. See [ServiceAccount policy](/v1.12/concepts/service-accounts/).

## Prepare the provider resources

Download [Codex Runtime](/examples/v1.12/codex-runtime.yaml), [Environment](/examples/v1.12/environment.yaml), [Codex Agent](/examples/v1.12/codex-agent.yaml), [Task](/examples/v1.12/codex-task.yaml) and [Workspace](/examples/v1.12/workspace.yaml) into the current directory. Each is complete; `-n` supplies your namespace. Review them before applying.

```sh
kubectl apply -n "$WORKSPACE_NAMESPACE" -f environment.yaml -f codex-runtime.yaml -f codex-agent.yaml
```

You do not need a tmux installation command in the Environment. Starting with v1.7.1, Autocode checks for tmux after bootstrap and installs it if missing on compatible Linux images. On restricted networks, ask your administrator to [provide tmux in the image](/v1.12/guides/runtime-authoring/#automatic-tmux-setup).

Codex uses native authentication/model selection and `workspace-write`, without a custom endpoint or unsafe sandbox fallback. Prepare private native authentication before creating an autonomous Task. A login in one persistent Workspace does **not** establish credentials in a newly created Task workspace. Use only a reviewed per-user delivery/storage design; never copy auth into parameters, instructions, YAML or shared namespace mounts.

## Run the finite Task

The Task reads the [public documentation README at a pinned commit](https://github.com/k8s-autocode/docs/blob/ec3417ff4801d40cdc73b9821001c33ab435dd71/README.md) and reports the repository purpose without editing or pushing. No Git push credentials or completion helper are needed.

That revision has no root devfile. Expect `status.workspace.environmentSource: PlatformDefault` and the `NativeDefaultDevfileFallback` condition reason after native checkout. This requires [working platform defaults](/v1.12/concepts/repository-devfiles/). An invalid devfile or an admission failure does **not** trigger fallback.

```sh
kubectl apply -n "$WORKSPACE_NAMESPACE" -f codex-task.yaml
kubectl get autocodetask hello-codex -n "$WORKSPACE_NAMESPACE" -w
```

In another terminal, follow the same Task using the CLI:

```sh
autocodectl task status hello-codex -n "$WORKSPACE_NAMESPACE"
autocodectl task watch hello-codex -n "$WORKSPACE_NAMESPACE" --timeout 20m
```

If it fails, run `autocodectl task diagnose hello-codex -n "$WORKSPACE_NAMESPACE"`. If you do not have the CLI, inspect the objects directly:

```sh
kubectl get autocodetask hello-codex -n "$WORKSPACE_NAMESPACE" -o yaml
kubectl get events -n "$WORKSPACE_NAMESPACE" --sort-by=.metadata.creationTimestamp
kubectl get devworkspaces -n "$WORKSPACE_NAMESPACE"
```

Expected contract, **not captured output**: Pending → Starting → Running → Succeeded; an observed process exit 0 supplies `completionEvidence: ProcessExit`; validated Git inspection records base/head/branch and condition `Succeeded=True` with reason `CompletionPolicySatisfied` (terminal failures instead report `Succeeded=False`). Read `status.conditions`, `status.result`, `status.session` and `status.workspace`; Succeeded is not independent proof of a correct answer. Read captured output only in a private terminal, as it may contain sensitive data. A Running DevWorkspace alone does not prove a successful model call.

For missing provider/tag/injection or binary, fix the administrator-installed registry/editor contract. For Failed, inspect condition reason/message and Events before retrying. Authentication/model failures require provider configuration; do not insert dummy keys. A nested Codex sandbox failure on restricted OpenShift is a platform validation gate: do not switch to `danger-full-access`, privileged Pods or disabled TLS. A Task waiting Pending may be dependency- or concurrency-blocked. Inspect startup deadlines and storage before attributing Starting failures to the model. Task specs are immutable: fix reusable configuration and create a new named Task rather than patching/replaying the old request.

## Interact without changing lifecycle

If you have the matching [autocodectl release](/v1.12/operations/tasks/#native-terminal-access), use your own kubeconfig identity:

```sh
autocodectl task list -n "$WORKSPACE_NAMESPACE"
autocodectl task attach -n "$WORKSPACE_NAMESPACE" --readonly hello-codex
autocodectl workspace list -n "$WORKSPACE_NAMESPACE"
autocodectl workspace attach -n "$WORKSPACE_NAMESPACE" codex-playground
```

Attach only while the selected resource is Running; the Workspace command applies after creating it below. Detach with **Ctrl-b**, then **d**. Read-only mode restricts this tmux client, not your Kubernetes permissions. See [installation](/v1.12/operations/installation/) for artifact availability; the Kubernetes fallback below needs no CLI download.

For a personal namespace, open `status.workspace.url` as the real Che user, trust the approved repository and use **Attach to agent** in the bundled editor extension. **Detach from agent** or tmux **Ctrl-b**, then **d**, leaves the agent running. Shared/headless namespaces do not imply shared browser-editor support.

A terminal-only path uses your Kubernetes `pods/exec` permission and the recorded exact Pod/container/session, never the first Pod or a guessed session. The following works for a running Task; replace the resource/name with `autocodeworkspace codex-playground` for a Workspace:

```sh
OWNER=autocodetask
NAME=hello-codex
POD=$(kubectl get "$OWNER" "$NAME" -n "$WORKSPACE_NAMESPACE" -o jsonpath='{.status.workspace.podName}')
POD_UID=$(kubectl get "$OWNER" "$NAME" -n "$WORKSPACE_NAMESPACE" -o jsonpath='{.status.workspace.podUID}')
CONTAINER=$(kubectl get "$OWNER" "$NAME" -n "$WORKSPACE_NAMESPACE" -o jsonpath='{.status.workspace.container}')
SESSION=$(kubectl get "$OWNER" "$NAME" -n "$WORKSPACE_NAMESPACE" -o jsonpath='{.status.session.name}')
: "${POD:?No recorded pod}" "${POD_UID:?No pod UID}" "${CONTAINER:?No container}" "${SESSION:?No session}"
test "$(kubectl get pod "$POD" -n "$WORKSPACE_NAMESPACE" -o jsonpath='{.metadata.uid}')" = "$POD_UID" || exit 1
kubectl exec -it -n "$WORKSPACE_NAMESPACE" "$POD" -c "$CONTAINER" --   sh -c 'export PATH="/injected-tools/bin:$HOME/.local/bin:$PATH"; exec tmux -L "$1" attach-session -t "$1:agent"' sh "$SESSION"
```

Stop if identity changes; GET and exec are not atomic. `pods/exec` permits arbitrary commands, not merely read-only observation. A finished Task cannot be attached as a live session. Native attachment does not require the optional interaction service. For installation and the private-artifact availability boundary, see [installation](/v1.12/operations/installation/); administrator-provided artifacts are optional, not a requirement to obtain private repository access.

## Persistent Workspace

```sh
kubectl apply -n "$WORKSPACE_NAMESPACE" -f workspace.yaml
kubectl get autocodeworkspace codex-playground -n "$WORKSPACE_NAMESPACE" -w
kubectl patch autocodeworkspace codex-playground -n "$WORKSPACE_NAMESPACE" --type=merge -p '{"spec":{"state":"Stopped"}}'
kubectl patch autocodeworkspace codex-playground -n "$WORKSPACE_NAMESPACE" --type=merge -p '{"spec":{"state":"Running"}}'
```

Wait for Running before attachment and Stopped before storage maintenance. By default, empty/omitted instructions prepare the configured interactive shell without auto-launching Codex; authenticate privately there and invoke it yourself if approved. Nonempty instructions opt into managed launch/recovery; choose them at creation. For automatic startup without a prompt, use a compatible Runtime and [interactive Agent mode](/v1.12/concepts/persistent-workspaces/#switch-a-prepared-shell-to-an-interactive-agent). Restart preserves the Workspace's storage under the platform contract, not an arbitrary new Task's authentication. A Workspace is not a Task execution target and has no finite Task completion policy.

## OMP and optional capabilities

Use [OMP Runtime](/examples/v1.12/omp-runtime.yaml), [OMP Agent](/examples/v1.12/omp-agent.yaml) and [OMP Task](/examples/v1.12/omp-task.yaml) with the same Environment instead. The administrator must install `oh-my-pi/omp:v18.12.6` init injection and configure its native profile first. Apply Runtime/Agent, then Task. OMP's goal TUI stays live, so after inspecting the actual answer, attest completion while it is still live:

```sh
kubectl annotate autocodetask hello-omp -n "$WORKSPACE_NAMESPACE" autocode.k8s-autocode.dev/complete=true --overwrite
```

Do not pre-set that annotation. Exiting before attestation is not success. [Secondary Codex Environment](/examples/v1.12/secondary-codex-environment.yaml) is optional: create an Agent referencing `secondary-codex` rather than `coding-tools`; identical primary/secondary references deduplicate. Different tags of one provider and conflicting binaries are rejected.

## Cleanup

Cancel running work first with [autocodectl task cancel](/v1.12/operations/tasks/#request-cancellation-from-the-terminal) or the annotation below. Detach is not cancellation:

```sh
kubectl annotate autocodetask hello-codex -n "$WORKSPACE_NAMESPACE" autocode.k8s-autocode.dev/cancel=true --overwrite
kubectl delete autocodetask hello-codex -n "$WORKSPACE_NAMESPACE"
kubectl delete autocodeworkspace codex-playground -n "$WORKSPACE_NAMESPACE"
```

`workspaceRetention: Always` retains a stopped Task DevWorkspace. Inspect its recorded name and archive needed files, then delete only that verified retained DevWorkspace if approved. Deleting a Workspace removes its owned DevWorkspace; PVC lifetime is controlled by DWO/storage policy and shared user storage can affect other workspaces. Never delete a namespace, shared PVC, unrelated resources or finalizers as cleanup. Delete only your now-unused Agent/Environment/Runtime; leave administrator-installed providers, Secrets, registry and enrollment intact.

## Example migration inventory

For both documented releases, original `runtime.yaml`, `omp-runtime.yaml`, `codex-runtime.yaml`, `claude-runtime.yaml`, `environment.yaml`, `agent.yaml`, `task.yaml`, `workspace.yaml`, `artifactsource.yaml`, `mcpserver.yaml`, `service-account.yaml`, `workspace-config.yaml` and `devfile/devfile.yaml` have safe counterparts under `/examples/v1.12/` (devfile flattened to `devfile.yaml`). Runtime/Claude custom profiles remain optional authored templates with required non-secret parameters, not the primary path. Agent/Task compatibility filenames select Codex; use the explicit provider filenames above for clarity.

ArtifactSource now demonstrates self-contained inline rules rather than nonexistent Git/OCI artifacts or credential fixtures. MCP demonstrates optional local filesystem transport, requires approved Node/package/network preparation, and is not referenced by the primary Environment. Service-account YAML is an administrator policy example only; it corrects the stale unrestricted-missing-policy claim. Workspace-config YAML is a restrictions reference, not an instruction to overwrite bootstrap-owned routing/storage configuration. Devfile is an authoring sample, not applied as a Kubernetes resource. Hermes configuration is archived: it depended on a deployment-specific endpoint and external client transport assumptions; use the public MCP guide and your approved client configuration instead. Historical PoC/manual agent installers are not current installation instructions.

See the [API reference](/v1.12/api/autocodetask/) for release-specific fields.
