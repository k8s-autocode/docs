---
title: "Install through OLM"
description: "Install reviewed operator release assets, then use the shared enrollment and first-Task handoff."
---

## Common contract

This is an alternative to [direct installation](/v1.12/operations/installation/), not an additional step. Complete [platform and administrator prerequisites](/v1.12/getting-started/administrator/#platform-and-authority) first. Che/Dev Spaces, DWO, identity, routing and storage must already work. A provider and model credentials are not required for the first no-model Task.

Install once cluster-wide using **AllNamespaces**. OwnNamespace, SingleNamespace and MultiNamespace are unsupported. Never combine direct, Classic and OLM v1 ownership over the same resources.

### 1. Prepare reviewed assets and permissions

Obtain matching v1.12.0 release assets and `SHA256SUMS` through your authorized release distribution. Public availability remains a distribution gate; do not guess catalog URLs or use source access as a user workaround. Download authorization and image pull authorization are separate. Configure approved pull access for the catalog, bundle puller and workload nodes, retaining immutable digest identity.

Run commands in the directory containing the reviewed release assets. Verify the complete checksum-covered set before editing, with `shasum -a 256 -c SHA256SUMS` on macOS or `sha256sum -c SHA256SUMS` where available. Preserve verified originals separately from installation copies.

Keep installation namespace `autocode-system` for this first run. Review these fields in the installation copies:

- `k8s-autocode-operator-enrollment-policy.yaml`: all three policy/binding pairs must enforce `Deny`: `autocode-enrollment-administrators`, `autocode-workspace-deployments`, `autocode-workspace-pods`. Review administrator groups and exact bootstrap ServiceAccount username. A `cluster-admin` RBAC binding does not establish admission group membership.
- `k8s-autocode-operator-platform-rbac.yaml`: change the platform Role/RoleBinding namespace from `openshift-devspaces` to your actual platform namespace; leave installation-local roles and ServiceAccount subjects in `autocode-system`.
- For Classic, set `AUTOCODE_PLATFORM_NAMESPACE` in `k8s-autocode-olm-classic-subscription.yaml` under `spec.config.env`. For v1, set it in `k8s-autocode-olm-v1-cluster-extension.yaml` under `spec.config.inline.deploymentConfig.env`. Match the platform-reader namespace.
- Inspect the installed `editors-definitions` ConfigMap. The curated controller defaults to `che-code.yaml`. **If that key is absent, stop:** these examples do not expose an editor-key environment override. Obtain an administrator-reviewed operator distribution with the matching controller `--editor-key` argument, or choose direct installation before creating OLM resources. Do not patch an OLM-owned Deployment or rename platform editor entries as a workaround.
- Review catalog placement and subscription source fields against the approved OLM runtime. The Classic assets use a catalog in `openshift-marketplace`; do not assume that namespace exists on every cluster.

Do not apply a blanket namespace transform. Changing installation placement requires coherent Deployment/ServiceAccount subjects, Lease placement, policy-reader grants and the admission policy's exact bootstrap username. The workload identity has cluster discovery, not cluster Secret/exec grants; namespace bootstrap installs sensitive workload permissions only in enrolled namespaces. The v1 installer is a third, installation-authorized identity, not a workload runtime identity.

Choose **one** of the following runtimes. Apply the standalone complete admission set before either runtime can start controllers; an operator cannot repair its own administrator boundary.

## OLM Classic

### 2. Install with the approved Classic runtime

Use an existing administrator-approved Classic OLM installation. The shipped Subscription uses automatic InstallPlan approval; for a reviewed first install, set `spec.installPlanApproval: Manual` in the local Subscription before applying it.

```sh
kubectl create namespace autocode-system
kubectl apply -f k8s-autocode-operator-enrollment-policy.yaml
kubectl apply -f k8s-autocode-operator-platform-rbac.yaml
kubectl apply -f k8s-autocode-olm-classic-catalog-source.yaml
kubectl apply -f k8s-autocode-olm-classic-operator-group.yaml
kubectl apply -f k8s-autocode-olm-classic-subscription.yaml
kubectl get catalogsource autocode -n openshift-marketplace
kubectl get subscription,installplan,csv -n autocode-system
```

If the installation namespace already exists, review ownership instead of assuming a clean installation. The OperatorGroup omits `targetNamespaces`. Inspect catalog connection, Subscription/InstallPlan/CSV conditions and the requested permissions. Approve only the reviewed plan, using its actual name:

```sh
: "${INSTALL_PLAN:?Set the reviewed InstallPlan name}"
kubectl edit installplan "$INSTALL_PLAN" -n autocode-system
```

In the YAML editor, change only `spec.approved` to `true`, then save and exit. Do not approve unexpected privilege or image changes. Continue to verification below after OLM creates both Deployments.

## Upstream OLM v1

### 2. Install with the approved upstream runtime

The curated path targets upstream **OLM v1.8.0 with the standard Helm runtime**. Other versions and product-managed distributions are not interchangeable; later installer identity models require fresh permission review. Installing OLM itself is outside this procedure. Do not modify product-managed feature gates or install a second OLM to bypass policy.

```sh
kubectl create namespace autocode-system
kubectl apply -f k8s-autocode-operator-enrollment-policy.yaml
kubectl apply -f k8s-autocode-operator-platform-rbac.yaml
kubectl apply -f k8s-autocode-olm-v1-cluster-catalog.yaml
kubectl wait --for=condition=Serving=True clustercatalog/autocode --timeout=180s
kubectl apply -f k8s-autocode-olm-v1-installer-service-account.yaml
kubectl apply -f k8s-autocode-olm-v1-cluster-extension.yaml
kubectl get clusterextension autocode
```

If the installation namespace already exists, review its ownership. Inspect ClusterExtension conditions for resolution, permission or pull failures before proceeding. Its immutable `spec.namespace` selects installation placement only; omit `watchNamespace`. Catalog bundle references must retain immutable digests.

## Enrollment, migration and optional services

### 3. Verify and hand off the first Task

For either runtime:

```sh
kubectl get validatingadmissionpolicies \
  autocode-enrollment-administrators autocode-workspace-deployments autocode-workspace-pods
kubectl get validatingadmissionpolicybindings \
  autocode-enrollment-administrators autocode-workspace-deployments autocode-workspace-pods
kubectl rollout status deployment/k8s-autocode-namespace-controller \
  -n autocode-system --timeout=180s
kubectl rollout status deployment/k8s-autocode-controller \
  -n autocode-system --timeout=180s
```

Inspect policy type-check warnings/status and confirm all bindings enforce `Deny`. On failure, inspect OLM conditions and Pod Events privately; do not remove policy or digest pins to obtain readiness.

Return to [namespace enrollment](/v1.12/getting-started/administrator/#enroll-without-taking-over-identities), then apply the `readme-check` Runtime/Agent if needed and hand off the [installation check](/v1.12/operations/verify-installation/). That shared procedure owns enrollment and UID-bound readiness; there is no OLM tenant target list to update or controller restart for each new namespace. Complete its [optional Codex prerequisites](/v1.12/getting-started/administrator/#install-provider-entries-in-the-existing-registry) only when moving to real-provider work.

For an existing installation, use [upgrades and rollback](/v1.12/operations/upgrades/) rather than this first-install sequence. Pause submissions and drain executions before changing ownership. Privately back up objects, identity and RBAC; preserve CRDs, CRs, namespaces and PVCs. Resolve externally owned scaffolding conflicts deliberately, never by forging provenance or deleting tenant data. Enrollment removal drains executions and retains namespace/PVC data; do not force finalizers.

Keep [optional services](/v1.12/operations/optional-services/) disabled for the first Task. Later configure them through OLM-owned resources, not a direct-install overlay. Shared/headless execution does not establish working multi-user Che browser editors.

## Release scope

Product v1.12.0, commit `348c649851c2daddeed1f0b3484e7d493c072152`. These instructions do not claim a live OLM installation or provider run; see [platform evidence](/v1.12/operations/platforms/).
