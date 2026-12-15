---
title: "Connect OMP workspaces to an authentication gateway"
description: "Use a scoped gateway bearer and native OMP model configuration while keeping provider credentials outside Autocode workspaces."
---

The optional OMP auth broker and gateway keeps provider login and refresh state in an administrator-owned broker. Workspaces receive a scoped gateway bearer, not provider credentials. Autocode v1.12 supplies generic file configuration and workspace orchestration; it does not install this platform service or define gateway-specific CRD fields.

For evaluation without a cluster, start with the [local exercise](/v1.12/getting-started/developer/). This integration requires an enrolled Che/Dev Spaces namespace, platform administrator access, storage and an approved model account. [Human sign-in](/v1.12/getting-started/login/) is separate from model-provider authentication.

## 1. Obtain and review the gateway distribution

Obtain the administrator-approved omp-auth-broker-gateway distribution and its official `README.md`, `docs/operations.md`, `docs/workspaces.md`, `docs/chart.md` and `docs/releases.md`. Public source/image availability is not established by this procedure; no private repository links are needed to read the portal. The reviewed package pins OMP **v19.5.1** and uses the official [broker/gateway protocol](https://github.com/can1357/oh-my-pi/blob/v19.5.1/docs/auth-broker-gateway.md) and [models configuration](https://github.com/can1357/oh-my-pi/blob/v19.5.1/docs/models.md).

Autocode's curated OMP Runtime instead selects v18.12.6. Do not silently change a shared Runtime or assume interoperability. Install the matching v19.5.1 [OMP provider](https://github.com/phbergsmann/che-omp-ai-tool) entry through its official registry merge instructions, verify that tag and injector assets actually exist, and create a dedicated Runtime/Agent using the exact installed tag. Keep the existing Runtime for other consumers. Review its launch/recovery contract against the changed tool version before managed-agent use; begin with a shell Workspace.

## 2. Install the broker and gateway privately

Follow the distribution's official installation and Secret-bootstrap runbook:

1. Use a separate administrator-owned service namespace, such as `omp`, and a participating workspace namespace. Require a NetworkPolicy-enforcing CNI and approved dynamic storage or an existing claim. Workspace users must not administer the broker namespace.
2. Generate independent broker, gateway-operator and workspace client Secrets using the supplied `scripts/bootstrap-secrets.py` procedure. The workspace Secret is `omp-workspace-token`, key `token`, in the workspace namespace. Raw bearers must not enter Helm values, ConfigMaps, Git, literal environment variables or command arguments. Client policy values contain token digests and exact account/model grants, not bearer bytes.
3. Install the supplied Helm chart using the reviewed platform values, generated private client-policy values and a verified published image manifest digest. Replace the example zero digest and synthetic account policy: they are syntax fixtures, not runnable release credentials. Select storage ownership compatible with your CSI driver or OpenShift restricted SCC; do not use privileged ownership fixes.
4. Keep both Services cluster-internal; expose no broker ingress. If gateway ingress is necessary, require TLS and streaming-compatible timeouts. Review the chart's namespace-and-Pod network selectors and provider egress before installation. Protect the single-writer broker PVC and its backups.

The exact chart archive, image digest, storage choice and secret-generation inputs come from the approved distribution, not from Autocode. Do not infer publication from release automation or install an unverified image.

## 3. Authenticate once on the broker

For the reviewed chart's `omp` release in namespace `omp`, the official Codex login procedure uses two trusted administrator terminals:

```sh
kubectl -n omp port-forward --address 127.0.0.1 pod/omp-broker-0 1455:1455
```

```sh
kubectl -n omp exec -it omp-broker-0 -- omp auth-broker login openai-codex
```

Other providers have different callback/manual flows. Keep authorization URLs and state out of recordings. Use the distribution's sanitized `scripts/inspect-access.py` procedure privately to obtain the exact OAuth account identity and available model metadata; never print a broker snapshot. Replace the initial deny-only synthetic binding with that exact account and a selected exact `provider/model` grant. Avoid provider-wide model wildcards for the first evaluation.

Broker access is privileged: snapshots disclose provider access tokens and stored API keys even though refresh tokens are masked. Never give the workspace a broker bearer, gateway operator bearer, broker PVC or provider login file. Neither `OMP_AUTH_BROKER_URL` nor `OMP_AUTH_BROKER_TOKEN` belongs in the client environment.

## 4. Supply the scoped client configuration

The approved native configuration for the v19.5.1 client is:

```yaml
providers:
  openai-codex:
    api: openai-codex-responses
    transport: pi-native
    baseUrl: https://gateway.example.com
    apiKey: "!cat /run/omp-client/token"
```

Replace `https://gateway.example.com` in either example with the gateway root reachable from your workspace, **without `/v1`**. Use trusted TLS for routed traffic. Install the file as `/home/user/.omp/agent/models.yml` for the default profile, or `models.yml` in the selected native agent directory. `pi-native` uses `/v1/pi/stream`. The client bearer authenticates to the gateway, not directly to OpenAI.

Choose one delivery path:

- **Projected Secret:** have the workspace administrator use the supported Che/DWO Pod customization to mount only `omp-workspace-token`, key `token`, read-only at `/run/omp-client/token`, with permissions compatible with the assigned UID/group and without `subPath`. Deliver the nonsecret model configuration through an Autocode ConfigMap/inline ArtifactSource or Runtime generated file. Check both bootstrap and final Pods. Do not mount a ConfigMap into a nonexistent native home in a way that creates root-owned parent directories.
- **Autocode file materialization:** when a projected mount is not available, use the existing [ArtifactSource Secret delivery](/v1.12/concepts/artifacts-and-mcp/) to copy the bearer into a private home file. The administrator must label the workspace Secret `autocode.k8s-autocode.dev/materialize=true`. The following complete ArtifactSource uses a home path because Autocode rejects artifact targets under `/run`:

```yaml
apiVersion: autocode.k8s-autocode.dev/v1alpha1
kind: AutocodeArtifactSource
metadata:
  name: omp-gateway-client
  namespace: team
spec:
  artifacts:
    - name: gateway-token
      secret:
        name: omp-workspace-token
        key: token
      target: /home/user/.omp-gateway/token
      mode: "0600"
    - name: gateway-models
      inline:
        content: |
          providers:
            openai-codex:
              api: openai-codex-responses
              transport: pi-native
              baseUrl: https://gateway.example.com
              apiKey: "!cat /home/user/.omp-gateway/token"
      target: /home/user/.omp/agent/models.yml
```

Replace `team` with your enrolled namespace and change Service DNS if your release placement differs. Reference `omp-gateway-client` in the Agent's Environment `spec.artifactSources` using the [Environment example](/examples/v1.12/environment.yaml). Do not combine this artifact with another artifact/generated file that owns the same native configuration path. This example intentionally replaces that one file; review existing settings first. Adapt the target to an isolated profile only after verifying that profile's native directory.

Materialization produces a private **copy**, not a rotating projection. Secret changes do not update a prepared Workspace; recreate the disposable Workspace after rotation and remove stale retained copies. Do not use Workspace artifact refresh for Secrets. All code in the credential-bearing workspace can read its scoped bearer, so never use this path for mutually untrusted repositories or tenants.

## 5. Authorize network access and test a fresh Workspace

Have the platform administrator apply the gateway chart's reviewed client network policy to the actual generated namespace and Pods. Its example requires `omp.example/gateway-client=true` on **both** namespace and Pod. Autocode has no gateway-specific label switch: arrange the Pod label through administrator-owned, supported Che/DWO customization or adapt the chart selectors to verified existing workload labels. A namespace label alone does not satisfy the example policy. This is required platform glue; do not weaken broker isolation or enable gateway `--no-auth` to bypass it.

Start a dedicated [shell Workspace](/v1.12/concepts/persistent-workspaces/) with the matching OMP Runtime, independent writable home and the configured Environment. Attach, verify `omp --version`, then check the selected bearer path without printing it:

```sh
test -s /home/user/.omp-gateway/token
```

Use `/run/omp-client/token` instead for the projection path. Obtain an exact granted model ID through the scoped `/v1/models` catalog using the distribution's file-loading client procedure, then run:

```sh
omp --model openai-codex/MODEL_ID --print 'Reply briefly.'
```

Replace `MODEL_ID` with the verified catalog entry. This makes a real provider call and may consume quota; do not use it as a health probe. Check streamed output and a harmless tool-capable request before enabling managed Tasks. A healthy broker/gateway or successful OMP startup does not prove OAuth validity or account entitlement.

Handoff: administrator logs in on the broker; gateway policy grants one account/model to a scoped bearer; Autocode delivers client configuration; OMP sends inference requests to the gateway without receiving provider credentials.

For acceptance, delete test Workspace A, preserve broker state, recreate the broker Pod through its runbook, then create Workspace B with a genuinely fresh home and the same approved client policy. Confirm inference works without another provider login. Check unauthorized model and wrong-bearer denial without logging bearer bytes. This procedure is not a recorded live Che/Dev Spaces acceptance result.

## Troubleshoot and tear down safely

- **Tool unresolved/version mismatch:** verify the installed registry entry and matching v19.5.1 assets. Autocode does not download a missing CLI.
- **Connection failure:** inspect the actual Pod labels, namespace selectors, DNS, NetworkPolicy and TLS configuration. Keep the broker inaccessible to clients.
- **Authentication/model denial:** distinguish an invalid scoped bearer from a missing account/model grant or expired upstream OAuth. Repair the exact policy or broker login; never distribute the operator bearer as a workaround.
- **Rotation:** follow the independent client-token and digest-policy rotation runbook. Recreate materialized clients; projected clients need Secret propagation and new processes as instructed upstream. Policy reload is not instantaneous, and in-flight requests can finish under previous authorization.

Stop consumers, remove their client authorization and rotate/revoke disposable access through the official runbook. Delete test Tasks/Workspaces using normal lifecycle controls and inspect retained storage for bearer copies. Do not delete the broker namespace or PVC as routine cleanup: the chart retains the vault claim on uninstall, but namespace deletion can destroy it. Broker updates use `OnDelete`; drain, stop, take a WAL-consistent encrypted backup and approve writer replacement. Restore matching database/configuration and binary together rather than blindly rolling back a migrated vault.

This setup authenticates OMP, not standalone Codex CLI. The Autocode [file credential-sync broker](/v1.12/guides/credential-sync/) is a separate opaque-file service and does not replace the OMP gateway or perform provider refresh.

## Release scope

Product v1.12.0, commit `348c649851c2daddeed1f0b3484e7d493c072152`. Gateway details follow the reviewed distribution's v19.5.1 README, workspace contract, chart values and model example. Implementation and recorded validation are distinct. Matching client packaging, private release access, generated-Pod network labels/mounts, real provider OAuth and a live Autocode acceptance run require platform validation; the generic v1.12 configuration surfaces are not a claim of bundled gateway support.
