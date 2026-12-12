---
title: "Artifacts and MCP servers"
description: "Deliver reviewed skills, rules, configuration and MCP definitions with explicit target and Secret boundaries."
---

v0.3 delivers files and MCP server definitions into workspaces without agent-specific
controller code. An `AutocodeEnvironment` references `AutocodeArtifactSource`s and
`AutocodeMCPServer`s; every Agent using that Environment receives them. See the
[samples](/examples/v1.12/artifactsource.yaml), [MCP samples](/examples/v1.12/mcpserver.yaml),
[Runtime authoring](/v1.12/guides/runtime-authoring/) and [ADR 0003](/v1.12/architecture/adr-0003-artifacts-and-mcp/).

## ArtifactSource

An `AutocodeArtifactSource` (`aas`) lists up to 64 named artifacts. Each artifact has
exactly one source, an absolute `target`, an optional `policy` and an optional `mode`:

| Source | Content | Target shape |
| --- | --- | --- |
| `git` | `repository`, `revision`, optional `path` | `path` file → file; `path` directory or empty → directory (without `.git`) |
| `configMap` | Same-namespace ConfigMap; optional `key` | `key` → one file; no key → directory with one file per key |
| `secret` | Same-namespace Secret labeled `autocode.k8s-autocode.dev/materialize=true`; optional `key` | As for ConfigMap; files default to `0600` |
| `inline` | Literal `content` | One file |
| `oci` | Registry `reference` and optional `pullSecret`, or pinned `ImageVolume` with `payloadDigest` | Directory, or a single file with ImageVolume |

Skills, rules, `AGENTS.md`, hooks, prompts, extensions and arbitrary agent configuration
are just files at agent-specific paths, so no dedicated Skill or Rule API exists. For
example, an OMP skill is a directory under `~/.omp/profiles/<profile>/agent/skills/`;
`AGENTS.md` is a file in `/projects/source`.

### Kubelet delivery and refresh

For node-managed registry access set `oci.delivery: ImageVolume`. Use an immutable image reference ending in `@sha256:<digest>` and set `oci.payloadDigest` to the separate `sha256:<digest>` of the exact `/payload.tar` bytes in that image. Do not set `pullSecret`. The archive contains a single regular file named `payload` or a directory tree under `payload/`. The node, Kubernetes API and DevWorkspace Operator must support read-only image volumes. Review who may launch workloads using node registry access: those users could read the image.

To update one entry in a prepared, Running shell Workspace, stop writers and detach all clients. Use one managed Bash pane without child processes. The invoking identity needs read access to the Workspace, referenced configuration and execution target plus `pods/exec`. The container needs Linux, Python 3, tar and atomic exchange support.

```sh
autocodectl workspace refresh playground -n team --artifact skills/review
```

Replace `skills/review` with the ArtifactSource name and entry name. If the desired image is not mounted, add `--payload ./payload.tar` to both commands. Check the preview's operation, image and target. For an install or update, repeat the same command with `--apply` and the printed token. An unchanged entry needs no apply. A changed input invalidates the preview.

This can install an absent target or replace a tracked, unchanged tree. It cannot force changes over a locally edited, deleted or untracked tree, update Secrets, or replay source preparation, bootstrap or launch. On a conflict, preserve edits and inspect the target. On a concurrent exchange error, review the preserved staging directory before retrying.

### Ordering and policies

Artifacts are materialized after the Git source checkout and **before** Environment and
Runtime bootstrap, in Environment `artifactSources` order and then entry order. Bootstrap
can therefore use delivered scripts, and generated files (written after bootstrap) cannot
overlap artifact targets.

- `Replace` (default) stages the new content beside the target and swaps it in. The
  whole target is replaced: files from an earlier version or local edits inside a
  replaced directory are removed.
- `CopyIfAbsent` installs only when nothing exists at the target and otherwise leaves
  the existing file or directory untouched (status `Skipped`). It does not merge
  directories.

The core never merges YAML, JSON or TOML. Combine configuration with a Runtime's
generated files instead.

Without `mode`, Git and OCI file modes are preserved (including executable bits),
ConfigMap and inline files get `0644` and Secret files `0600`. A `mode` applies to every
regular file of the artifact. Delivered files are workspace-local, writable copies.

### Target security policy

Targets are normalized with path cleaning and must lie strictly below one of the allowed
roots `/home/user` or `/projects`, both on persistent workspace storage. Everything else
is rejected, including `/etc`, `/usr`, `/run`, `/tmp`, service-account token mounts
(`/var/run/secrets/...`) and the editor/tool mounts (`/checode`, `/injected-tools`). Inside
the roots these are reserved:

- `/home/user/.local/state/k8s-autocode` (controller state and generated files);
- `/projects/source/.git`, and replacing `/projects/source` as a whole.

A target equal to, inside, or containing a reserved path fails. Two artifacts, or an
artifact and a generated file, whose targets are equal or nested also fail; the first
conflicting pair in declaration order is reported. Git `path` values must stay inside
the repository and may not address `.git`.

