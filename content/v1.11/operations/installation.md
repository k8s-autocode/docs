---
title: "Installation and administrator preparation"
description: "Prepare an existing platform, install matching release artifacts and enroll namespaces with explicit access boundaries."
---

## Ownership and prerequisites

Autocode does not install Eclipse Che, OpenShift Dev Spaces, DevWorkspace Operator, identity, routing, TLS, storage or the shared AI Tool Registry. Prepare these through the platform's supported procedures first. Use the [administrator quickstart](/v1.11/getting-started/administrator/) for the curated release installation path; read this page before enabling user work.

Inventory one ready CheCluster, one labeled shared registry ConfigMap and the installed editor definitions in the platform namespace. Select the real editor key explicitly: historical Dev Spaces used che-code.yaml, upstream Che used che-code-latest.yaml. A missing key is an error, not permission to invent an editor. The dashboard URL is required; plugin registry URL may be empty. Workload discovery is cluster-wide and leader Leases remain in the installation namespace.

Set your existing platform namespace, then inspect metadata without sharing full objects:

```sh
: "${PLATFORM_NAMESPACE:?Set the existing platform namespace}"
kubectl get checlusters.org.eclipse.che -n "$PLATFORM_NAMESPACE"
kubectl get configmaps -n "$PLATFORM_NAMESPACE" \
  -l app.kubernetes.io/component=ai-tool-registry,app.kubernetes.io/part-of=che.eclipse.org
kubectl get configmap editors-definitions -n "$PLATFORM_NAMESPACE"
```

Use [provider guidance](/v1.11/guides/providers/) to merge approved entries into that existing registry. Validate image architecture, native libraries and tool dependencies against the installed editor; workspace readiness does not establish model compatibility.

## Install administrator gates before controllers

Use matching CRDs, manifests and immutable controller images from the release identified below. Do not apply a later minor's API example to older CRDs. Release installation artifacts may require authorized distribution access; obtain the reviewed bundle from your administrator rather than relying on private source links. Do not mix direct Deployment management with an OLM-owned installation.

The complete fail-closed admission set is required: autocode-enrollment-administrators, autocode-workspace-deployments and autocode-workspace-pods, with enforcing Deny bindings. The supplied mechanism requires Kubernetes 1.30 or later; this is a prerequisite, not a compatibility certification. Controllers refuse startup if these gates cannot be read. Policy installation/repair is administrator-owned; OLM does not make the enrollment-policy prerequisite disappear.

Restrict enrollment mutation to the approved administrator group and exact bootstrap identity. RBAC cluster-admin does not by itself establish the admission group identity. If the installation namespace changes, update ServiceAccount subjects, bootstrap username and policy-reader grants coherently. Use separate namespace-bootstrap and workload identities; running both under a broad administrator kubeconfig is not least-privilege evidence.

## Enroll and verify a namespace

For an approved existing namespace, an administrator may label it:

```sh
kubectl label namespace example-team autocode.k8s-autocode.dev/enabled=true
kubectl get namespace example-team \
  -o jsonpath='{.metadata.uid}{"\n"}{.metadata.annotations.autocode\.k8s-autocode\.dev/ready}{"\n"}'
```

The ready marker must equal the actual Namespace UID; inspect Events and namespace-controller diagnostics on conflict. Label-only enrollment preserves external human RBAC and Che ownership and synthesizes no enrollment CR. Declarative AutocodeNamespace enrollment instead records Created/Adopted provenance and explicit users/groups. Removing the label does not disable a namespace while its enrollment CR remains authoritative. Never reassign personal ownership while workspaces or credentials remain.

The namespace-local autocode workspace configuration must persist user home, forbid privilege escalation, drop ALL capabilities with none added, and restrict Pod/container overrides of identity/security settings before repository bootstrap. Preserve platform CA, routing and storage defaults. An existing externally owned object blocks adoption rather than being overwritten. Use the [workspace configuration example](/examples/v1.11/workspace-config.yaml) and [devfile boundary](/v1.11/concepts/repository-devfiles/).

## Configure credentials and launch

Provision private model/Git mounts and non-secret model configuration before starting work. Runtime parameters may hold endpoint/model choices, never credentials. Shared/headless namespaces must not blanket-automount personal Secrets. Only explicitly materializable Secrets may supply artifacts or MCP values. Watched mount changes can restart Pods and destroy tmux; finish or cancel Tasks first and plan recovery.

Trusted completion credentials remain controller/helper-only; never mount them into a workspace. The optional interaction service, MCP service, event listener and credential broker have distinct authentication/TLS boundaries and are not needed for core process execution. See [MCP deployment](/v1.11/guides/mcp/), [events](/v1.11/concepts/runtime-events/) and [credential sync](/v1.11/guides/credential-sync/).

Create trusted Runtime/Environment/Agent declarations, then use the [developer quickstart](/v1.11/getting-started/developer/). Require namespace UID-bound readiness, final Pod security/identity and actual authenticated tool execution, not just a Ready editor.

## Platform evidence

[Recorded validation](/v1.11/operations/platforms/) distinguishes older live OpenShift/upstream Che flows from new provider, Workspace, CLI and credential-sync gates. Do not infer universal Kubernetes support from API portability. Follow the [upgrade and rollback procedure](/v1.11/operations/upgrades/) for release changes.

## Release scope

Product v1.11.0, commit `ab222644ea4f6f92e0294423cd51036deac3cb02`. Implementation and recorded validation are distinct; a procedure is not a claim that it was executed on every platform.
