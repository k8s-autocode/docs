---
title: "Runtime authoring"
description: "Author provider-neutral invocations, typed parameters and generated native configuration."
---

A namespaced `AutocodeRuntime` declares how one agent CLI is provisioned, configured
and launched: an optional registry tool, trusted bootstrap, typed parameters,
generated configuration files and literal launch argv. `AutocodeAgent` references it
in the same namespace and supplies an optional
`AutocodeEnvironment`, parameter values, an instruction prefix and a default timeout.
Tasks and persistent Workspaces reference an Agent and may override parameters;
they do not select a controller-side provider driver. See [API types](/v1.12/architecture/overview/), the
[samples](/examples/v1.12/runtime.yaml) and [installation](/v1.12/operations/installation/) before writing a
Runtime.

The same Runtime manifest works for either owner. `$(task.*)` and GoTemplate
`.Task` resolve against that owner's execution context, and generated-file
location `Task` uses its isolated state directory. Workspaces have no Task deadline
or completion policy. In either managed agent mode, native recovery must be
configured for safe managed-agent recovery after pod replacement and stop/start.
Unless `spec.launchMode: Agent` is set, empty instructions select a shell running
`bash --noprofile --norc -i` to avoid implicit program execution from shell startup
files. An Agent `instructionsPrefix` alone never opts into agent mode.

Shell mode still prepares Runtime/Environment tools, bootstrap, generated files,
artifacts and MCP configuration. Existing `$(task.*)` and `.Task` placeholders
remain available, with empty instructions; Runtime launch and native recovery
identity/check/resume commands are not executed. Bootstrap remains trusted setup
code, so do not use it to launch an agent implicitly. On a new pod after the old pod
is confirmed gone or terminal, only the shell is recreated; users start programs
and invoke their native resume commands manually. Tasks still require instructions
and automatically launch the agent. See
[persistent Workspaces](/v1.12/concepts/persistent-workspaces/).

## Interactive agent launch

For a Workspace with `launchMode: Agent` and no instructions, use a CLI that starts interactively without a goal. A standalone positional `$(task.instructions)` in `launch.args` is omitted, not passed as an empty string. Embedded prompt substitutions fail. Flags are not removed: do not leave a flag such as `--goal` waiting for a value. The supplied OMP goal Runtime is for prompted requests. Use a dedicated interactive Runtime when the launch syntax differs.

Use `$(task.uid)` for the execution owner's UID when a tool needs a UUID. Keep its exact native session state on persistent storage and define identity, check and resume commands before relying on recovery. [Workspace launch and promotion](/v1.12/concepts/persistent-workspaces/#switch-a-prepared-shell-to-an-interactive-agent) covers stop/start and idle protection.

## Registry tools and image provenance

`spec.tool.providerID` and `spec.tool.tag` must match exactly one `providerId`/`tag`
entry in the installed Che AI Tool Registry's `registry.json`. The controller requires
one ConfigMap labeled `app.kubernetes.io/component=ai-tool-registry` and
`app.kubernetes.io/part-of=che.eclipse.org` in the platform namespace. A local PoC
registry file is not an alternative registry. The entry must declare a valid binary,
injector image and supported `init` or `bundle` pattern.