These checks run before any workspace is created and fail the Task with the stable
reasons `ArtifactTargetRejected` or `ArtifactTargetConflict`. In the workspace the
materializer resolves the target's existing parent directories physically and refuses
(`ArtifactMaterializationFailed`) a target whose resolved parent leaves the allowed root,
a target that is a symbolic link, and a Git path that is a symbolic link. OCI content is
sanitized in the controller first: links, devices, whiteouts and paths outside the
artifact are rejected.

### Trust and integrity

Artifact content is code. Hooks, extensions, plugins and skills are executed or followed
by agents with the workspace user's authority, so `AutocodeArtifactSource` write access
is code-execution authority in the namespace. Prefer immutable inputs:

- Git: a full commit SHA rather than a branch or tag. The resolved commit is recorded in
  `status.artifacts[].revision`.
- OCI: a digest reference. Tags are accepted, but the resolved manifest digest is recorded
  as the revision; a moving tag can yield a different digest for the next Task. OCI is
  preferable to Git for versioned, signed or built bundles (plugins, compiled hooks),
  registry access control and content-addressed caching; Git is simpler for reviewed
  text such as skills and rules.
- ConfigMap, inline and OCI payloads also record the sha256 of the transferred archive
  in `status.artifacts[].digest`. Secret artifacts record neither a digest nor content.

By default the controller downloads OCI artifacts itself (linux/amd64 for multi-platform indexes,
at most 64 MiB uncompressed), so it needs egress to the registry. Tar layers are unpacked
in order; non-tar layers become files named by their
`org.opencontainers.image.title` annotation, as written by ORAS-style tools. Registry
signature verification is not performed; pin digests. Git artifacts are cloned inside
the workspace with its own network and Git credentials.

## Secrets

The controller reads a Secret only through `get` on a named object, and only if the
Secret carries `autocode.k8s-autocode.dev/materialize: "true"`. Unlabeled Secrets, such as
service-account or registry credentials created for other purposes, cannot be copied
into a workspace by an ArtifactSource or MCPServer author. Secret values are kept in
memory for streaming or rendering and never written to Task status, conditions, events or
logs. They do end up readable inside the workspace, which is the point of delivering them.

A missing ArtifactSource, MCPServer, ConfigMap, Secret or key, or an unlabeled Secret,
keeps the Task Pending (`ArtifactSourceNotFound`, `MCPServerNotFound`,
`ConfigMapUnavailable`, `SecretUnavailable`) and is retried every minute. An OCI download
failure fails the Task as `ArtifactUnavailable`.

## MCP servers

An `AutocodeMCPServer` (`acm`) declares one agent-neutral server:

| Transport | Fields |
| --- | --- |
| `StreamableHTTP`, `SSE` | `url`, optional `headers` |
| `Stdio` | `command`, optional `args` and `env` |

Header and environment entries have a literal `value` or a `valueFrom.secretKeyRef`.
Declare a server once and reference it from any number of Environments with
`mcpServers`; all Agents using those Environments share the definition.

Each Runtime renders the effective set into its native format with a `GoTemplate`
generated file. `.MCPServers` is a list, in Environment order, of objects with `Name`,
`Transport`, `URL`, `Headers` (map), `Command`, `Args` (list) and `Env` (map), with
Secret-backed values resolved. OMP's optional isolated profile renders `mcp.json`.
The standard Codex Runtime preserves native auth/config. The following is an
**opt-in template example**, not a replacement for an existing Codex `config.toml`:
review the installed version's explicit configuration-loading mechanism and merge
only approved MCP entries into private configuration.

```yaml
- name: codex-mcp
  location: Task
  path: codex-mcp.toml
  engine: GoTemplate
  content: |
    {{- range .MCPServers}}
    [mcp_servers.{{toml .Name}}]
    {{- if eq .Transport "Stdio"}}
    command = {{toml .Command}}
    args = {{toml .Args}}
    {{- else}}
    url = {{toml .URL}}
    http_headers = {{toml .Headers}}
    {{- end}}
    {{end}}
```

Generated files containing resolved Secret values have mode `0600` by default.
`env` values of stdio servers are rendered into the agent configuration; the controller
does not start MCP servers itself.

Provider injection delivers executables, not credentials or a shared cross-task
home. See [Runtime authoring](/v1.12/guides/runtime-authoring/#codex-authentication-and-storage-boundaries)
for login/storage boundaries. Runtime telemetry is independent of ordinary skills/MCP;
see [Runtime events](/v1.12/concepts/runtime-events/) for the producer contract and security gates.

## Connect a client

Configure a Streamable HTTP MCP client with your administrator-provided HTTPS /mcp URL and client bearer credential from private client storage. Do not use the server-only interaction bridge credential. Discover the server tools before invoking them; submit a small Task to an authorized Agent and inspect its returned status. Follow-up input targets a live session and is not a new Task. De-enrollment denies discovery and operations. Client-specific configuration must match the installed client release; do not copy credentials into version-controlled YAML.

## Release scope

Product v1.12.0, commit `348c649851c2daddeed1f0b3484e7d493c072152`. Implementation and recorded validation are distinct; a procedure is not a claim that it was executed on every platform.
