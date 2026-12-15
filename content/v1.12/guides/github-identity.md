---
title: "Give workspaces a scoped GitHub identity"
description: "Connect an optional GitHub Workload Identity operator to approved Autocode ServiceAccounts and native HTTPS Git."
---

GitHub Workload Identity is a separate operator that projects short-lived GitHub App installation tokens into selected Pod containers. Autocode v1.12 can select its authorized ServiceAccount; it does not install the operator or issue GitHub credentials. Start with a public repository and the [no-model evaluation](/v1.12/getting-started/developer/) if you do not yet have a cluster. This integration needs a cluster administrator, an enrolled Che/Dev Spaces namespace and a GitHub App administrator.

[Human sign-in](/v1.12/getting-started/login/) is separate: your Kubernetes identity authorizes submitting or attaching to workspaces, not GitHub repository access. This is GitHub App installation authentication, not a workflow OIDC exchange.

## 1. Prepare the optional operator

Obtain the administrator-approved GitHub Workload Identity v0.4.4 distribution and its official `README.md`, `docs/quickstart.md`, `docs/github-app-setup.md`, `docs/git-integration.md` and `docs/releases.md`. Public source and release access are not established; no private repository links are required to read this portal. Follow those official instructions to install the operator and its webhook with verified images and TLS. Its quickstart requires Kubernetes 1.34+ or supported OpenShift 4; Autocode's lower minimum does not establish compatibility.

