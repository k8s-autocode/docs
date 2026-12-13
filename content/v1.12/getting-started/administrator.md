---
title: Administrator quickstart
description: Prepare a platform, install Autocode, and hand an enrolled namespace to a developer.
---

# Administrator quickstart

Prepare one namespace in which a developer can complete a real Task without a model, provider or API key. Add Codex only after that first check succeeds.

## Platform and authority

Before starting, you need:

- An existing, ready Eclipse Che or OpenShift Dev Spaces installation and DevWorkspace Operator. Autocode does not install these, storage, identities, routing or TLS.
- Kubernetes 1.30+ for the required admission policies, working persistent storage, trusted certificates, DNS and approved image/Git egress.
- An administrator identity permitted to install CRDs, RBAC and admission policy. Enrollment changes also require membership in `system:masters` or the explicitly managed `autocode-administrators` group under the shipped policy. A `cluster-admin` binding alone does not establish that group membership.
- A reviewed v1.12.0 distribution with matching checksums and immutable controller images, and permission to pull them. **Public installation is blocked until these artifacts are publicly obtainable.** Obtain authorized artifacts through your release administrator; a source tag or this site's examples are not an installation bundle. No private source access is a user prerequisite.
- An existing approved developer namespace and its real user's normal Kubernetes/Che access. Label enrollment does not grant human permissions or change Che ownership.

Set the namespace names for your own installation:

```sh
: "${PLATFORM_NAMESPACE:?Set the existing Che or Dev Spaces namespace}"
: "${WORKSPACE_NAMESPACE:?Set the approved existing developer namespace}"
kubectl get checlusters.org.eclipse.che -n "$PLATFORM_NAMESPACE"
kubectl get crd devworkspaces.workspace.devfile.io
kubectl get storageclasses
kubectl get configmap editors-definitions -n "$PLATFORM_NAMESPACE"
```

Require one ready CheCluster. Inspect the editor ConfigMap's actual keys; select the installed key, not one guessed from the distribution name. Historical installations used `che-code.yaml` or `che-code-latest.yaml`. Confirm the chosen development image supports the cluster architecture, Git, `bash`, `timeout` and persistent user home/projects. Follow the [tmux prerequisites](/v1.12/guides/runtime-authoring/#automatic-tmux-setup); disconnected images need tmux included.

## Install only reviewed release artifacts

Follow [direct installation](/v1.12/operations/installation/) once. It names the release files, required local customization and policy-before-controller order. Alternatively follow [operator installation](/v1.12/operations/operator-installation/); never apply direct manifests over an OLM-owned installation. Keep interaction, MCP, completion-helper and credential-broker services disabled for this first run.

Return here when both controller Deployments are ready. Installation readiness is not proof of a working developer Task.

## Enroll without taking over identities

As the enrollment administrator, label the approved existing namespace:

```sh
kubectl label namespace "$WORKSPACE_NAMESPACE" autocode.k8s-autocode.dev/enabled=true
kubectl get namespace "$WORKSPACE_NAMESPACE" \
  -o jsonpath='{.metadata.uid}{"\n"}{.metadata.annotations.autocode\.k8s-autocode\.dev/ready}{"\n"}'
kubectl get events -n "$WORKSPACE_NAMESPACE" --sort-by=.metadata.creationTimestamp
```

Wait until the two printed values match. If they do not, inspect namespace-controller diagnostics and namespace Events before submitting work. Bootstrap creates the restricted namespace-local `autocode` DevWorkspaceOperatorConfig and technical permissions. Externally owned conflicting objects block adoption: resolve ownership deliberately, never overwrite them or forge provenance. Preserve platform CA, routing, storage, persistent home and restricted Pod settings; the [workspace configuration example](/examples/v1.12/workspace-config.yaml) is not a replacement for platform configuration.

For declaratively managed namespace creation/access, use [AutocodeNamespace](/v1.12/api/autocodenamespace/) instead. Its name is the actual namespace name and its users/groups must be real platform subjects. It remains authoritative while present; removing a label does not override it. Do not assign a fabricated personal Che owner to shared automation.

## Verify as the intended developer

As a trusted administrator, review the [Runtime](/examples/v1.12/readme-runtime.yaml) and [Agent](/examples/v1.12/readme-agent.yaml). In a fresh namespace, install them in this order:

