---
title: "Interaction and trusted Git completion"
description: "Provision separate HTTPS services, scoped capabilities and Git credentials outside workspace code."
---

This procedure uses the matching release installation assets supplied through your administrator-approved distribution channel. Source overlay paths below identify the same reviewed configuration; source access is optional and access-controlled. Do not fetch an arbitrary branch to replace release assets.


The core `install/manifests/default` deployment leaves the interaction listener disabled
(`--interaction-bind-address=0`) and trusted completion unconfigured. For a
**direct installation**, use a reviewed local overlay based on
`install/manifests/interaction` for external output/input, or
`install/manifests/completion-helper` for interaction **and** trusted completion.
The latter already includes the former: do not independently apply competing
controller argument patches. Render with `kubectl kustomize PATH`, inspect, then
apply your selected overlay or corresponding release manifest.

For an **OLM installation**, do not apply those overlays or combined direct-install
release manifests over the OLM-owned controller. Configure the OLM-owned controller explicitly: preprovision the two interaction Secrets below, set
`AUTOCODE_INTERACTION_BIND_ADDRESS=:8443` and `AUTOCODE_INTERACTION_HOSTS` to the
exact intended authorities in Classic `spec.config.env` or supported upstream
v1.8.0 `spec.config.inline.deploymentConfig.env`, and apply **only**
`install/manifests/interaction/service.yaml` and
`install/manifests/interaction/policy.yaml` with reviewed namespace/selectors.
The CSV supplies the credential/TLS paths and read-only optional Secret mounts.
Its default bind `0` and empty hosts keep interaction disabled without requiring
Secrets; enabling it requires valid credentials, certificate and key, not a
fallback to unauthenticated or plaintext operation.

Managed Che-Code Attach/Detach does not require this service. The current managed editor extension is 0.7.1; see [Task operations](/v1.10/operations/tasks/).

The following names are the checked-in example contract in the **controller**
namespace `autocode-system`, not namespace defaults. Provision these before
rollout. Do not give any of them DevWorkspace mount/materialization labels.

| Resource | Exact required data keys | Consumers |
| --- | --- | --- |
| Secret `autocode-interaction` | `credentials.json` | Controller interaction server only |
| Secret `autocode-interaction-tls` | `tls.crt`, `tls.key` | Controller interaction TLS listener |
| Secret `autocode-completion` | `token` | Controller HTTPS client and helper; independent shared random capability |
| Secret `autocode-github` | `token` | Helper only; scoped GitHub commit/push/PR credential |
| Secret `autocode-helper-tls` | `tls.crt`, `tls.key` | Helper TLS listener |
| Secret `autocode-workflow-ca` | `ca.crt` | Controller system TLS trust via `SSL_CERT_FILE` |
| ConfigMap `autocode-completion-helper` | `repositories`, `authorName`, `authorEmail` | Helper repository allowlist and fixed commit identity |

Only the first two are needed by the interaction overlay. The combined workflow
overlay requires every row. `repositories` is a comma-separated list of canonical
GitHub `owner/repository` names (no whitespace or empty entries), not arbitrary
clone URLs. Use the exact spelling approved by the administrator.

For external MCP bridge access, prepare `credentials.json` privately as a JSON
array of `{token,role,namespace}` entries with role `bridge`, each bound to one
enrolled namespace and no `user`. Generate independent high-entropy tokens of
32–256 URL-safe characters (`A-Z`, `a-z`, `0-9`, `-`, `_`). Keep bridge tokens
server-side for trusted consumers; never deliver them to workspaces. The file is
bounded to 64 KiB/128 entries. Add tenant capabilities or rotate them through the
administrator-owned Secret: projected-file replacements reload without an operator
restart. Invalid/missing replacements fail closed rather than retaining old tokens.
The optional MCP server ([setup](/v1.10/guides/mcp/)) uses its own bridge entry.

Use certificate chains issued by an approved CA. For the checked-in direct Service
origins, the interaction certificate needs DNS SAN
`k8s-autocode-interaction.autocode-system.svc` (and
`k8s-autocode-interaction` if using that allowed short origin); the helper needs
`k8s-autocode-completion-helper.autocode-system.svc`. SANs contain DNS names, **not
ports**; Host allowlists contain exact authorities **including `:8443`**. Replace
these names consistently for your deployment. A certificate CN alone is not
enough.

The external bridge client must trust the interaction issuer; never disable
certificate verification. Local editor Attach/Detach makes no controller HTTPS
request and needs no interaction CA configuration. The controller's
`autocode-workflow-ca/ca.crt` must be a suitable system trust bundle for its HTTPS
dependencies, including the helper issuer and roots needed by configured OCI/GitHub
endpoints. A workspace CA mount does not configure controller or MCP client trust.

For example, create interaction inputs from approved local files, never credential
literals in command arguments:

```sh
: "${CONTROLLER_NAMESPACE:?Set the controller namespace}"
: "${INTERACTION_CREDENTIALS_FILE:?Set the private credential JSON file}"
: "${INTERACTION_CERT_FILE:?Set the interaction certificate chain}"
: "${INTERACTION_KEY_FILE:?Set the interaction TLS key file}"
kubectl create secret generic autocode-interaction -n "$CONTROLLER_NAMESPACE" \
  --from-file=credentials.json="$INTERACTION_CREDENTIALS_FILE"
kubectl create secret tls autocode-interaction-tls -n "$CONTROLLER_NAMESPACE" \
  --cert="$INTERACTION_CERT_FILE" --key="$INTERACTION_KEY_FILE"
```

