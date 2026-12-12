---
title: Administrator quickstart
description: Prepare an existing Che platform and establish explicit publication and live-validation gates
---

# Administrator quickstart

Release **v1.11.0**, commit `ab222644ea4f6f92e0294423cd51036deac3cb02`. **Public first-run installation is blocked until matching controller images, CRDs, RBAC, admission policy and release manifests are publicly obtainable.** A source tag or private release is not a public installation artifact. This page does not invent an image URL, publish credentials or require private source access as a user workaround. Obtain a reviewed distribution from the administrator/release publisher before proceeding; verify its product tag, commit, image digests and checksums locally. The developer examples are public, but are not an installation bundle.

## Platform and authority

Start with a working OpenShift Dev Spaces or upstream Eclipse Che plus DevWorkspace Operator. Autocode does not install them or provision their storage, TLS, routing or identities. Kubernetes 1.30+ admission-policy support is required by these releases. Historical source records identify Dev Spaces 3.30.2 / Kubernetes 1.34.9 amd64 and upstream Che 7.122.0 / DWO 0.43.0 / Kubernetes 1.35.9 arm64. Those records do not validate the current provider migration or this quickstart end to end; upstream Che and OpenShift provider/auth/sandbox runs must each be recorded independently.

Use an administrator identity for installation/enrollment and your intended developer identity for the later Task. The namespace controller and workload controller must use separate scoped identities, not an administrator kubeconfig. Administrator group membership for admission is distinct from a `cluster-admin` RBAC binding. Only `system:masters` or the explicitly managed `autocode-administrators` group may mutate enrollment declarations under the shipped policy; customize that boundary deliberately if your platform uses another approved group.

Inventory privately, without publishing full objects:

```sh
: "${PLATFORM_NAMESPACE:?Set the existing platform namespace}"
: "${CONTROLLER_NAMESPACE:?Set the reviewed installation namespace}"
: "${WORKSPACE_NAMESPACE:?Set the approved target namespace}"
kubectl get checlusters.org.eclipse.che -n "$PLATFORM_NAMESPACE"
kubectl get configmap editors-definitions -n "$PLATFORM_NAMESPACE"
kubectl get configmaps -n "$PLATFORM_NAMESPACE" -l app.kubernetes.io/component=ai-tool-registry,app.kubernetes.io/part-of=che.eclipse.org
kubectl get storageclasses
kubectl get crd devworkspaces.workspace.devfile.io
```

Require one ready CheCluster and exactly one existing labeled AI Tool Registry. Inspect installed editor keys and select explicitly: historical Dev Spaces used `che-code.yaml`, upstream Che `che-code-latest.yaml`. Do not infer the key from the distribution name. Verify storage provisioning, persistent private user home/projects, editor/CLI architecture compatibility, Git availability, DNS, approved egress and trusted routing certificates. A ready platform is not evidence that a specific provider/model works.

## Install only reviewed release artifacts

When public artifacts become available, use a checksum-verified matching bundle and reviewed platform/installation namespace configuration. A supported direct distribution includes both Deployments, CRDs, split RBAC and all fail-closed admission policies/bindings. Apply the admission boundary **before** starting controllers. Required Deny policy/binding pairs are `autocode-enrollment-administrators`, `autocode-workspace-deployments` and `autocode-workspace-pods`; both controllers refuse startup when the complete enforcing boundary cannot be read. Install the exact bootstrap ServiceAccount username in policy, installation Lease permissions, platform reader Role/Binding and namespace-scoped workload permission template. Never bind the technical workload role to humans.

Set workload platform namespace, explicit installed editor key, workspace-config name `autocode`, and installation namespace consistently. Discovery is cluster-wide; do not invent a watch-namespace flag. A global namespace transform is unsafe because installation/platform/tenant scopes differ. The platform reader needs namespace-scoped Deployment list for resolved dashboard defaults, not cluster-wide Secret access.

OLM is an alternative only with matching published bundle/catalog and separately applied enrollment policies/platform RBAC. Do not install direct manifests over an OLM-owned controller. Public artifact unavailability blocks both approaches equally; no guessed catalog or container tag is provided here.

After applying your verified bundle:

```sh
kubectl rollout status deployment/k8s-autocode-namespace-controller -n "$CONTROLLER_NAMESPACE" --timeout=180s
kubectl rollout status deployment/k8s-autocode-controller -n "$CONTROLLER_NAMESPACE" --timeout=180s
kubectl get validatingadmissionpolicies,validatingadmissionpolicybindings
```

Check actual deployed names against the distributed manifest. Keep optional HTTPS interaction/MCP/completion-helper services disabled for the no-push quickstart; they are not prerequisites for native editor or Kubernetes terminal attachment.

## Enroll without taking over identities

For an existing approved namespace, label adoption preserves independent human RBAC and Che ownership:

```sh
kubectl label namespace "$WORKSPACE_NAMESPACE" autocode.k8s-autocode.dev/enabled=true
kubectl get namespace "$WORKSPACE_NAMESPACE" -o jsonpath='{.metadata.uid}{"\n"}{.metadata.annotations.autocode\.k8s-autocode\.dev/ready}{"\n"}'
kubectl get events -n "$WORKSPACE_NAMESPACE" --sort-by=.metadata.creationTimestamp
```

