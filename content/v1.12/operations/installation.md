---
title: "Install Autocode directly"
description: "Install reviewed release manifests with admission policy enabled before controllers start."
---

## Ownership and prerequisites

Use this procedure for a new direct installation, after completing the [administrator prerequisites](/v1.12/getting-started/administrator/#platform-and-authority). For an existing installation, use [upgrades and rollback](/v1.12/operations/upgrades/). For OLM, use [operator installation](/v1.12/operations/operator-installation/) instead; do not combine ownership models.

The commands below run in the directory containing the **reviewed v1.12.0 release assets**, not a source checkout. Obtain these files and their matching `SHA256SUMS` through your authorized release distribution:

- `k8s-autocode.yaml`: core CRDs, RBAC, admission policy and both controller Deployments.
- `k8s-autocode-operator-enrollment-policy.yaml`: the complete standalone admission set, also usable before direct installation.
- `k8s-autocode-operator-platform-rbac.yaml`: separately configurable platform-reader and installation-local roles.

Public artifact availability is still a distribution gate. Do not invent a release URL or image tag. Source access is not a workaround for missing published artifacts. Confirm the release tag/commit, publisher checksum provenance and image pull authorization independently. Keep immutable digest pins.

Verify the downloaded files **before editing them**, on macOS with:

```sh
shasum -a 256 -c SHA256SUMS
```

On systems with `sha256sum`, use `sha256sum -c SHA256SUMS`. Use the complete checksum-covered asset set; missing or mismatched files are not successful verification. Keep original verified assets separate from your reviewed installation copies.

### Configure the installation copies

Keep the default installation namespace `autocode-system` for this first installation. Set `PLATFORM_NAMESPACE` to the existing platform namespace. Review the YAML and edit only the relevant fields:

| File | Required review/customization |
| --- | --- |
| `k8s-autocode.yaml` | In Deployment `k8s-autocode-controller`, set the manager argument `--platform-namespace=…` to the real platform namespace and explicitly set `--editor-key=…` to a key present in its `editors-definitions` ConfigMap. Keep `--workspace-config=autocode`, separate ServiceAccounts and installation-local Leases. Review the embedded admission set against the standalone copy. |
| `k8s-autocode-operator-platform-rbac.yaml` | Change the platform Role and RoleBinding namespace from the shipped `openshift-devspaces` to the real platform namespace. Leave installation-local objects and ServiceAccount subjects in `autocode-system`. |
| Both policy copies | Keep the three policies/bindings consistent. Review the approved administrator groups and exact bootstrap username `system:serviceaccount:autocode-system:k8s-autocode-namespace-controller`. Any deliberate identity customization must be reflected in both copies. |

Do not apply a blanket namespace transform: platform, installation, tenant and cluster scopes differ. A non-default installation namespace also requires coordinated changes to all ServiceAccount subjects, policy usernames, policy-reader grants, Deployments and Lease placement. Workload discovery is cluster-wide; there is no watch-namespace flag.

The platform reader has scoped ConfigMap/CheCluster access and Deployment list access needed for dashboard discovery, not cluster-wide Secret access. The privileged namespace-bootstrap identity and workload identity must remain separate. Bootstrap grants workload permissions only in enrolled namespaces.

## Install administrator gates before controllers

Use an administrator authorized both by RBAC and by the admission group boundary. Kubernetes 1.30+ is required for the stable policy API. Apply the standalone boundary first:

```sh
kubectl create namespace autocode-system
kubectl apply -f k8s-autocode-operator-enrollment-policy.yaml
kubectl get validatingadmissionpolicies \
  autocode-enrollment-administrators autocode-workspace-deployments autocode-workspace-pods
kubectl get validatingadmissionpolicybindings \
  autocode-enrollment-administrators autocode-workspace-deployments autocode-workspace-pods
```

If the installation namespace already exists, review its ownership rather than treating an AlreadyExists response as evidence of a clean installation. Inspect policy type-check warnings/status and confirm each binding enforces `Deny` before proceeding. Enrollment policy protects namespace enrollment/provenance; the other two enforce final Deployment/Pod restrictions. Do not relax them to accommodate a failed agent sandbox. Controllers refuse startup when the complete enforcing boundary cannot be read.

Apply the separately scoped platform permissions, then the core installation:

```sh
kubectl apply -f k8s-autocode-operator-platform-rbac.yaml
kubectl apply -f k8s-autocode.yaml
kubectl rollout status deployment/k8s-autocode-namespace-controller \
  -n autocode-system --timeout=180s
kubectl rollout status deployment/k8s-autocode-controller \
  -n autocode-system --timeout=180s
```

The core file also includes the admission set; this is why its policies must agree with the standalone file. Do not apply optional interaction/workflow/MCP/broker manifests for the first Task.

If rollout fails, inspect the two Deployments' Pod Events and controller logs privately. Image pull errors require approved registry access; policy errors require administrator repair; platform discovery errors require matching namespace/editor configuration and scoped reader RBAC. A Ready controller does not validate developer RBAC or workspace execution.

## Enroll and verify a namespace

Continue at [Enroll without taking over identities](/v1.12/getting-started/administrator/#enroll-without-taking-over-identities). That is the single onboarding procedure for enrollment, UID-bound readiness and the no-provider Task handoff. Do not submit work before readiness matches the actual Namespace UID.

The namespace-local `autocode` workspace configuration must preserve persistent home and platform CA/routing/storage defaults, forbid privilege escalation, drop ALL capabilities and restrict identity/security overrides. Externally owned conflicting scaffolding blocks adoption rather than being overwritten. See the [workspace configuration example](/examples/v1.12/workspace-config.yaml) and [repository devfile boundary](/v1.12/concepts/repository-devfiles/).

## Configure credentials and launch

No model credential or provider is needed for [the installation check](/v1.12/operations/verify-installation/). Apply only its `readme-check` Runtime/Agent prerequisites if the developer lacks configuration-write permission.

For real Codex work, complete the [optional provider preparation and codex-coder prerequisites](/v1.12/getting-started/administrator/#install-provider-entries-in-the-existing-registry) before launching. Never store credentials in Runtime parameters. Shared/headless namespaces must not blanket-mount personal Secrets. Watched mount changes can restart Pods and destroy tmux; finish or cancel Tasks before changes.

Trusted completion credentials remain controller/helper-only. Interaction, MCP, event listeners and credential brokers have distinct authentication/TLS boundaries and belong in [advanced next steps](/v1.12/guides/overview/), not installation prerequisites.

## Platform evidence

[Recorded validation](/v1.12/operations/platforms/) separates historical platform runs from current provider, Workspace and credential-sync gates. These instructions are not a claim of a live v1.12 run or universal Kubernetes support.

## Release scope

Product v1.12.0, commit `348c649851c2daddeed1f0b3484e7d493c072152`.