```sh
kubectl apply -n "$WORKSPACE_NAMESPACE" \
  -f https://docs.k8s-autocode.dev/examples/v1.12/readme-runtime.yaml
kubectl apply -n "$WORKSPACE_NAMESPACE" \
  -f https://docs.k8s-autocode.dev/examples/v1.12/readme-agent.yaml
kubectl get autocoderuntime readme-check -n "$WORKSPACE_NAMESPACE"
kubectl get autocodeagent readme-check -n "$WORKSPACE_NAMESPACE"
```

These create Runtime `readme-check` and Agent `readme-check`. No Environment, provider registry entry or model credential is needed. The same setup supports [the first interactive shell](/v1.12/getting-started/first-workspace/).

Hand the namespace name to its intended developer and have them follow [Run your first Task](/v1.12/getting-started/developer/) using their normal identity, **not your administrator kubeconfig**. Their existing RBAC must allow the Task operations in that walkthrough, reading the referenced Runtime/Agent and the workspace resources used for diagnostics. Terminal attachment separately needs namespace-scoped Pod exec authorization; Che browser access uses the real Che user identity. Do not grant cluster-admin to make the walkthrough pass. Verify that an unrelated user remains denied.

This first Task checks checkout, workspace startup, execution and completion without model access. It does not validate provider authentication, sandboxing or persistent interactive attachment.

## Install provider entries in the existing registry

This section is optional. Complete it before [running a coding agent](/v1.12/getting-started/first-agent/) or [preparing a shell with Codex installed](/v1.12/concepts/persistent-workspaces/#create-and-connect):

1. Find the existing shared registry, requiring exactly one matching ConfigMap:

   ```sh
   kubectl get configmaps -n "$PLATFORM_NAMESPACE" \
     -l app.kubernetes.io/component=ai-tool-registry,app.kubernetes.io/part-of=che.eclipse.org
   ```

2. Obtain the reviewed Codex provider entry and safe merge procedure through your administrator. Codex provider distribution remains a private-artifact gate; this site cannot supply a public download procedure. Install exactly `openai/codex:v0.163.0` with its complete bundle and tagged-digest injector references. Preserve unrelated registry entries. Do not manually download a CLI or replace digest pins to bypass unavailable artifacts. See [providers](/v1.12/guides/providers/) for ownership and alternatives.
3. Provision approved private per-user native Codex configuration and authentication in persistent HOME or reviewed CODEX_HOME. Validate login using the exact injected provider. Persistence in one Workspace does not automatically deliver credentials to new Task workspaces. Do not put keys in Agent parameters, Git or shared/headless namespace-wide personal Secret mounts. Stop here if there is no approved per-user delivery design.
4. Validate the provider's `workspace-write` sandbox on the actual platform without disabling isolation to make it work. OpenShift and upstream Che provider/auth/sandbox runs are separate validation gates.
5. Apply the trusted Codex prerequisites, in dependency order:

   ```sh
   kubectl apply -n "$WORKSPACE_NAMESPACE" \
     -f https://docs.k8s-autocode.dev/examples/v1.12/codex-runtime.yaml
   kubectl apply -n "$WORKSPACE_NAMESPACE" \
     -f https://docs.k8s-autocode.dev/examples/v1.12/environment.yaml
   kubectl apply -n "$WORKSPACE_NAMESPACE" \
     -f https://docs.k8s-autocode.dev/examples/v1.12/codex-agent.yaml
   kubectl get autocoderuntime codex -n "$WORKSPACE_NAMESPACE"
   kubectl get autocodeenvironment coding-tools -n "$WORKSPACE_NAMESPACE"
   kubectl get autocodeagent codex-coder -n "$WORKSPACE_NAMESPACE"
   ```

These prerequisites serve both the `codex-coder` Task and `codex-playground` Workspace journeys. Standard Codex needs no custom model endpoint. Keep optional custom models, MCP and credential synchronization for [next steps](/v1.12/guides/overview/).

## Cleanup and next steps

Have developers delete only their own Task/Workspace and review any retained DevWorkspaces. PVCs may be shared; do not delete namespaces or shared storage as tutorial cleanup. Administrator offboarding must drain executions and finalizers before removing owned scaffolding, preserving independent RBAC, Secrets and storage. Never force finalizers or delete CRDs as cleanup.

Record sanitized results, exact platform versions/architecture and image digests privately. Do not publish hostnames, identities, tokens, raw manifests or logs. [Platform evidence](/v1.12/operations/platforms/) distinguishes historical runs from current unverified paths; these instructions do not claim a live v1.12 installation or provider run.

Product v1.12.0, commit `348c649851c2daddeed1f0b3484e7d493c072152`.
