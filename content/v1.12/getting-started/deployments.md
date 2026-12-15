---
title: Choose a deployment
description: Decide what you can test on a laptop, when you need Che or Dev Spaces, and who should own installation.
---

**If you already have Podman Desktop, start with kind.** It gives you real Kubernetes for testing the API. If you need a running coding agent, plan for a workspace platform too. The Kubernetes distribution and the way you install Autocode are separate choices.

## What do you want to test?

| Goal | Start here | What you need |
| --- | --- | --- |
| Reproduce a bug and learn what to delegate | [Local patch exercise](/v1.12/getting-started/developer/) | Git and a browser. No sign-in. |
| Check whether Kubernetes accepts a Task | [Podman Desktop + kind](/v1.12/operations/local-cluster/#podman-desktop-and-kind) | A disposable cluster and the public Task schema. No agent runs. |
| Evaluate upstream Eclipse Che locally | [Minikube](/v1.12/operations/local-cluster/#minikube-and-eclipse-che) | A VM with enough memory, ingress, DNS, trusted TLS, storage and Che. |
| Try OpenShift login, Routes and Operators | [OpenShift Local](/v1.12/operations/local-cluster/#openshift-local-and-dev-spaces) | An OpenShift VM, pull access and a compatible Dev Spaces installation. |
| Delegate work without running infrastructure | [Log in to an existing installation](/v1.12/getting-started/login/) | An enrolled namespace, permissions and a configured Agent. No local Kubernetes required. |
| Offer Autocode to a team | [Administrator quickstart](/v1.12/getting-started/administrator/) | Managed Kubernetes with Eclipse Che or OpenShift with Dev Spaces, plus release and image access. |

## What actually runs an agent?

![The developer submits work through the Kubernetes API. Autocode resolves configuration and requests a DevWorkspace. Che or Dev Spaces with the DevWorkspace Operator provides the checkout where the agent runs.](/assets/diagrams/execution.svg)

Podman alone, `podman kube play` and a bare Kubernetes cluster do not provide this stack. Docker Desktop Kubernetes, Rancher Desktop, k3d and other local distributions can also host a Kubernetes API. **Do not assume** a compatible ingress, identity provider, storage class, editor image or supported Che installation. Check the [platform evidence](/v1.12/operations/platforms/); the local paths are evaluation options, not a certification matrix.

## Who owns installation and upgrades?

Choose one owner for the entire cluster. Don’t apply a second installation on top of it.

- **Direct manifests:** [install directly](/v1.12/operations/installation/) when you manage rollout and upgrades yourself, or need an explicit editor key. This is the simplest choice for an isolated Che lab with the release assets.
- **OLM Classic:** [use a CatalogSource and Subscription](/v1.12/operations/operator-installation/#olm-classic) on a platform with the appropriate Operator Lifecycle Manager already installed.
- **Upstream OLM v1:** [use the ClusterExtension procedure](/v1.12/operations/operator-installation/#upstream-olm-v1) only on a compatible upstream installation. It is not the Classic subscription flow.

## What to request from a platform team

Ask for the release number, an enrolled namespace and the normal user login method. For the patch exercise, ask for a **Manual** Agent with private model access in **new Tasks**, no push permission and authorization to inspect and fetch the live checkout. Ask for the Mission Control HTTPS address if available. A personal Che editor additionally needs a real Che owner; a shared headless namespace can use the CLI instead.

Product v1.12.0, commit `348c649851c2daddeed1f0b3484e7d493c072152`.