Wait until the two printed values match. Labeling grants no human access. Alternatively create an administrator-owned cluster-scoped `AutocodeNamespace` whose metadata.name is the actual target namespace and `spec.access.users`/`groups` are the intended platform subjects. Exactly one real user and no groups is personal; multiple users, any groups or empty access is shared/headless. Do not use a fabricated Che owner or reassign a live namespace with credentials. The CR reports Created/Adopted and the observed UID, and is authoritative while present. Shared execution does not imply a validated multi-user browser editor.

Bootstrap creates the restricted namespace-local `autocode` DevWorkspaceOperatorConfig and technical scaffolding. External-name/ownership conflicts block adoption; do not overwrite or forge ownership. [Workspace configuration reference](/examples/v1.11/workspace-config.yaml) shows restrictions, not a replacement for your real routing, CA and storage defaults. Keep service-account/host/security-context/hostPath override restrictions, container privilege escalation disabled, dropped ALL capabilities and persistent home. Raw Deployment/Pod policy also enforces final restricted workloads; never relax it for an agent sandbox failure.

## Install provider entries in the existing registry

Follow the authoritative [OMP provider](https://github.com/phbergsmann/che-omp-ai-tool) safe merge/release procedure. Codex provider distribution is currently a private-artifact blocker: obtain its reviewed registry entry and matching safe merge instructions through your administrator; no publicly accessible provider instructions are available here. Preserve unrelated registry entries. Select exactly `oh-my-pi/omp:v18.12.6` and/or `openai/codex:v0.163.0` after confirming the corresponding entries are actually installed. Preserve provider-supplied tagged-digest injector references. If the provider asset is not publicly available, stop at that separate publishing gate instead of downloading a CLI manually.

OMP uses init injection; Codex uses bundle injection, including companion executables/resources. Providers own packaging, multiarchitecture injector images and upstream updates. Che owns shared registry/editor/security/storage. Autocode consumes the selected entry and implements equivalent injection in programmatically generated DevWorkspaces; a dashboard selection does not inject a tool into an unrelated Autocode workspace. There is no independent Autocode registry and no agent download fallback.

Prepare native model configuration/authentication privately before autonomous launch. Standard Codex needs no custom model endpoint. Keep native auth/config in private per-user persistent HOME or reviewed CODEX_HOME; validate login and sandbox behavior with the exact injected provider. Persistence over restart of one Workspace is not persistence into every new Task workspace. Do not mount personal credentials indiscriminately into a shared/headless namespace, commit Secrets, or use Agent parameters for keys. Namespace-wide Che mounts may reach all applicable containers. An existing approved per-user credential delivery design is a prerequisite; the quickstart does not invent one. Custom model profiles require separate protocol/model validation.

Verify `bash`, `timeout` and `git` in the final development container. For tmux, either supply a working executable or check the [automatic setup prerequisites](/v1.11/guides/runtime-authoring/#automatic-tmux-setup). In disconnected environments include tmux in the image. Verify a shell-only Workspace before asking developers to run a Task. The [v1.7.0 Dev Spaces trial](/v1.11/operations/platforms/#dev-spaces-3315-shell-trial) predates automatic setup. Do not manually install OMP or Codex.

## Verify as the intended developer

Switch to the intended user through your normal authentication mechanism, verify namespace-only RBAC, then follow the [developer quickstart](/v1.11/getting-started/developer/) with the same public pinned-source Task and persistent Workspace. Do not run that path under cluster-admin as proof of developer permissions. Browser identity must be the namespace's real Che user; Kubernetes exec identity is separately authorized by RBAC. Verify denial for an unrelated user without broadening permissions to make attachment pass.

Record sanitized evidence: product tag/ab222644ea4f6f92e0294423cd51036deac3cb02, exact Che/DWO/Kubernetes versions and architecture, provider/tag/resolved image digest, namespace readiness match (not raw identity), intended-user RBAC outcomes, Task completion policy/evidence/result, Workspace start/attach/detach/stop/start, cleanup and denied unauthorized access. Do not publish hostnames, tokens, private paths or raw manifests/logs.

OpenShift Dev Spaces provider/auth/sandbox Task completion and persistent Workspace attachment remain **unverified**, and upstream Che is separately **unverified** for this exact path. Static schema/reference validation cannot satisfy those live gates. An approved disposable Che/Kubernetes environment can exercise upstream behavior; it cannot substitute for the requested real OpenShift proof. Private artifact access is a publishing blocker, not evidence that users must gain private repository access.

## Cleanup and next steps

Developer cleanup deletes only their Task/Workspace and unused user-owned configuration. Retained Task DevWorkspaces require deliberate review/deletion; PVCs may be shared. Do not delete namespaces or shared storage. Offboarding is a separate administrator drain: remove label-only enrollment or delete its authoritative AutocodeNamespace, let executions/finalizers drain, and preserve independent RBAC/Secrets/storage. Do not force finalizers or delete CRDs as cleanup. See the [developer example inventory](/v1.11/getting-started/developer/#example-migration-inventory) for maintained/archived examples and the [Task API](/v1.11/api/autocodetask/) for release-specific completion fields.
