---
title: Kubernetes YAML examples
description: Download a complete set for one workflow, or look up a field in the corresponding API reference.
---

Use the examples for your installed release. The product version is v1.12; the Kubernetes API is `autocode.k8s-autocode.dev/v1alpha1`. Save files locally and review them before creating resources. Namespaced examples rely on `-n "$WORKSPACE_NAMESPACE"`. **Don't apply the whole directory.** Several files describe alternative configurations or the same object.

## Start with one working set

For the [mobile layout fix](/v1.12/getting-started/developer/), download [mobile-task.yaml](/examples/v1.12/mobile-task.yaml). Use it for [local API validation](/v1.12/operations/local-cluster/) or with a configured [OMP Agent for patch review](/v1.12/guides/review-changes/).

For a no-model cluster check, a trusted administrator installs the Runtime and Agent below in order. As a developer, use the Task to [verify execution](/v1.12/operations/verify-installation/) or the Workspace to [open a shell](/v1.12/getting-started/first-workspace/).

| File | What it does | Field reference |
| --- | --- | --- |
| [readme-runtime.yaml](/examples/v1.12/readme-runtime.yaml) | Searches a README with Git, without a model | [AutocodeRuntime](/v1.12/api/autocoderuntime/) |
| [readme-agent.yaml](/examples/v1.12/readme-agent.yaml) | Names the reusable `readme-check` configuration | [AutocodeAgent](/v1.12/api/autocodeagent/) |
| [readme-task.yaml](/examples/v1.12/readme-task.yaml) | Requests one check at a pinned commit | [AutocodeTask](/v1.12/api/autocodetask/) |
| [readme-workspace.yaml](/examples/v1.12/readme-workspace.yaml) | Open [a persistent shell](/v1.12/getting-started/first-workspace/) instead of running a check | [AutocodeWorkspace](/v1.12/api/autocodeworkspace/) |

## Use an installed coding tool

Both sets below use [environment.yaml](/examples/v1.12/environment.yaml) for editor resources. Install that [Environment](/v1.12/api/autocodeenvironment/) once. The platform must already supply the [matching tool, private authentication and model access](/v1.12/guides/providers/).

| Goal | Reusable configuration | Request |
| --- | --- | --- |
| [Ask Codex a question](/v1.12/getting-started/first-agent/) | [Runtime](/examples/v1.12/codex-runtime.yaml), [Agent](/examples/v1.12/codex-agent.yaml) | [codex-task.yaml](/examples/v1.12/codex-task.yaml) |
| [Start a shell with Codex](/v1.12/concepts/persistent-workspaces/#create-and-connect) | Same Codex configuration | [workspace.yaml](/examples/v1.12/workspace.yaml) · [AutocodeWorkspace](/v1.12/api/autocodeworkspace/) |
| Run OMP and [attest while it is live](/v1.12/operations/tasks/#completion-and-cancellation) | [Runtime](/examples/v1.12/omp-runtime.yaml), [Agent](/examples/v1.12/omp-agent.yaml) | [omp-task.yaml](/examples/v1.12/omp-task.yaml) |

The sample model Tasks retain their stopped environments unless you change `workspaceRetention` **before** creation. Review [cleanup](/v1.12/operations/tasks/#retention-and-cleanup). `agent.yaml` and `task.yaml` are alternate filenames for the Codex examples, not additional dependencies.

## Customize the environment

- [Artifact source](/examples/v1.12/artifactsource.yaml): deliver inline rules. Connect the [AutocodeArtifactSource](/v1.12/api/autocodeartifactsource/) to an Environment before expecting files to appear.
- [MCP server](/examples/v1.12/mcpserver.yaml): define a local tool server. Review package and network access. An [AutocodeMCPServer](/v1.12/api/autocodemcpserver/) also needs a Runtime that renders the configuration.
- [Secondary Codex environment](/examples/v1.12/secondary-codex-environment.yaml): reference `secondary-codex` from a separate Agent to add a second tool.
- [OpenCode](/examples/v1.12/runtime.yaml) and [Claude](/examples/v1.12/claude-runtime.yaml): advanced Runtime templates. Supply the required non-secret parameters and approved provider setup first.
- [devfile.yaml](/examples/v1.12/devfile.yaml): a repository file, **not** a Kubernetes object. Review [how checkout selects it](/v1.12/concepts/repository-devfiles/).

## Administrator examples

- [namespace.yaml](/examples/v1.12/namespace.yaml) declares a cluster-scoped [AutocodeNamespace](/v1.12/api/autocodenamespace/). Choose the target and access policy before applying it.
- [service-account.yaml](/examples/v1.12/service-account.yaml) is a [selection policy](/v1.12/concepts/service-accounts/), not a user login.
- [workspace-config.yaml](/examples/v1.12/workspace-config.yaml) illustrates required restrictions. Do not overwrite the platform's managed storage, routing or trust settings with this example.

Product v1.12.0, commit `348c649851c2daddeed1f0b3484e7d493c072152`.
