---
title: "Install through OLM"
description: "Choose OLM Classic or the pinned upstream OLM v1 path without mixing controller ownership."
---

## Common contract

Install once cluster-wide using AllNamespaces only. OwnNamespace, SingleNamespace and MultiNamespace are not supported. Do not combine direct manifests, Classic and OLM v1 over the same resources. Che/Dev Spaces, DWO, registry providers, identity, routing and storage must already exist; complete [administrator preparation](/v1.12/operations/installation/).

Obtain matching release assets and SHA256SUMS from the administrator-approved artifact distribution for the release identified below. Download availability and image pull authorization are separate from source provenance. The commands below run in the directory containing those reviewed assets. Inspect namespace, platform namespace, exact administrator identity and image/catalog digests before applying; do not strip digest pins to bypass private-image pull failures. Configure registry access for the catalog, bundle puller and workload nodes separately.

The controller image supplies separate workload and namespace-bootstrap Deployments/ServiceAccounts. Both Lease namespaces are installation-local. The workload identity has cluster discovery, not cluster Secret/exec. Bootstrap installs sensitive workload grants only into enrolled namespaces. The v1 installer is a third identity with installation authority, not a workload runtime identity. Label-filtered caches are not authorization boundaries.

## OLM Classic

Use an administrator-approved Classic runtime. Prepare all release assets locally and customize their existing namespace/platform fields together, not through a blanket namespace transform.

```sh
kubectl create namespace autocode-system
kubectl apply -f k8s-autocode-operator-enrollment-policy.yaml
kubectl apply -f k8s-autocode-operator-platform-rbac.yaml
kubectl apply -f k8s-autocode-olm-classic-catalog-source.yaml
kubectl apply -f k8s-autocode-olm-classic-operator-group.yaml
kubectl apply -f k8s-autocode-olm-classic-subscription.yaml
kubectl get csv,installplan -n autocode-system
kubectl rollout status deployment/k8s-autocode-controller -n autocode-system
kubectl rollout status deployment/k8s-autocode-namespace-controller -n autocode-system
```

The OperatorGroup omits targetNamespaces. Review InstallPlans/CSV Conditions before approval, especially privilege changes. This procedure is not a claim that the current product console/runtime was exercised.

## Upstream OLM v1

The curated path targets upstream v1.8.0 with the standard Helm runtime. Other OLM versions and product-managed distributions are not interchangeable; later installer identity models require fresh permission review. Do not alter product-managed feature gates or install a second OLM to bypass policy.

```sh
kubectl create namespace autocode-system
kubectl apply -f k8s-autocode-operator-enrollment-policy.yaml
kubectl apply -f k8s-autocode-operator-platform-rbac.yaml
kubectl apply -f k8s-autocode-olm-v1-cluster-catalog.yaml
kubectl wait --for=condition=Serving=True clustercatalog/autocode --timeout=180s
kubectl apply -f k8s-autocode-olm-v1-installer-service-account.yaml
kubectl apply -f k8s-autocode-olm-v1-cluster-extension.yaml
kubectl get clusterextension autocode
kubectl rollout status deployment/k8s-autocode-controller -n autocode-system
kubectl rollout status deployment/k8s-autocode-namespace-controller -n autocode-system
```

ClusterExtension spec.namespace is immutable installation placement, not a workload watch target. Omit watchNamespace. Set platform environment through the curated config.inline.deploymentConfig.env mechanism. Published catalog bundle references must retain immutable digest identity. These are instructions, not proof of an executed live installation.

## Enrollment, migration and optional services

Adding an enrolled namespace does not change an OLM target list or restart controllers. For migration from older namespaced installations, pause submissions and drain work, privately back up objects/identity/RBAC, remove obsolete Agent workspaceUser declarations, administrator-enroll intended namespaces and resolve externally owned scaffolding conflicts deliberately. Do not forge provenance or delete tenant data. Preserve CRDs, CRs, namespaces and PVCs while changing installation ownership under review.

Only resume after namespace readiness equals its actual UID. Enrollment removal drains execution and removes owned scaffolding, retaining namespace/PVC data. Shared/headless execution does not imply shared Che browser support.

[Optional interaction](/v1.12/operations/optional-services/) is configured through the OLM-owned controller, not a direct-install overlay. Apply the standalone complete admission set before either runtime starts; the operator cannot repair its own administrator boundary.

## Release scope

Product v1.12.0, commit `348c649851c2daddeed1f0b3484e7d493c072152`. Implementation and recorded validation are distinct; a procedure is not a claim that it was executed on every platform.