For trusted completion, similarly create `autocode-completion` and
`autocode-github` using `--from-file=token=LOCAL_APPROVED_FILE`,
`autocode-helper-tls` with `kubectl create secret tls --cert=... --key=...`, and
`autocode-workflow-ca` using `--from-file=ca.crt=LOCAL_APPROVED_BUNDLE`. Create
ConfigMap `autocode-completion-helper` with the exact non-secret keys above from
approved local configuration. One-time creation fails for existing names: inspect
and follow your reviewed rotation process, rather than replacing credentials blindly.
Keep all local credential/configuration files untracked and access-restricted.

The interaction controller patch selects these flags:

- `--interaction-bind-address=:8443`
- `--interaction-credentials-file=/var/run/autocode-interaction/credentials.json`
- `--interaction-hosts=k8s-autocode-interaction.autocode-system.svc:8443,k8s-autocode-interaction:8443`
- `--interaction-tls-cert-file=/var/run/autocode-interaction-tls/tls.crt`
  and `--interaction-tls-key-file=/var/run/autocode-interaction-tls/tls.key`

`--interaction-origins` defaults to none: native extension-host requests have no
Origin. If a trusted HTTPS-origin consumer is required, list exact origins, never
wildcards. Unknown/forwarded headers are rejected; a terminating proxy must
preserve an allowed Host and remove forwarding headers. Plain HTTP requires the
explicit `--interaction-allow-insecure` trusted-proxy/network opt-in; it is not
used by the shipped TLS overlay and the editor still requires HTTPS. The server
uses bounded requests and a 10-second request deadline.

The workflow controller adds
`--completion-helper-url=https://k8s-autocode-completion-helper.autocode-system.svc:8443`
and `--completion-helper-token-file=/var/run/autocode-completion/token`; its
`SSL_CERT_FILE` is `/var/run/autocode-workflow-ca/ca.crt`. The helper independently
requires `--allowed-hosts`, `--namespaces`, `--repositories`, `--author-name`,
`--author-email`, `--bearer-token-file`, and TLS certificate/key flags. The overlay
selects `:8443`, the helper Service Host, `autocode-workspaces`, ConfigMap values
for repositories/author, `/var/run/autocode-completion/token`,
`/var/run/autocode-github/token`, and `/var/run/autocode-helper-tls/{tls.crt,tls.key}`.
Capability tokens must be at least 32 bytes; use an independent random token, not
a GitHub credential.

The helper can use a GitHub App instead of the static token: customize the mount
and replace `--github-token-file` with all of `--github-app-id`,
`--github-installation-id`, `--github-app-private-key-file`. Select exactly one
credential scheme; no ambient workspace/gh credentials are imported. Grant only
the allowlisted repositories' Git contents-write and required PR access. For
`Agent`-mode PR validation, independently mount a **read-scoped** credential into
the controller and set `--github-token-file`; neither optional overlay wires that
flag automatically. Agent-managed push access, if needed, remains an explicit
workspace/agent credential decision, not helper-credential sharing.

The helper has no Kubernetes service-account token/RBAC and no workspace/PVC
mount. Its private `/scratch` is an isolated 2 GiB `emptyDir` in the example.
It accepts only authenticated `POST /v1/complete`, bounded identity metadata and
a tree archive; default limits are 64 MiB archive, 8 MiB/file, 10,000 entries and
four concurrent completions. The helper's default deadline is 10 minutes, but
the controller stream is additionally bounded by five minutes and the original
Task deadline. The controller CLI does not expose archive-limit/deadline tuning;
increasing helper flags alone cannot increase its client limit.

Customize **all** namespaces, service origins, SANs, exact Host/namespace/repository
allowlists, CA mounts and images together. The interaction ingress policy allows
task-workspace pods and a reserved trusted-consumer pod selector; that selector
does not deploy an MCP server. Helper ingress permits only controller pods in
the controller namespace, not workspaces; egress permits DNS and public IPv4
HTTPS, excluding listed private/link-local ranges. Adapt egress for reviewed
proxy/network needs without opening workspace access. An enforcing NetworkPolicy
implementation is required. `--allow-private-http` on the helper and
`--completion-helper-allow-private-http` on the controller are explicit isolated-
network opt-ins, not a TLS workaround or the default deployment.

For managed editor actions, open the workspace as its intended user and grant
workspace trust, then follow [operations](/v1.10/operations/tasks/). Extension delivery is
automatic; optional external MCP/interaction credentials stay server-side.

Persistent interactive environments use the same installed platform, Agent and
editor integration; follow [persistent Workspaces](/v1.10/concepts/persistent-workspaces/).
They do not consume Task concurrency or become Task execution targets.



Read [OLM installation](/v1.10/operations/operator-installation/) for operator ownership and [Task completion](/v1.10/operations/tasks/#completion-and-cancellation) for uncertain remote effects.

## Release scope

Product v1.10.0, commit `f62cf1c47dd354464af2e71d715e97d068bab3fb`. Implementation and recorded validation are distinct; a procedure is not a claim that it was executed on every platform.
