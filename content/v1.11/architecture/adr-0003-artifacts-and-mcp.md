---
title: "ADR 0003: Generic artifacts, target policy and Runtime-neutral MCP"
description: "Understand the historical decision, consequences and its current release qualifications."
---

> Historical decision with current qualifications: This decision records its original implementation era. Current behavior is defined by this release snapshot and the linked operational guides, not by an old proof-of-concept. The historical get-only/no-list Secret grant describes v0.3, not current RBAC. Current workload identity has enrolled-namespace Secret get/list/create/update authority; explicit materialization labels are application checks, not RBAC isolation.


Status: accepted for the v0.3 alpha implementation. The v1.0 dual-platform evidence
and continuing v1alpha1 compatibility contract are recorded in
[development](/v1.11/contributing/development/#validation-records) and [architecture](/v1.11/architecture/overview/).

## Context

Agents need skills, rules, `AGENTS.md`, hooks, extensions and MCP server configuration
that are centrally managed and reused across Agents. Each CLI expects these at its own
paths and in its own syntax. A generic file materializer could become an unrestricted
filesystem-overwrite primitive, and some inputs (credentials, MCP API keys) live in
Kubernetes Secrets, which v0.1/v0.2 deliberately never read. MCP server lists need
iteration in templates, which the v0.2 one-pass placeholder language cannot express.

## Decision

- **`AutocodeArtifactSource`**: ordered entries, each with one Git, ConfigMap, Secret,
  inline or OCI source, an absolute target, `Replace` or `CopyIfAbsent`, and an optional
  mode. Environments reference sources; artifacts are materialized after source checkout
  and before bootstrap. There is no semantic configuration merging and no
  Skill/Rule/Hook API; those are files at agent-specific paths.
- **Target policy**: targets are path-cleaned and must lie strictly below `/home/user` or
  `/projects`, never at, inside or containing controller state or `/projects/source/.git`,
  and never replace `/projects/source`. Nested or equal targets, including generated
  files, are rejected. Violations fail before workspace creation with
  `ArtifactTargetRejected`/`ArtifactTargetConflict`. In the workspace, the materializer
  resolves existing parent directories physically and refuses symbolic-link escapes.
- **Transfer**: Git is cloned inside the workspace. ConfigMap, Secret, inline and OCI
  content is turned into a deterministic tar payload by the controller and streamed over
  the existing exec channel. OCI content is downloaded and sanitized by the controller
  (regular files and directories only).
- **Secrets**: the controller gets `get` on Secrets in the managed namespace (no
  list/watch, uncached) and reads only Secrets labeled
  `autocode.k8s-autocode.dev/materialize=true`. Values never reach status, conditions,
  events or logs; Secret artifacts record no digest.
- **Integrity**: status records the resolved Git commit or OCI manifest digest and the
  sha256 of non-Secret payloads.
- **MCP**: `AutocodeMCPServer` declares HTTP/SSE or stdio servers with literal or
  Secret-backed headers/env; Environments reference them. Generated files gain
  `engine: GoTemplate` (Go `text/template` with `json`/`toml` encoders and
  `missingkey=error`), so each Runtime renders `.MCPServers` natively. This supersedes
  ADR 0002's rejection of a general template language for this specific need; the
  placeholder engine stays the default.

## Alternatives considered

- **DevWorkspace automount for Secrets**: mounts into every workspace in the namespace
  and cannot be scoped to one Task's artifacts. Rejected.
- **Unrestricted Secret reads**: lets any ArtifactSource/MCPServer author copy unrelated
  Secrets (for example registry or service-account credentials) into a readable
  workspace. Rejected in favor of the explicit opt-in label.
- **Workspace-side OCI pulls**: the evaluated editor ships no OCI client, and archive
  sanitization would run in the less trusted context. Rejected.
- **Agent-specific MCP renderers in Go**: violates the Runtime-neutral design. Rejected.
- **A custom iteration syntax in the placeholder language**: a bespoke language is
  harder to learn and validate than `text/template`. Rejected.
- **`/run/k8s-autocode` as an artifact root**: not writable by the workspace user in the
  evaluated editor and not persistent. Excluded until a supported mount exists.

## Consequences

ArtifactSource and MCPServer write access is code-execution authority and, for labeled
Secrets, Secret-read authority in the managed namespace. The controller needs registry
egress for OCI artifacts. `Replace` swaps whole targets, so local edits in a replaced
directory are lost on the next Task. Two artifacts cannot share a directory; split them
into separate targets. Rendered MCP Secret values are readable inside the workspace.



Read [architecture](/v1.11/architecture/overview/), [security](/v1.11/operations/security/) and [provider guidance](/v1.11/guides/providers/) for current boundaries.

## Release scope

Product v1.11.0, commit `ab222644ea4f6f92e0294423cd51036deac3cb02`. Implementation and recorded validation are distinct; a procedure is not a claim that it was executed on every platform.