Create and install a [GitHub App](https://docs.github.com/en/apps/creating-github-apps) on only the test repository. Grant `contents: read` for a read-only evaluation. Keep its private key only in the operator namespace's key Secret, never in the workspace namespace. Follow the distribution's key-provisioning procedure rather than putting the key in YAML.

## 2. Authorize one independently managed account

Use a dedicated account in your enrolled namespace. The following example uses `team`, a GitHubApp named `autocode-read`, and `example-org/example-repo`; replace them consistently. Replace the App ID and key Secret reference with your approved values. Apply with administrator authority:

```yaml
apiVersion: v1
kind: ServiceAccount
metadata:
  name: autocode-github-read
  namespace: team
  annotations:
    githubworkloadidentity.dev/app: autocode-read
    githubworkloadidentity.dev/repositories: example-org/example-repo
    githubworkloadidentity.dev/permissions: contents=read
    githubworkloadidentity.dev/inject-git-credential-helper: "true"
---
apiVersion: githubworkloadidentity.dev/v1alpha1
kind: GitHubApp
metadata:
  name: autocode-read
spec:
  appID: 123456
  credentials:
    secretRef:
      name: github-app-key
      key: private-key
  installation:
    owner: example-org
  subjects:
    - serviceAccount:
        namespace: team
        name: autocode-github-read
      repositories:
        - example-org/example-repo
      permissions:
        contents: read
```

Explicit repositories and permissions provide a stable ceiling. Omitting them or using empty collections inherits live installation authority, including future expansions. ServiceAccount annotations can narrow the subject's grant, never widen it. Wait for readiness before creating Pods:

```sh
kubectl wait --for=condition=Ready githubapp/autocode-read --timeout=120s
kubectl -n team get secrets -l githubworkloadidentity.dev/managed=true
```

Check status conditions rather than reading token data. The App must be valid, installed and credential-ready; a generated Secret alone does not establish current authorization.

## 3. Approve the account in Autocode

Have the Autocode administrator merge this entry into the existing `autocode-serviceaccounts` ConfigMap's `policy.json` in the controller installation namespace. Preserve other approved accounts:

```json
{
  "accounts": {
    "autocode-github-read": {
      "annotations": {}
    }
  }
}
```

JSON is the policy file's required format, not a standalone Kubernetes manifest. Follow [ServiceAccount policy](/v1.12/concepts/service-accounts/) for the outer ConfigMap and exact read permissions. Approving this name permits use of its existing privileges. The administrator owns its annotations; the request below does not ask Autocode to modify them. Independently managed accounts are not adopted or deleted by Autocode.

## 4. Select containers and start a disposable Workspace

For an initial shell Workspace, select the independently managed account by adding this partial request to the [Workspace example](/v1.12/concepts/persistent-workspaces/):

```yaml
spec:
  serviceAccount:
    name: autocode-github-read
```

Leave the initial source repository public. With no `githubworkloadidentity.dev/containers` annotation, the webhook selects only the first regular container. Verify that this is actually the development execution container in **both bootstrap and final Pods**. It is not necessarily Autocode's selected execution target.

Before using private source checkout, have the platform administrator inspect the generated Pod templates and explicitly configure the ServiceAccount's container selector. The operator supports `@first,project-clone` when every admitted Pod has a `project-clone` init container and its first regular container is trusted. Literal names must exist in every Pod; do not copy this selector when final templates omit that init container. Use the actual stable container names when ordering is not controlled. `@all` exposes tokens to all regular and init containers, including sidecars and tool injectors, and is not a safe default.

The native helper requires Git and a POSIX shell in every selected container. Admission changes Pod creation only: after correcting selection, recreate the disposable Workspace rather than patching its immutable identity or expecting running Pods to gain mounts. Do not copy generated tokens into an Autocode ArtifactSource; those copies would not rotate with the projected Secret.

Handoff: GitHub App policy authorizes a ServiceAccount; Autocode selects that account; the webhook projects credentials into approved Pod containers; native Git reads the current token.

## 5. Verify without exposing credentials

Attach to the shell Workspace and check the legacy single-binding path without printing it:

```sh
test -s /var/run/secrets/github-workload-identity/token
git ls-remote https://github.com/example-org/example-repo.git HEAD
```

A successful read of a **private** allowed test repository demonstrates authentication; a public repository does not. Confirm that the actual Pod uses `autocode-github-read` and only selected containers receive the mount. Inspect expiry metadata through the operator's official rotation procedure and observe it advance across refresh on the same Pod; a one-time clone does not prove rotation. Never print tokens, run credential-fill diagnostics into logs or enable HTTP authorization tracing.

After shell verification, create a small Task using the same account, a full remote commit and HTTPS source URL. Select it with `spec.serviceAccount.name` or `autocodectl task start --service-account autocode-github-read`. Validate private source cloning separately from Git inside the execution container: DWO performs checkout before Autocode bootstrap. Start with [manual patch review](/v1.12/guides/review-changes/) and no push requirement.

## Keep publication authority separate

The helper supports native Git HTTPS to `github.com`, not SSH, automatic `gh` login or REST-client routing. A program reading the token directly must reread the file for each operation; environment variables and `subPath` mounts do not provide rotating credentials.

A workspace token authenticates agent-side Git, not the controller or isolated publication helper. [Agent-mode PR discovery and Trusted publication](/v1.12/operations/tasks/) require their separately configured controller/helper credentials. The workspace projection does not wire those credentials. Do not mount the App key or a controller publication token into the agent to bridge this boundary. Grant targeted write authority only when the agent is intentionally allowed to push; GitHub branch rules still apply.

Anyone who can create Pods using this ServiceAccount, request its tokens, exec into its Pods, read generated Secrets or administer its namespace may gain its GitHub authority. Container selection limits accidental exposure, not malicious isolation inside one Pod. Use separate Pods/namespaces for different trust domains. This is independent of model authentication and Autocode human login.

## Diagnose and remove the test integration

- **`ServiceAccountDenied`:** repair Autocode's administrator allowlist; do not broaden workspace RBAC or omit an explicitly required identity as a workaround.
- **Admission denial:** inspect the GitHubApp conditions, subject boundary, selected container names and generated binding readiness. An annotation cannot grant access absent from the App/installation.
- **Pod starts without a token:** the upstream webhook uses `failurePolicy: Ignore` for transport failures. Restore webhook/TLS health and recreate the Pod; successful Pod creation is not proof of injection.
- **Git fails:** check HTTPS host, selected clone/execution containers, Git/shell availability and conflicting runtime Git configuration. App installation scope and token permissions remain authoritative. Do not disable TLS or fall back to a personal token.

Stop/delete disposable Tasks and Workspaces and review retained DevWorkspaces/Pods before removing the account. The account is independently managed, so its administrator must remove it when no consumers remain. Remove its Autocode allowlist entry and GitHubApp subject, then use the identity operator's revocation runbook. Do not assume deleting a Secret or annotation revokes an already-issued token or removes a mount from a running Pod. For urgent containment, stop affected Pods and revoke access at GitHub. Delete the App/key or uninstall the operator only if no other workloads depend on them; do not delete the enrolled namespace as cleanup.

## Release scope

Product v1.12.0, commit `348c649851c2daddeed1f0b3484e7d493c072152`. Identity configuration follows the reviewed GitHub Workload Identity v0.4.4 README, quickstart and native Git integration contract. Implementation and recorded validation are distinct; this is not a claim of a completed live Autocode-to-GitHub acceptance run. Obtain the upstream distribution and official instructions from your administrator until publicly accessible release instructions are available.
