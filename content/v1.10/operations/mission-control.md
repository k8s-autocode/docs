---
title: "Set up Mission Control"
description: "Enable the optional dashboard with OpenShift OAuth or Kubernetes OIDC and separate activity from transcript capture."
---

Mission Control lets users create and inspect Tasks and Workspaces with their own Kubernetes permissions. You do not need it for [terminal access](/v1.10/operations/tasks/#native-terminal-access). The dashboard is a separate Pod, not an administrative proxy. Do not grant the dashboard ServiceAccount workload permissions or mount its token.

## Prepare authentication

1. Choose a public HTTPS origin and register a dedicated confidential client. For `https://mission.example.com`, register exactly `https://mission.example.com/oauth/callback`. Do not register wildcards. Require authorization code flow with S256 PKCE.
2. For **OpenShift**, create an OAuthClient with `grantMethod: prompt`. Use the issuer advertised by the API server's OAuth discovery endpoint. The `user:full` scope exercises the signed-in user's existing access. It does not add RBAC rights.
3. For **Kubernetes OIDC** instead, configure the API server to trust the issuer and client audience first. Require ID tokens, `openid profile offline_access`, refresh support and an HTTPS revocation endpoint. Set `AUTOCODE_AUTH_PROVIDER` to `oidc` and configure `AUTOCODE_OAUTH_REVOCATION_URL`. A browser login that Kubernetes cannot validate through SelfSubjectReview will not work.
4. Provision the serving certificate and key in `autocode-mission-control-tls` (`tls.crt`, `tls.key`) and the OAuth client secret in `autocode-mission-control-oauth` (key `secret`) in the installation namespace. Use the approved private Secret workflow. Do not put credentials in the dashboard ConfigMap.

## Enable and verify

Apply matching platform RBAC and the checksum-verified `k8s-autocode-mission-control.yaml` from the release. The Deployment starts at zero. Route TLS through to the Pod, preserving the original Host. Plain HTTP from an edge terminator to the Pod is not supported. Use a passthrough or re-encrypt Route, or a TLS upstream ingress.

Set the following keys in the installation namespace's `autocode-mission-control` ConfigMap, using your registered values. This example selects OpenShift:

```yaml
data:
  enabled: "true"
  AUTOCODE_PUBLIC_ORIGIN: https://mission.example.com
  AUTOCODE_AUTH_PROVIDER: openshift
  AUTOCODE_OAUTH_ISSUER: https://oauth-openshift.apps.example.com
  AUTOCODE_OAUTH_CLIENT_ID: autocode-mission-control
  AUTOCODE_EDITOR_ORIGINS: https://devspaces.apps.example.com
```

The operator reconciles the Deployment to one replica. Restart the Pod after configuration changes. Local sessions expire on restart. Sign in as an intended developer, compare visible resources with the same user's Kubernetes access, test a denied action and log out. On a callback error, check issuer, audience, TLS trust and SelfSubjectReview before changing permissions. Logout ends the local session; it does not guarantee global sign-out. Set `enabled` to `"false"` to scale to zero without deleting the Service or user workloads.

## Activity is not a transcript

- Managed programs can emit OSC 7501 observations in `status.programStatus`. Treat missing or stale reports as unknown. They do not prove completion, replace [RuntimeEvents](/v1.10/concepts/runtime-events/) or capture a transcript.
- To retain semantic transcripts, separately provision the optional `k8s-autocode-transcript.yaml` service, private storage, access controls and a retention policy. Configure dashboard access with `AUTOCODE_TRANSCRIPT_URL` and the appropriate CA. Storage may contain sensitive inputs and output. Do not enable it as a troubleshooting shortcut.
- Only opt in at Task or Workspace creation with `spec.transcript: true` and a compatible [Runtime](/v1.10/api/autocoderuntime/) declaring `spec.transcriptAdapter: true`. Opt-in alone does not install an adapter or guarantee delivery. Bounded terminal interaction has its own [configuration and credentials](/v1.10/operations/optional-services/).

## Release scope

Product v1.10.0, commit `f62cf1c47dd354464af2e71d715e97d068bab3fb`. See [platform evidence](/v1.10/operations/platforms/) for validation limits.
