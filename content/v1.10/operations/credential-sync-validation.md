---
title: "Credential synchronization live-boundary validation"
description: "Validate credential synchronization on a disposable installed platform without real provider credentials."
---

This opt-in test exercises the installed DevWorkspace Operator (DWO), actual Workspace Pods, a real HTTPS broker Deployment, Kubernetes TokenReview, and a pre-created Secret. It does not replace DWO with the lightweight Pod fixture.

**Run only on a disposable, isolated test installation. Never point it at a shared cluster, a user's Dev Spaces installation, or real credential storage.** No provider login, external model invocation, local credential file, or production broker is needed or used. `E2E_DISPOSABLE_CLUSTER=1` is an explicit operator attestation, not automatic proof that a cluster is disposable.

This is an optional implementation-contributor validation procedure, not a prerequisite for using the public documentation. Its source-local build/test commands require an authorized controller source checkout, which is currently access-controlled. Operators without that access should obtain matching prebuilt disposable fixture/controller images and arrange the test with their administrator; no private repository URL is required reading.

## Prerequisites

- A disposable Kubernetes/OpenShift installation with a real, installed DWO and Che/Dev Spaces platform configuration. Install the current Autocode CRDs, including `AutocodeRuntime.spec.credentialSync`, before this test. The test does not install or update CRDs in real-DWO mode.
- An explicit test kubeconfig and context. There is no fallback to the current/default context. Use test-only credentials with permission to create/delete temporary namespaces, namespaced workloads, Secrets, ConfigMaps, RBAC, and the scoped admission-policy resources used by the existing real-DWO harness. The harness also creates temporary cluster RBAC for TokenReview and temporarily binds the disposable controller to the installed platform-reader Role. These are test administrator permissions, not the broker's runtime permissions.
- The platform namespace and installed platform-reader Role (`k8s-autocode-platform-reader` by default). Override the latter with `E2E_PLATFORM_READER_ROLE` when necessary.
- Storage for the existing harness's disposable 40Gi common PVC. Set `E2E_STORAGE_CLASS` if the installation has no suitable default.
- `kubectl` and Go matching this repository. All Pod exec calls are non-interactive and supply the explicit test kubeconfig, context, and generated namespace.
- Two reachable, separately built images for the cluster's architecture: the deterministic real-DWO fixture and the current controller image. The latter must contain the common `/credential-sync` binary, used as broker, sidecar, and staged development-container adapter. The test does not build/push images.

Build and push to a disposable registry/project, for example:

```sh
export E2E_FIXTURE_IMAGE=registry.example.invalid/disposable/autocode-fixture:credential-sync
export E2E_CREDENTIAL_SYNC_IMAGE=registry.example.invalid/disposable/autocode-controller:credential-sync

docker build -f tests/e2e/fixture/Dockerfile.real-dwo -t "$E2E_FIXTURE_IMAGE" tests/e2e/fixture
docker push "$E2E_FIXTURE_IMAGE"
docker build --target controller -t "$E2E_CREDENTIAL_SYNC_IMAGE" .
docker push "$E2E_CREDENTIAL_SYNC_IMAGE"
```

Replace the illustrative registry with the disposable installation's reachable registry. For OpenShift internal-registry images, `E2E_FIXTURE_PULL_NAMESPACE` and `E2E_CREDENTIAL_SYNC_PULL_NAMESPACE` optionally name their disposable build projects. The test temporarily grants only the generated namespace's ServiceAccounts `system:image-puller` access there and removes those bindings afterward. Do not name production build projects.

## Run the scoped test

```sh
export E2E_KUBECONFIG=/absolute/path/to/disposable-test-kubeconfig
export E2E_CONTEXT=disposable-test-context
export E2E_PLATFORM_NAMESPACE=disposable-platform-namespace

E2E_CREDENTIAL_SYNC=1 E2E_REAL_DWO=1 E2E_DISPOSABLE_CLUSTER=1 \
  go test -tags=e2e ./tests/e2e \
  -run '^TestCredentialSyncLiveBoundary$' -timeout 45m -count=1 -v
```

The generated namespace remains unenrolled in any installed Autocode controller. The harness runs the current reconcilers in-process with its existing namespace-only admission read projection; actual namespaces, DevWorkspaces, owned DevWorkspaceTemplates, identity resources, Pods, project clone, exec, and DWO transformations are real. No controller Deployment is installed. It passes the same administrator settings as the controller flags `--credential-broker-url`, `--credential-sync-image`, and `--credential-broker-ca-configmap` through `workspace.Config`.

The test deploys its own broker Service/Deployment and self-signed test TLS trust in the generated namespace, using the shipped broker manifests. Its single logical `codex` key maps only to that namespace's pre-created empty `autocode-codex-auth` Secret and `auth.json` data key. Only the dedicated `credential-fixture` ServiceAccount in that namespace is allowlisted. Broker RBAC is checked for named-Secret `get/update` and TokenReview `create`; no Secret `create/list` permission is granted to the broker. Dedicated allowed/denied probe Pods use real Pod-bound, audience-specific projected tokens. No bearer token is copied to the host or logged.