`tool` remains optional for genuinely external CLIs, but maintained OMP and Codex
Runtimes use `oh-my-pi/omp` (`init`) and `openai/codex` (`bundle`).
The independent [OMP provider](https://github.com/phbergsmann/che-omp-ai-tool)
and [Codex provider](/v1.12/guides/providers/#codex) own packaging,
multiarchitecture images, upstream updates, published registry assets and injector
tests. Administrators merge their released entries into the **existing** registry
using each provider's documented safe merge procedure; never replace the ConfigMap
with a standalone snapshot. Select the exact installed tag in every Runtime/tool
reference. A version file is not proof of published release/image availability.
Autocode never downloads a missing agent CLI as a fallback.

Dashboard selection triggers Che's normal injection. Autocode instead creates
DevWorkspaces programmatically and implements the equivalent registry injection;
merely selecting a provider in the dashboard does not inject it into generated
workspaces. Che owns editor definitions, workspace security and persistent storage;
Autocode owns invocation/configuration, orchestration, recovery and completion.

The backend uses the installed editor rather than a custom workspace image. It
flattens the editor definition, creates one shared `/injected-tools` volume and runs
each selected injector in `preStart`. An `init` entry copies its executable (and
optional `binary-bin` companion); `bundle` copies its packaged tree and links the
binary and optional Node executable. Registry setup runs in `postStart`; its code is
administrator-trusted, not sandboxed configuration. Registry injection does not
install tmux or every CLI dependency for you.

Inspect the registry's architecture declaration and the images' real platforms/ABI.
The backend does not choose an architecture-specific registry alternative or prove
native binary compatibility from `arch` metadata. Preserve the provider's
tagged-digest image reference (`repository:version@sha256:DIGEST`) where its injection
contract requires a tag; do not strip the tag while pinning the digest. Provider
tags such as `next` can move. The generated workspace records the
registry UID, the injected binaries and the declared injector images in its
`autocode.k8s-autocode.dev/registry-uid`, `tool-binaries` and `injector-images`
annotations; actual resolved images can be inspected in pod init-container `imageID`
status. These identify inputs, not a code-signing trust chain.

## Environments

An `AutocodeEnvironment` describes workspace-wide capabilities independent of the
primary agent; an Agent references at most one with `environmentRef`. It contains:

| Field | Meaning |
| --- | --- |
| `tools` | Additional registry provider/tag references |
| `bootstrap` | Ordered utility installers, run before Runtime bootstrap |
| `requiredBinaries` | Executables checked after all bootstrap |
| `env` | Non-secret variables shared with the agent |
| `files` | Generated files, rendered before Runtime files |
| `editorResources` | Editor contribution requests/limits, added by DWO to repository container resources |
| `artifactSources` | `AutocodeArtifactSource`s materialized before bootstrap ([artifacts and MCP](/v1.12/concepts/artifacts-and-mcp/)) |
| `mcpServers` | `AutocodeMCPServer`s exposed to `GoTemplate` files as `.MCPServers` |

Registry tools are composed deterministically: the Runtime tool first, then
Environment tools in declaration order. A repeated identical provider/tag is injected
once. One provider requested with two tags, two tools providing the same
`/injected-tools/bin` name, two tools with the same injector-image name, or two
`bundle` tools (each may provide the shared `node` link) are rejected as
`ToolUnresolvable` instead of depending on injection order. An unresolvable tool fails
the Task with a condition naming the provider and tag.

Environment and Runtime `env` keys may overlap only with identical rendered values;
otherwise the Task fails with `EnvironmentConflict`. Required binaries are merged in
order without duplicates.

Coexisting tools keep independent native state. OMP uses its own profile; Codex
uses its private native home (optionally selected with `CODEX_HOME`). Do not
generate or replace Codex login/configuration files as an incidental secondary-tool
installation. The presence of several tools does not launch them concurrently;
only the Runtime's launch command runs in the task session.

## Fields and defaults

| Field | Meaning |
| --- | --- |
| `tool` | Optional installed-registry provider/tag |
| `launch.command` | Required nonempty literal argv prefix; first element is the executable |
| `launch.args` | Additional literal argv elements |
| `bootstrap` | Ordered ExecCommands before launch; must tolerate interrupted startup/repetition |
| `requiredBinaries` | Extra non-registry utilities checked after bootstrap; `bash`, `tmux`, `timeout`, `git` and all Runtime/Environment injected tool binaries are checked automatically |
| `parameters` | Typed settings; see below |
| `files` | Generated configuration files; see below |
| `credentialSync` | Optional [broker-backed file synchronization](/v1.12/guides/credential-sync/) for trusted identities; separate from generated files and native tool installation |
| `workingDirectory` | Agent working directory; omitted means `/projects/source` |
| `env` | Non-secret launch/bootstrap environment; valid environment names only |
| `terminalStrategy` | `Tmux` only; API default `Tmux` |
| `completionStrategy` | `ProcessExit` or `Manual`; API/controller default `ProcessExit` |

Agent environment cannot override `PATH`, `CHE_DASHBOARD_URL`,
`CHE_PLUGIN_REGISTRY_URL`, `CHE_PROJECTS_ROOT`, `DEVWORKSPACE_NAME` or
`DEVWORKSPACE_NAMESPACE`. The backend supplies these editor variables from the
installed platform and workspace identity. The rendered Environment and Runtime
variables are set both on the generated editor container and on the task session.
They are fixed when the workspace is created.

Do not embed model/Git credentials in `env`, parameters, files, commands or
instructions. Use Che's namespace Secret mounts (for example
`controller.devfile.io/mount-to-devworkspace`) prepared before launch, and refer to the
mounted environment variable or file by **name** in generated configuration.

DWO clones the requested Git revision at `/projects/source` and applies its root
devfile before Autocode setup runs. Autocode verifies the native checkout without
cloning, fetching or resetting it; a missing/mismatched revision fails closed.
See [repository devfiles](/v1.12/concepts/repository-devfiles/) for native precedence,
container selection and the required root file. Use a commit SHA when
reproducibility matters. Each Autocode bootstrap command runs from `/projects`,
not from `workingDirectory`: explicitly pass/change to `$(task.directory)` when
needed. `workingDirectory` applies to the launched agent.

## Parameters

A Runtime declares parameters; Agents supply reusable values and Tasks or Workspaces
override them per request. The effective value is the Runtime `default`, replaced
by the Agent's value, replaced by the requesting resource's value:

```yaml
parameters:
  - name: model            # referenced as $(params.model)
    required: true
  - name: reasoningEffort
    enum: [minimal, low, medium, high]
    default: medium
  - name: contextWindow
    type: Integer          # String (default), Integer or Boolean
    default: "150000"
```

Before any workspace is created the controller rejects, as `InvalidParameters`:

- Agent, Task or Workspace values for parameters the Runtime does not declare;
- `required` parameters without an effective value;
- non-integer `Integer` values, `Boolean` values other than `true`/`false`, and
  values outside a non-empty `enum`.

Messages name the parameter, never its value. Integers are normalized (`007`
becomes `7`). An optional parameter without a default or supplied value is unset:
referencing it is a rendering error, not an empty string. Effective values are
recorded in `status.parameters`. Parameters are non-secret by contract; endpoints,
model identifiers, protocol choices and limits belong there, credentials do not.
Express model roles, reasoning effort or protocol settings in the CLI's own argv or
configuration format; the controller has no provider-specific knowledge.

## Generated files

`files` render agent-native configuration before launch:

| Field | Meaning |
| --- | --- |
| `name` | Identifier; `$(files.NAME)` expands to the absolute path |
| `location` | `Task` (default): `/home/user/.local/state/k8s-autocode/<session>/files/`; `Home`: `/home/user/` |
| `path` | Relative path below `location`; supports placeholders; may not escape `location` |
| `content` | Rendered by `engine` |
| `engine` | `Placeholder` (default): the argv placeholders below; `GoTemplate`: Go `text/template` |
| `mode` | Octal permission string, default `0600` |

Both locations are on the persistent home that the restricted workspace configuration
requires (`persistUserHome`), so configuration and native session state written there
survive workspace restarts; `/tmp` and other ephemeral paths cannot be the only store
for resumable state. The executor verifies the container's `$HOME` is that persistent
home, creates directories with a private umask and replaces each file atomically. File
content is never written to status, events or logs, but it is readable inside the
workspace: keep secrets out of it, except resolved MCP Secret values, which
`GoTemplate` files render deliberately.

### GoTemplate files

`engine: GoTemplate` uses Go [`text/template`](https://pkg.go.dev/text/template) for
content that needs iteration or conditionals, such as an MCP server list in an agent's
native format. The data is:

| Field | Content |
| --- | --- |
| `.Task` | `Instructions`, `Name`, `Namespace`, `Session`, `Directory`, `Home`, `StateDir`, `Source.Repository`, `Source.Revision` |
| `.Params` | Effective parameters; `Integer` and `Boolean` values are numbers and booleans. Empty for Environment files |
| `.Environment.Name` | Referenced Environment name |
| `.Files` | Generated file name → absolute path |
| `.MCPServers` | Effective MCP servers; see [artifacts and MCP](/v1.12/concepts/artifacts-and-mcp/#mcp-servers) |

Two functions encode values: `json` (any value as JSON, which is also valid YAML) and
`toml` (a string, boolean, integer, string list or string map as a TOML literal; maps
become inline tables with sorted, quoted keys). Missing map keys, such as an unset
parameter, are rendering errors, and output is limited to 1 MiB. Templates are trusted
Runtime/Environment input; they cannot read files or the network.

Each workspace has its own home, so `Home` files are per Task. Use `Home` for paths a
CLI reads by convention (for example an OMP profile under `~/.omp/profiles/`); use
`Task` and pass `$(files.NAME)` in argv or environment when the CLI accepts an
explicit path. Complete version-compatible first-run/login setup deliberately before
launch; do not bypass authentication or overwrite user configuration to hide onboarding.

Environment files may use `$(task.*)`, `$(environment.*)` and `$(files.*)`, but not
Runtime `$(params.*)`. Runtime files may use all placeholders. File names and resolved
paths must be unique across the Environment and the Runtime.

Pre-launch order is fixed: source checkout, artifacts, Environment bootstrap, Runtime
bootstrap, Environment files, Runtime files, required-executable checks, then launch.
Artifacts may therefore deliver scripts used by bootstrap; generated files may not
overlap artifact targets. Any rendering problem (`ConfigRenderFailed`,
`InvalidLaunchTemplate`, `InvalidBootstrapTemplate`, `InvalidEnvironmentTemplate`) or
artifact target rejection (`ArtifactTargetRejected`, `ArtifactTargetConflict`) fails the
Task before a workspace is created; a write failure fails it as `BootstrapFailed` and an
artifact failure as `ArtifactMaterializationFailed` before launch.

## Argv and placeholders

The executor concatenates `command` and `args`. Each list element stays one argument;
spaces, quotes and newlines in instructions do not split into shell tokens. There is
no implicit shell, globbing, pipe, redirect or command substitution in launch argv.
For example the checked-in OpenCode Runtime declares:

```yaml
launch:
  command: [opencode]
  args: [run, --format, json, '$(task.instructions)']
```

Placeholders are supported in bootstrap and launch argv, working directory, `env`,
file paths and file content:

| Placeholder | Value |
| --- | --- |
| `$(task.instructions)` | Agent prefix plus two newlines plus owner instructions, or instructions alone |
| `$(task.source.repository)` | Requested Git repository |
| `$(task.source.revision)` | Requested revision |
| `$(task.directory)` | `/projects/source` |
| `$(task.name)` | Task or Workspace resource name |
| `$(task.namespace)` | Requesting resource's namespace |
| `$(task.session)` | Deterministic `ac-<Task UID>` or `acw-<Workspace UID>` identifier |
| `$(task.home)` | Persistent home, `/home/user` |
| `$(task.stateDir)` | Owner-scoped state directory under the persistent home |
| `$(environment.name)` | Referenced Environment name, when one is referenced |
| `$(params.NAME)` | Effective parameter value (Runtime templates only) |
| `$(files.NAME)` | Absolute path of a generated file |

Any placeholder accepts a suffix for native configuration syntax:

- `$(X|json)` renders a JSON literal: a quoted, escaped string, or a bare number or
  boolean for `Integer`/`Boolean` parameters. The quoted form is also a valid YAML
  double-quoted scalar and TOML basic string.
- `$(X|jsonEscape)` renders only the escaped string body, for use inside an existing
  double-quoted string, such as `"autocode/$(params.model|jsonEscape)"`.

Expansion is one pass: placeholder-shaped text in substituted values is not expanded
again. `$$(` produces a literal `$(`, so shell command substitution in a declared
bootstrap script is written `$$(mktemp -d)`. Unknown, unset or unterminated
placeholders fail before any workspace is created.

Shell use is an explicit trust decision. If `sh -c` is necessary, keep script code
fixed and pass task data as positional argv, **not** interpolated shell source:

```yaml
bootstrap:
  - command: [sh, -c]
    args:
      - 'set -eu; test -d "$1"; test -d "$1/.git"'
      - sh
      - '$(task.directory)'
```

Do not put `$(task.instructions)` or parameter values inside a `sh -c` script. Even
one-pass template expansion cannot prevent the explicit shell from interpreting
injected script text.

If your CLI accepts explicit native-session naming, pass `$(task.session)` in the
CLI's real documented argv position. The controller then records this value as
`status.session.nativeID`; it does not invent a `--session` flag for every tool,
select recent sessions, or translate CLI protocols. No launch session placeholder means
no inferred native ID. A headless CLI may not support interactive follow-up even though
tmux attachment works.

For reliable pod-replacement resume, declare `recovery.identity`, `recovery.check`,
`recovery.resume` and `recovery.maxAttempts` (1–10). Identity prints exactly one
task-owned non-secret native session ID/path after launch. The controller records it;
check/resume can use `$(task.nativeSession)` as an argv element. These commands cannot
use task instructions. Do not interpolate the native ID into shell source. Check must
reject missing/incompatible state, and resume must use the exact identity without
replaying the original goal. The OMP sample uses a task-scoped `--session-dir`, requires
exactly one `.jsonl` file, and resumes that path with `--resume`. Ambiguity fails closed.

## Bootstrap capabilities and restricted execution

The editor must already support the controller's source/bootstrap harness: `sh`,
`git`, `timeout`, writable `/projects`, user home and the chosen commands' prerequisites.
Bootstrap is ordered, runs before launch and has a per-command limit of 120 seconds
or the remaining task deadline, whichever is shorter. Write idempotent steps: interrupted
startup may repeat them before launch is committed. Use staging, checksums and atomic
installation when downloading executables. Check actual shared-library compatibility;
`command -v`/executable checks alone do not prove a binary can run.

### Automatic tmux setup

Starting in v1.7.1, every Task and Workspace checks `tmux -V` after custom
bootstrap. No Environment or Runtime setting is required. An existing tmux
must work; Autocode does not replace a broken executable.

If tmux is absent, Autocode downloads the pinned CentOS Stream 9 tmux RPM
(`3.2a-7.el9`) for Linux x86_64 or arm64, checks its SHA-256, extracts only
the executable and tests it before installing it in `$HOME/.local/bin`.
It does not run a package manager or need root. The final development
container needs writable, executable home storage, HTTPS access to
`mirror.stream.centos.org`, `curl`, `sha256sum`, `rpm2archive`, `tar` and
compatible runtime libraries. A download, checksum or execution failure
stops preparation with `BootstrapFailed` before agent launch.

For offline networks, different platforms or incompatible libraries, supply
a working tmux in the development image or in your existing bootstrap.
The [v1.7.0 trial](/v1.12/operations/platforms/#dev-spaces-3315-shell-trial)
records the earlier behavior, not a live test of the installer.

OMP/Codex packaging and architecture selection belong to provider injectors, never
fallback Runtime downloads. Supply a genuinely compatible editor/utility bootstrap
for another platform; do not weaken pod security to compensate. The executor
prepends `/injected-tools/bin` and `$HOME/.local/bin` to execution PATH.

Workspace config must disable privilege escalation, drop ALL capabilities, add no
capabilities and persist user home. Runtime and Environment authors have
code-execution authority inside that boundary. Nested CLI sandbox support is **not**
implied: the historical Codex read-only bubblewrap probe failed under the restricted
container. Current examples must not silently fall back to `danger-full-access`.
If the chosen sandbox cannot operate, fail and require an administrator-reviewed
policy; do not weaken pod security to hide it. See [security](/v1.12/operations/security/).

## Completion and evidence

Choose `ProcessExit` only when the CLI exits after work; exit 0 means process success.
Choose `Manual` for a live session requiring authorized explicit attestation; early
exit fails even at code 0. The OMP sample's interactive `--goal` TUI stays alive after
its goal, so it uses `Manual`. Detachment is neither completion nor cancellation.
See [operations](/v1.12/operations/tasks/) for the exact annotations, attach tasks and loss rules.

A contribution of a new Runtime should include the registry provider/tag/image or the
pinned bootstrap artifact, editor/container platform and architecture, model API
compatibility, bootstrap capabilities, real launch command, completion behavior and
sanitized exercised proof. Do not add controller-side provider switches. Live
evidence for the samples and the distinct upstream Kubernetes/Che validation scope
is recorded in [development](/v1.12/contributing/development/#validation-records).

## Maintained profiles and historical validation

Use `runtime.yaml` (OpenCode), `omp-runtime.yaml`, `codex-runtime.yaml` and
`claude-runtime.yaml` in `public/examples/v1.12/`. The `coding-tools` Environment in
`environment.yaml` sets editor resources. The separate `secondary-codex-environment.yaml`
example requests registry-injected Codex for use with a different primary tool.
Choose one primary Runtime per Agent; Environment tools are not concurrent sessions.

OMP defaults to the user's native profile/auth/model; a task-only config overlay
enables goal mode without replacing native settings. Opt into the isolated
`autocode` profile to render MCP and configure custom models privately there.
The maintained provider examples and protocol-specific authentication requirements are described in [provider configuration](/v1.12/guides/providers/). Credentials are never Runtime parameters.

### Codex authentication and storage boundaries

Use the injected CLI's supported login flow in the intended user's private workspace
or provision administrator-approved credentials through Che mounts. Keep native
auth/config state private (owner-only permissions), separate from generated files
and artifacts. Do not overwrite an existing `auth.json` or `config.toml`, copy
laptop OAuth sessions into public examples, or disable authentication to bypass login.
An optional `CODEX_HOME` must point into reviewed private persistent storage.
Persistent home preserves login and native sessions across a **restart of that
workspace**; every new Task normally receives a new workspace/home. Cross-task login
reuse requires an explicitly reviewed per-user storage/access design and is not
promised by `persistUserHome`. Retention is not a cross-task credential-sharing API.

## Release scope

Product v1.12.0, commit `348c649851c2daddeed1f0b3484e7d493c072152`. Implementation and recorded validation are distinct; a procedure is not a claim that it was executed on every platform.
