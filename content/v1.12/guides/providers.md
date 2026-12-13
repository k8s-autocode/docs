---
title: "Configure coding providers"
description: "Use installed OMP, Codex, OpenCode or Claude tools without a second registry or manual agent bootstrap."
---

## Administrator preparation

The independent [OMP provider](https://github.com/phbergsmann/che-omp-ai-tool) owns packaging, injector images, upstream updates and registry-release assets. The Codex provider has the same architectural responsibility. Public availability of its packaging repository and release assets is not established by this release snapshot; obtain administrator-approved published assets and instructions. Do not infer availability from an upstream version file. Che/Dev Spaces owns the shared registry, editor definitions, workspace security and persistent storage. Autocode consumes exact installed entries and implements equivalent injection in programmatically generated DevWorkspaces; dashboard provider selection alone does not configure those workspaces.

Merge provider entries using the provider's reviewed safe merge tooling into the existing registry, preserving other entries and administrator defaults. Do not create an Autocode registry or replace the shared ConfigMap with a snapshot. Preserve provider-supplied tagged-digest image references when required by the injection contract. Verify image platform/ABI against the actual editor and node architecture.

## OMP

Use provider ID `oh-my-pi/omp` with the exact installed tag. The curated Runtime selects v18.12.6 and init injection. That pattern copies the executable and optional companion; it does not install every dependency. Prepare the native default profile's model/authentication before managed agent launch. The task-local goal overlay does not replace native settings. The interactive goal TUI uses Manual completion: inspect the work, then attest while it is live. Goal telemetry is not success evidence.

Use [Runtime](/examples/v1.12/omp-runtime.yaml), [Environment](/examples/v1.12/environment.yaml), [Agent](/examples/v1.12/omp-agent.yaml) and [Task](/examples/v1.12/omp-task.yaml), adapting namespace, repository and pinned revision locally. For the isolated autocode profile, configure its credentials/models explicitly before selecting it; only that opt-in profile receives the example's generated MCP file. [Review a patch](/v1.12/guides/review-changes/) for a complete example. See [events](/v1.12/concepts/runtime-events/) for optional externally packaged telemetry.

## Codex

Use provider ID `openai/codex` with the exact installed tag. The curated Runtime selects v0.163.0 and bundle injection. Preserve the full tree, companion executables/resources and any packaged Node runtime; a lone downloaded binary is not equivalent.

Use [Runtime](/examples/v1.12/codex-runtime.yaml), [Environment](/examples/v1.12/environment.yaml), [Agent](/examples/v1.12/codex-agent.yaml) and [Task](/examples/v1.12/codex-task.yaml). [Run a coding agent](/v1.12/getting-started/first-agent/) walks through the request. The standard path uses native authentication/model defaults and does not generate auth.json or config.toml. Complete the installed CLI's login in the intended private home before authenticated use; prefer a shell-only Workspace for interactive onboarding. Use owner-only file permissions and, if selected, a reviewed private persistent CODEX_HOME. Do not copy laptop OAuth sessions into manifests, images or Tasks.

Persistence across restart of the same workspace is not persistence into a new Task workspace. New Tasks normally receive new homes. An administrator can explicitly opt approved identities into [file credential synchronization](/v1.12/guides/credential-sync/); that transfers one native file, not configuration or sessions.

The standard example asks for workspace-write sandboxing and does not silently retry with full access. Restricted nested sandbox compatibility needs live platform validation. If sandbox startup fails, stop and review the incompatibility; do not add privileged container permissions. Custom model profiles are optional and require protocol, model, authentication, approval and sandbox validation against the exact CLI release. They are not a standard onboarding requirement.

## OpenCode and Claude

Use [OpenCode](/examples/v1.12/runtime.yaml) and [Claude](/examples/v1.12/claude-runtime.yaml) only after confirming the installed opencodeai/opencode or anthropic/claude entry. Moving next tags are not immutable provenance. Prepare model endpoint/protocol and credentials privately, using the example's declared non-secret parameters and approved mounts. Do not use a dummy credential to hide a required login. The runtime examples are explicit custom-profile configurations, not evidence every model is supported.

OpenCode configuration and XDG state must match the injected release; retain persistent state instead of relying on an injector's temporary defaults. Claude settings/MCP configuration and noninteractive tool permissions must be reviewed together. Headless tools may exit after a turn: attach cannot revive an exited process, and tool exit zero does not establish a correct code change or PR. Native follow-up/resume is distinct from controller-managed pod-replacement recovery.

## Secondary tools and diagnostics

Attach [secondary Codex](/examples/v1.12/secondary-codex-environment.yaml) using Environment tools and reference that Environment from your Agent. Only the Runtime launch command starts automatically. Primary and secondary tools keep independent native state. Do not overwrite Codex configuration merely to install it alongside OMP.

Identical provider/tag requests deduplicate; conflicting tags, shared binary paths or incompatible bundle claims fail ToolUnresolvable. Check the installed provider/tag, injection pattern, image availability and actual binary execution in that order. Never fix these failures with an agent downloader in bootstrap. Utility tmux provisioning is separate; the generic Runtime still requires bash, tmux, timeout and git. See [Runtime authoring](/v1.12/guides/runtime-authoring/) for Environment editorResources and dependency boundaries.

## Release scope

Product v1.12.0, commit `348c649851c2daddeed1f0b3484e7d493c072152`. Implementation and recorded validation are distinct; a procedure is not a claim that it was executed on every platform.