Cleanup deletes Workspace CRs through normal finalizers, removes temporary RBAC/admission resources, and deletes the generated namespaces. If the test process is forcibly killed, inspect and remove only its generated `autocode-e2e-*` resources in the disposable installation; never delete existing user namespaces or credentials.

## Assertions

The test must observe actual bootstrap Pods, not merely a rendered template. It fails if it cannot observe that boundary, or if bootstrap Pods contain a broker token, credential mount, or sync sidecar. Before any managed shell is available, final Pods must have the verified DWO ownership chain, status-recorded Pod UID, approved sync image, memory-backed Pod-local credential volume, and a dedicated read-only broker-token mount visible only to the sidecar. The credential memory volume must be writable only in the selected development container and sidecar, at the exact dedicated path without subpaths; other regular/init containers must not receive it or the broker token. Normal development-container Kubernetes API authentication is checked separately.

The actual sidecar must not mount `/home/user`, `/projects`, their ancestors/descendants, any PVC, or the selected agent's home/project volume under an alternate path or block-device alias. Secret mounts and arbitrary private automounts are also rejected; only the dedicated credential volume/token/CA and the platform's public workspace metadata, Autocode editor ConfigMap, and normal projected Kubernetes API identity are allowed. This is a live regression check for upstream DWO automatically appending persistent-home mounts to every container: correct rendered contributions alone do not satisfy it.

DWO can apply namespace automounts after per-container overrides. Autocode's final-Pod gate refuses adapter startup when those introduce an unapproved private mount, but that refusal cannot undo a mount already placed in the Pod by the platform. This test requires a clean disposable scope and checks actual mounts; it does not prove that the gate prevents initial exposure under arbitrary administrator-controlled admission/automount policies.

It then verifies:

1. A configured but empty Secret allows both independent managed-shell Workspaces to start without inventing credential bytes. No external agent is launched.
2. A synthetic native write to Workspace A's `/home/user/.codex/auth.json` persists to the configured Secret and propagates to Workspace B.
3. An atomic temporary-file rename in B propagates back to A, with `0600` permissions. Separate native `config.toml` and `auth.lock` files are preserved and are not synchronized.
4. A stale broker PUT returns `409` and cannot overwrite the newer persisted generation. Unconfigured logical keys, a Secret name used as a logical key, a non-allowlisted ServiceAccount, and missing authentication are rejected.
5. Deleting the broker Pod creates a new broker process without losing Secret bytes; existing Workspaces continue propagating a subsequent synthetic rotation.
6. Deleting both original Workspaces removes their actual DevWorkspaces and Pods without deleting the credential Secret. Another broker restart with no Workspaces does not lose the stored generation. A fresh owner/DW/Pod consumes it before its managed shell is available and does not inherit the deleted Workspaces' unrelated native config or lock file.
7. Synthetic payloads and their encodings do not appear in inspected Workspace/Task status, Runtime/Agent objects, ConfigMaps, Pod specs, DevWorkspaces/templates, controller logs, or started-container logs. Probe and file-mutation commands suppress their output. Failures never print payloads, response bodies, or bearer tokens.

## Evidence and limits

| Boundary | Status |
| --- | --- |
| Scoped E2E package compilation and opt-in-disabled test | Passed locally; live test skipped without opt-in |
| Kubernetes transport, separate from DWO | Passed on disposable Kind: real projected tokens and TokenReview, Codex CLI v0.163.0 file-backed login with a synthetic API key, propagation between two Pods, native rename, and `codex login status` in a fresh Pod after both originals and the broker Pod were removed |
| OpenShift Dev Spaces with installed DWO | Pending disposable-installation execution |
| Upstream Eclipse Che with installed DWO | Pending disposable-installation execution |
| Actual final-Pod sidecar home/PVC isolation, memory volume and token mount regression | Included in both platform runs above; live execution pending |
| Live provider OAuth login/refresh | Not performed; no personal credential or external model was used |

A successful synthetic run proves opaque-byte synchronization and the tested Kubernetes/DWO boundary, not a provider OAuth contract. Two Workspaces are live concurrently, but writes in this procedure are sequenced to test propagation and deterministic stale-version rejection. This is not evidence that simultaneous provider refresh requests are safe. The broker performs no provider-specific refresh: Kubernetes resourceVersion/CAS protects persisted generations, not concurrent OAuth exchanges. The file adapter's conflict policy preserves conflicting generations for explicit reconciliation instead of blindly overwriting a newer value. A crash after provider rotation but before upload can still strand an older stored generation. Validate those operational limitations separately before trusting a real login.

## Release scope

Product v1.10.0, commit `f62cf1c47dd354464af2e71d715e97d068bab3fb`. Implementation and recorded validation are distinct; a procedure is not a claim that it was executed on every platform.
