---
title: Log in to Autocode
description: Sign in to Mission Control or use your Kubernetes credentials in a terminal. Check access to your namespace.
---

**There is no central Autocode account.** Use the cluster where your team installed Autocode. You need the namespace name and either the Mission Control address or your cluster’s login instructions. The docs and [local kind lab](/v1.12/operations/local-cluster/) don’t require an Autocode login.

## Sign in with a browser

1. Open the **Mission Control HTTPS address** from your platform team, not this docs site or the Che editor. If there is no dashboard, use the [terminal](#sign-in-from-a-terminal).
2. Select **Sign in**. Complete your organization’s OpenShift OAuth or Kubernetes OIDC login. Check the cluster and account before granting access.
3. On return, check the user shown in the header. In **Namespace**, select or type the exact name you received and choose **Use**. You can have access even when the list is empty.
4. Open **Tasks**. An empty list without an error is a valid result. [Create a Task in Mission Control](/v1.12/guides/dashboard/) when ready.

Select **Sign out** to end the dashboard session. This doesn’t cancel work, revoke your CLI credentials or necessarily sign you out of the identity provider.

## Sign in from a terminal

`autocodectl` reads your Kubernetes configuration. There is no separate `autocodectl login`. A browser session alone doesn’t sign in the CLI.

### OpenShift

Install your cluster’s `oc` client. Replace the example with the **API server** address, not the web console or Mission Control URL. On clients supporting browser login:

```sh
oc login https://api.example.com:6443 --web
oc whoami
```

Complete the browser prompt and check the returned username. If your client lacks `--web`, follow the web console’s **Copy login command** flow privately. Treat that command as a secret. Do not paste it in chat, issues or manifests.

### Kubernetes

Follow the cluster provider’s sign-in process to install its credential plugin or obtain a trusted kubeconfig. If you have a separate file, set `KUBECONFIG` to its path in this shell. Select the context by name, replacing `team-cluster` below:

```sh
kubectl config get-contexts
kubectl config use-context team-cluster
kubectl auth whoami
```

Complete any identity-provider prompt. Confirm your own identity, not an installer or controller account. For the disposable kind lab, use its explicit context instead of changing your default.

### Verify your namespace

Replace `team-dev` with the enrolled namespace. Keep the same shell for the tutorials. On OpenShift you can use `oc` in place of `kubectl`.

```sh
export WORKSPACE_NAMESPACE=team-dev
kubectl config current-context
kubectl auth can-i create autocodetasks -n "$WORKSPACE_NAMESPACE"
kubectl get autocodeagents -n "$WORKSPACE_NAMESPACE"
```

Expect the intended context, `yes` and a list of [configured Agents](/v1.12/guides/providers/). If you have permission to read individual Agents but not list them, use `kubectl get autocodeagent omp-coder -n "$WORKSPACE_NAMESPACE"` with the name your team provided.

## If sign-in works but a Task doesn’t

| Symptom | Next step |
| --- | --- |
| Login loops or the callback fails | Check the supplied HTTPS address. Ask the administrator to check [issuer, callback and TLS](/v1.12/operations/mission-control/#prepare-authentication). |
| `Unauthorized` | Renew the cluster session for the client you’re using. |
| `Forbidden` or `no` | Check identity, context and namespace. Ask for the specific missing permission, not cluster-admin. |
| No Agent or unknown resource | Check the cluster and ask whether Autocode and your Agent are installed there. |
| Editor access denied | Che uses its own browser identity and workspace ownership. A shared headless namespace may allow [terminal access only](/v1.12/operations/tasks/#native-terminal-access). |
| Agent asks for login or Git clone fails | Model access and [repository identity](/v1.12/guides/github-identity/) are separate from your cluster login. |

## Sign in to a coding tool

A model login belongs to the tool **inside its workspace**. For example, in a [private shell with Codex installed](/v1.12/concepts/persistent-workspaces/#create-and-connect), run `codex login --device-auth` if your organization permits device login. Open the displayed URL yourself, verify the account and approve only your own code. Never share the code or copy a laptop session into a Task.

A fresh Task normally gets a different home. Ask how your administrator provisions [new Task credentials](/v1.12/guides/providers/), [Codex file synchronization](/v1.12/guides/credential-sync/) or [OMP gateway access](/v1.12/guides/omp-gateway/). Then [review your first agent change](/v1.12/guides/review-changes/).

Product v1.12.0, commit `348c649851c2daddeed1f0b3484e7d493c072152`.
