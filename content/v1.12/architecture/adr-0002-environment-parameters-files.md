---
title: "ADR 0002: Environments, typed parameters and generated configuration"
description: "Understand the historical decision, consequences and its current release qualifications."
---

> Historical decision with current qualifications: This decision records its original implementation era. Current behavior is defined by this release snapshot and the linked operational guides, not by an old proof-of-concept. The original rejection of general templates was superseded by ADR 0003 for MCP rendering. OMP/Codex use provider-owned registry distribution, not agent CLI bootstrap; native authentication/configuration must not be overwritten.


Status: accepted for the v0.2 alpha implementation. The v1.0 dual-platform evidence
and continuing v1alpha1 compatibility contract are recorded in
[development](/v1.12/contributing/development/#validation-records) and [architecture](/v1.12/architecture/overview/).

## Context

Independent providers publish `oh-my-pi/omp` (`init`) and `openai/codex` (`bundle`)
entries, consumed from the installed administrator-managed registry.
Reusing a Runtime across deployments needs endpoint/model/limit settings that are
not hardcoded in Runtime argv, and agent CLIs need native configuration files
(OMP profiles, Codex TOML) before
launch, including completed first-run settings so a fresh profile does not stop at an
interactive wizard. The controller must still avoid provider-specific Go code.

## Decision

- Add a namespaced `AutocodeEnvironment` referenced by at most one Agent. It declares
  extra registry tools, utility bootstrap, required binaries, shared non-secret env,
  generated files and editor container resources. Registry tools compose in order:
  Runtime tool first, then Environment tools. Identical references are injected once;
  conflicting tags or overlapping `/injected-tools` paths fail with
  `ToolUnresolvable` instead of depending on injection order. Runtime `tool` becomes
  optional so non-registry CLIs use pinned bootstrap instead.
- Runtimes declare typed (`String`, `Integer`, `Boolean`, optional `enum`) parameters
  with default/required semantics. Effective values resolve Runtime default → Agent
  value → Task override; unknown, missing or invalid values fail with
  `InvalidParameters` before any workspace exists. Effective values are recorded in
  status and are non-secret by contract.
- Runtime and Environment `files` render native configuration with the same one-pass
  placeholder syntax as argv. `$(X|json)` and `$(X|jsonEscape)` encode values for
  JSON, YAML and TOML; `$$(` escapes a literal `$(`. Files live on the persistent
  DevWorkspace home (`Task` or `Home` location), are written atomically after
  bootstrap and before launch, and are referenced as `$(files.NAME)`.
- All templates render into an execution plan before workspace creation; rendering
  failures fail the Task with a specific reason. Environment templates cannot read
  Runtime parameters.

## Alternatives considered

- **Merging tool lists last-writer-wins, like the dashboard's symlinks:** order
  dependent and silently clobbers companions or the bundled `node` link. Rejected.
- **A general template language (conditionals, functions):** more expressive but a
  larger trusted-input attack surface and harder to validate statically. Rejected
  for v0.2; two encoding suffixes cover native-syntax escaping.
- **Secret parameters or Secret-backed file content:** would require controller Secret
  read access. Rejected; credentials stay in Che namespace Secret mounts referenced
  by name.
- **Writing configuration under `/run` or `/tmp`:** lost on pod replacement, so it
  cannot carry resumable profile state. Rejected in favor of the persistent home.
- **Controller-side OMP/Codex drivers:** rejected as in ADR 0001; the samples express
  OMP default/advisor roles and Codex reasoning effort through native configuration.

## Consequences

Runtime and Environment authors gain more code-execution and configuration authority;
reserve write access for trusted authors. Configuration is fixed when the workspace is
created for container env and re-rendered for pre-launch files. Parameter values and
file paths are visible in status and workspace files; file content is never stored in
status. Two `bundle` registry tools cannot share a workspace because each may provide
the shared `node` link. Agent CLIs share the editor container and its memory limit, so
Environments may need `editorResources`.



Read [architecture](/v1.12/architecture/overview/), [security](/v1.12/operations/security/) and [provider guidance](/v1.12/guides/providers/) for current boundaries.

## Release scope

Product v1.12.0, commit `348c649851c2daddeed1f0b3484e7d493c072152`. Implementation and recorded validation are distinct; a procedure is not a claim that it was executed on every platform.
