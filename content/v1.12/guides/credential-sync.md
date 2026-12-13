---
title: "Reuse a Codex login across workspaces"
description: "Opt trusted identities into opaque native credential-file synchronization."
---

Normally, each new Task or Workspace has its own home and its own login. Enable credential sync **only for workloads that should be able to act as the same provider account**. It is not a general cluster login service. The Runtime chooses a logical key and one native file. An administrator chooses the broker, the Secret and the identities that can read and replace that key. Neither the controller nor the broker performs OAuth or refreshes tokens.

## Install the optional broker

Use the matching release controller image containing `/credential-sync`. Images before v1.7.0, including v1.6.2, do not contain this binary. Use an immutable deployed image digest for the broker and sidecar. The broker is independent of Task and Workspace lifecycles; do not install it in a namespace controlled by workspace users.

1. In `autocode-system`, provision a TLS serving Secret named `autocode-credential-broker-tls` (`tls.crt`, `tls.key`) whose certificate covers `autocode-credential-broker.autocode-system.svc`. Use your cluster certificate management process. Do not disable TLS verification.
2. Pre-create an **empty, private** Secret `autocode-codex-auth` in that namespace. Do not attach DWO auto-mount or Autocode materialization labels. Do not mount this Secret in any Pod. Leave the data key absent for first login. Never put a real login in a manifest, command argument, terminal transcript or issue.
3. Create the broker ConfigMap in the same namespace. The outer manifest is YAML. The broker reads the `config.json` file inside it as JSON. Replace the example workspace namespace and ServiceAccount with an explicitly approved private identity. Do not use a general-purpose default account.

```yaml
apiVersion: v1
kind: ConfigMap
metadata:
  name: autocode-credential-broker
  namespace: autocode-system
data:
  config.json: |
    {
      "keys": [{
        "key": "codex",
        "namespace": "autocode-system",
        "secret": "autocode-codex-auth",
        "dataKey": "auth.json",
        "callers": [{"namespace": "my-private-workspaces", "serviceAccount": "codex-private"}]
      }]
    }
```

4. Obtain `k8s-autocode-credential-broker.yaml` and its matching checksum from the administrator-approved release distribution, inspect its image digest and namespace/RBAC/configuration, then apply that local release file after preparing steps 1–3. The source Kustomize overlay is an optional equivalent for authorized implementation contributors, not required public reading. The Service stays cluster-internal. The broker can create TokenReviews and get/update **only the named Secret**; it cannot list or create Secrets. For another key, provision a separate Secret and explicitly extend the namespaced Role and mapping. Restart the broker after changing its configuration or TLS material.
5. Configure the workload controller with `--credential-sync-image=<approved image digest>` and `--credential-broker-url=https://autocode-credential-broker.autocode-system.svc:8443`. For a private issuing CA, set `--credential-broker-ca-configmap=autocode-broker-ca` and create an administrator-controlled ConfigMap of that name in each participating workspace namespace with the public CA under `ca.crt`. Never put a CA private key or the broker's serving key in a workspace.
6. Restrict who may create Pods with the allowlisted ServiceAccount, request tokens for it, exec in its Pods, modify its Runtime/devfiles, or administer its namespace. Anyone with such access may be able to use or change the shared login. Protect Secret backups and enable encryption at rest. Configure network policy appropriate to your cluster. A Pod-bound token identifies a Pod, not an individual container or human user.

## Opt in a Runtime

Add the following to the existing Codex Runtime's `spec` (retain its installed tool tag and launch configuration). Set `cli_auth_credentials_store = "file"` in its Codex configuration and select the approved `spec.serviceAccount.name` on each Task or Workspace. `/home/user/.codex/auth.json` assumes the standard Codex home. Use a distinct per-user key/ServiceAccount when sharing a login is not intended.

```yaml
credentialSync:
  - type: file
    config:
      key: codex
      path: /home/user/.codex/auth.json
      direction: Bidirectional
      mode: "0600"
```

The native-path adapter runs in the selected execution container and exchanges only configured files with the sidecar. A sidecar watching a symlink alone would lose track of an agent that replaces the link with a rename. The adapter does not transfer the rest of the Codex home, its model configuration, sessions, skills, or `auth.lock`. The agent keeps its normal Kubernetes API access; the broker transport uses a separate Pod-bound token with its own audience. Startup distinguishes a successful fetch of an uninitialized key from a failed fetch. A failed fetch must not start an agent as if this were first login.

Use lowercase DNS-label keys. Credential targets must be under `/home/user`,
outside Autocode's reserved state, and must not overlap another file or artifact
target. Never place a login in `/projects`: a Task can publish that checkout.
The sidecar and development process must run as the same Pod-assigned user, not
necessarily a fixed UID. The staged executable, socket and files are private to
that user; fix incompatible platform UID or mount settings rather than making
the files world-readable.

The sidecar replaces DWO's generated home and source mounts with its own
mount list; the agent keeps its normal persistent storage. DWO or an admission
webhook can still add mounts afterward. Do not enable this feature in a
namespace that auto-mounts private data into every container. Autocode checks
the actual Pod and refuses to start the adapter with unexpected mounts; this
check cannot remove a mount the platform already gave the Pod.

## Operate and recover

Start Workspace A, log in normally inside Codex and wait for synchronization before deleting A. Start Workspace B with the same authorized key. Test with `codex login status` rather than printing `auth.json`. To test propagation without a real login, use disposable isolated fixtures with synthetic bytes. A new workspace still has its own repository, configuration and session.

Writes are conditional on the last observed Secret generation. A stale write gets `409`; do not force a retry of the stale bytes. When local and remote versions diverge, preserve both, stop writers, resolve the provider account state and reauthenticate if necessary. Do not infer the valid token from timestamps or print either candidate while diagnosing. A broker outage is not an empty credential. The broker has no persistent filesystem state; restarting it or deleting all workspaces does not delete the Secret.

A local writer that keeps an old file descriptor open across multiple remote
replacements is writing to a retired inode, not the current native path. Only
the most recent displaced inode is retained for late-write detection; there is
no unbounded token history. For the disposable installed-platform procedure,
see [credential-sync validation](/v1.12/operations/credential-sync-validation/).

Secret version checks prevent lost updates **after** a credential has been written locally. They cannot serialize two provider refresh requests in different Pods. If the provider rotates a token and that Pod crashes before upload, or concurrent refreshes invalidate one another, another login may be required. Do not rely on propagation as a revocation mechanism: disable the allowlist entry, terminate affected workloads and revoke the credential at the provider. Removing a Pod does not revoke a login already delivered to it. Do not enable this feature for untrusted repository code or across mutually untrusted tenants.

## Release scope

Product v1.12.0, commit `348c649851c2daddeed1f0b3484e7d493c072152`. Implementation and recorded validation are distinct; a procedure is not a claim that it was executed on every platform.
