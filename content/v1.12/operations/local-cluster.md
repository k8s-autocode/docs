---
title: Set up a local cluster
description: Check a Task on Podman Desktop with kind, or prepare Minikube or OpenShift Local for a workspace platform.
---

Choose **one** route. The kind lab uses public downloads and runs real Kubernetes validation on your laptop. It needs no Autocode images or model login. For a live agent, skip to [Minikube](#minikube-and-eclipse-che) or [OpenShift Local](#openshift-local-and-dev-spaces) and check release access **before** provisioning a VM.

## Podman Desktop and kind

### 1. Create a disposable cluster

Install [Podman Desktop](https://podman-desktop.io/docs/installation) and [kubectl](https://kubernetes.io/docs/tasks/tools/). Start the Podman engine, including its machine on macOS or Windows. Follow the [Windows setup](https://podman-desktop.io/docs/kind/configuring-podman-for-kind-on-windows) if applicable.

1. Open **Settings → Resources → Kind → Create new**. The [Kind extension is built in](https://podman-desktop.io/docs/kind/installing-extension). Accept the prompt to install the `kind` CLI if missing.
2. Name the new cluster `autocode-lab`. Use an unused name and Kubernetes 1.30 or newer. Choose **Create** and wait for the [running cluster](https://podman-desktop.io/docs/kind/creating-a-kind-cluster) in Resources.
3. In a terminal, check the exact context. All lab commands name it explicitly so they won’t use a team cluster by accident.

```sh
kubectl --context kind-autocode-lab get nodes
```

Expect a `Ready` node. If the context is missing, check the cluster name and which kubeconfig Podman Desktop uses. On Linux, check [rootless kind prerequisites](https://kind.sigs.k8s.io/docs/user/rootless/) if the node fails to start.

**Terminal alternative:** with Podman running and [kind installed](https://kind.sigs.k8s.io/docs/user/quick-start/), use this **instead of** the Desktop creation steps:

```sh
KIND_EXPERIMENTAL_PROVIDER=podman kind create cluster --name autocode-lab --wait 180s
kubectl --context kind-autocode-lab get nodes
```

### 2. Register the Task schema

Save [task-crd.yaml](/labs/v1.12/task-crd.yaml) and [mobile-task.yaml](/examples/v1.12/mobile-task.yaml) in the same directory. Inspect both, then run these commands there. Use only a **fresh, disposable cluster**. The first file adds a cluster-wide API definition generated from the [v1.12 Task schema](/v1.12/api/autocodetask/). It is not an installation manifest.

```sh
kubectl --context kind-autocode-lab create -f task-crd.yaml
kubectl --context kind-autocode-lab wait --for=condition=Established \
  crd/autocodetasks.autocode.k8s-autocode.dev --timeout=60s
```

Wait for `condition met`. If the definition already exists, stop and check your context. Do not replace it or install the product over this lab.

### 3. Check the mobile fix without running it

```sh
kubectl --context kind-autocode-lab -n default create \
  --dry-run=server -f mobile-task.yaml -o yaml
kubectl --context kind-autocode-lab -n default get autocodetasks
```

The first command returns `mobile-viewport` with `agentRef: omp-coder`. The second reports no resources. The API server validated the [request](/v1.12/getting-started/developer/) but did not store it. No controller checked the Agent, cloned Git or contacted a model.

### 4. See a rejected request

Copy `mobile-task.yaml` to `invalid-task.yaml`. In the copy, replace `changes: Required` with `changes: Sometimes`. Repeat the dry run:

```sh
kubectl --context kind-autocode-lab -n default create \
  --dry-run=server -f invalid-task.yaml
```

Expect rejection at `spec.completionPolicy.changes`. Only `Required` and `Optional` are valid. Correct the copy and repeat to see it accepted. If you see `no matches for kind`, check the context and the `Established` condition instead.

### 5. Remove the lab

Delete **only the disposable cluster you just created** in Podman Desktop’s Kind resources, or run the following for the CLI route. This removes everything in that cluster, including its storage.

```sh
KIND_EXPERIMENTAL_PROVIDER=podman kind delete cluster --name autocode-lab
```

Select your previous context again before using `kubectl` without `--context`. Keep the original Task file for [the real agent run](/v1.12/guides/review-changes/).

## Minikube and Eclipse Che

For this and the OpenShift route, first confirm access to [verified Autocode release files and images](/v1.12/operations/installation/). The public schema lab does not include them. These are evaluation paths, not [certified platform combinations](/v1.12/operations/platforms/).

1. Install [Minikube](https://minikube.sigs.k8s.io/docs/start/), `kubectl` and [chectl](https://github.com/che-incubator/chectl). Use a fresh default Minikube profile with a supported VM driver. Check `minikube profile list` first; don’t reuse a profile with existing workloads. Reserve at least 4 CPUs, 10 GiB of RAM and 50 GB of disk for the starting VM, with headroom for workspaces.
2. Start the VM. Use a Kubernetes release supported by your Che version and at least 1.30 for Autocode. Don’t copy an older Kubernetes pin from a Che example.

```sh
minikube start --vm=true --addons=ingress,dashboard --cpus=4 --memory=10240 --disk-size=50GB
kubectl config current-context
kubectl version
```

3. Confirm the context is `minikube` and the server version meets both requirements. Follow [Che’s Minikube procedure](https://github.com/eclipse-che/che-docs/blob/main/modules/install/pages/proc_installing-che-on-minikube.adoc) and configure trusted certificates and identity for your release.

```sh
chectl server:deploy --platform minikube
chectl server:status
chectl dashboard:open
```

4. Sign in, open a sample workspace and verify you can reopen saved files. If routing, trust or storage fails, fix Che before continuing to [install Autocode](#finish-a-full-installation). Use `minikube stop` to pause the VM after stopping workspaces.

## OpenShift Local and Dev Spaces

1. Install [OpenShift Local (CRC)](https://crc.dev/docs/using/) on a supported host. Choose the **OpenShift** preset, not MicroShift. Obtain a Red Hat pull secret privately. Check your Dev Spaces version’s platform and architecture requirements and allocate extra capacity for the operator and workspace before starting.
2. In a new CRC environment run the following as your normal OS user. Supply the pull secret only at the prompt.

```sh
crc setup
crc start
crc status
crc console
```

3. Wait for OpenShift to be running. Use the local administrator credentials shown by CRC only for installation. Follow the [Dev Spaces administration guide](https://docs.redhat.com/en/documentation/red_hat_openshift_dev_spaces/) for your release: install its Operator, create the CheCluster instance and wait for its dashboard. If the catalog or architecture doesn’t provide a compatible operator, stop here.
4. Open a workspace as the developer user. Check the editor, HTTPS route and persistent storage before proceeding. Use `crc stop` to pause the instance after stopping workspaces.

## Finish a full installation

1. Verify the current CLI context points to your lab, not a shared environment. Check the [platform and administrator prerequisites](/v1.12/getting-started/administrator/#platform-and-authority), including admission group membership.
2. Choose [direct manifests or one OLM variant](/v1.12/getting-started/deployments/#who-owns-installation-and-upgrades). Install, enroll the developer namespace, then [verify execution without a model](/v1.12/operations/verify-installation/).
3. [Configure an Agent](/v1.12/guides/providers/), [log in as the developer](/v1.12/getting-started/login/) and [run the mobile fix](/v1.12/guides/review-changes/). If the laptop lacks the resources or image access, [request a namespace instead](/v1.12/getting-started/deployments/#what-to-request-from-a-platform-team).

Product v1.12.0, commit `348c649851c2daddeed1f0b3484e7d493c072152`.
