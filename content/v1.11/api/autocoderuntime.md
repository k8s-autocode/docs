---
title: "AutocodeRuntime"
description: "AutocodeRuntime describes a CLI without a controller-side agent-specific driver."
---

# AutocodeRuntime

## YAML examples

[Download codex-runtime.yaml](/examples/v1.11/codex-runtime.yaml) · [Jump to fields](#fields)

Prepare the referenced resources and any required credentials before applying this manifest.

```yaml
apiVersion: autocode.k8s-autocode.dev/v1alpha1
kind: AutocodeRuntime
metadata:
  name: codex
spec:
  # Required installed entry: che-codex-ai-tool v0.163.0 (bundle).
  # Install this exact tag in the administrator-managed registry first. The full
  # bundle (including companion executables/resources) is required, not a lone binary.
  tool:
    providerID: openai/codex
    tag: v0.163.0
  terminalStrategy: Tmux
  completionStrategy: ProcessExit
  workingDirectory: $(task.directory)
  # Uses native model selection, authentication and config without writing files.
  # Provision a private per-user persistent HOME or CODEX_HOME and run
  # `codex login --device-auth` there before authenticated tasks. Autocode does not
  # itself guarantee cross-task home persistence. Never put credentials in images,
  # Git, Agent parameters or Task status, or share the credential volume across users.
  # Policy: workspace-write sandbox, no interactive approval escalation. Restricted
  # OpenShift nested sandbox support remains a manual validation gate: fail rather
  # than silently retrying with danger-full-access. Network remains policy-controlled.
  # Selected source: openai/codex rust-v0.163.0 codex-rs/exec/src/cli.rs and
  # codex-rs/utils/cli/src/shared_options.rs. Exec is noninteractive; its exit status
  # drives ProcessExit (not a textual success marker).
  launch:
    command: [codex]
    args: [exec, --sandbox, workspace-write, -C, $(task.directory), $(task.instructions)]
  # Optional custom model: explicitly add --model MODEL and repeatable -c overrides
  # to launch.args, e.g. -c 'model_provider="autocode"',
  # -c 'model_providers.autocode={name="Autocode",base_url="https://models.example.com/v1",wire_api="responses",requires_openai_auth=false}'.
  # These are process-only overrides: they do not overwrite ~/.codex/config.toml
  # or move/copy existing authentication. Configure credentials privately as needed.
  # Optional MCP: configure native mcp_servers in the user's existing Codex config;
  # Environment references alone do not rewrite that file or enable servers.
```

Other examples:

- [claude-runtime.yaml](/examples/v1.11/claude-runtime.yaml)
- [omp-runtime.yaml](/examples/v1.11/omp-runtime.yaml)
- [runtime.yaml](/examples/v1.11/runtime.yaml)

## API contract

Kubernetes API: `autocode.k8s-autocode.dev/v1alpha1`. Scope: **Namespaced**. Served: **true**. Storage version: **true**.

This reference describes the structural CRD contract. CEL rules are reproduced verbatim; offline JSON Schema checks do not execute CEL, admission defaulting, update immutability, cross-resource policy, or reconciliation. Validate those against a matching Kubernetes installation.

Non-Autocode YAML documents are explicitly classified with reasons in `scripts/reference/non-autocode.json`. External prerequisite documents are not claimed to pass Autocode schema validation.


## Fields

Required means required by the parent schema when that parent is present. Always include `apiVersion`, `kind` and `metadata` in your manifest. Defaults are applied by the server.

**spec**: [`bootstrap`](#specbootstrap), [`completionStrategy`](#speccompletionstrategy), [`credentialSync`](#speccredentialsync), [`env`](#specenv), [`files`](#specfiles), [`launch`](#speclaunch), [`parameters`](#specparameters), [`recovery`](#specrecovery), [`requiredBinaries`](#specrequiredbinaries), [`runtimeEvents`](#specruntimeevents), [`terminalStrategy`](#specterminalstrategy), [`tool`](#spectool), [`transcriptAdapter`](#spectranscriptadapter), [`workingDirectory`](#specworkingdirectory)

### Resource

Type: `object`. Required: **yes**.

AutocodeRuntime describes a CLI without a controller-side agent-specific driver.

- **Required child fields**: `spec`

### apiVersion

Type: `string`. Required: **no**.

APIVersion defines the versioned schema of this representation of an object.
Servers should convert recognized schemas to the latest internal value, and
may reject unrecognized values.
More info: https://git.k8s.io/community/contributors/devel/sig-architecture/api-conventions.md#resources

### kind

Type: `string`. Required: **no**.

Kind is a string value representing the REST resource this object represents.
Servers may infer this from the endpoint the client submits requests to.
Cannot be updated.
In CamelCase.
More info: https://git.k8s.io/community/contributors/devel/sig-architecture/api-conventions.md#types-kinds

### metadata

Type: `object`. Required: **no**.

No description supplied by the release schema.

### spec

Type: `object`. Required: **yes**.

AutocodeRuntimeSpec defines binary provisioning and invocation, not per-task instructions.

- **Required child fields**: `launch`

### spec.bootstrap

Type: `array`. Required: **no**.

Bootstrap is run before launch, after any Environment bootstrap, in order. Commands must be
idempotent across interrupted startup.

### spec.bootstrap[]

Type: `object`. Required: **no**.

ExecCommand is a literal argv; documented $(...) substitutions are expanded once.

- **Required child fields**: `command`

### spec.bootstrap[].args

Type: `array`. Required: **no**.

No description supplied by the release schema.

### spec.bootstrap[].args[]

Type: `string`. Required: **no**.

No description supplied by the release schema.

### spec.bootstrap[].command

Type: `array`. Required: **yes**.

No description supplied by the release schema.

- **Minimum items** (`minItems`): `1`

### spec.bootstrap[].command[]

Type: `string`. Required: **no**.

No description supplied by the release schema.

### spec.completionStrategy

Type: `string`. Required: **no**.

ProcessExit reports process success only. Manual requires an authorized completion annotation.

- **Default** (`default`): `ProcessExit`

- **Allowed values**: `ProcessExit`, `Manual`

### spec.credentialSync

Type: `array`. Required: **no**.

CredentialSync synchronizes only explicitly named credential files. Credential
contents are never rendered into Runtime parameters or resource status.

- **Maximum items** (`maxItems`): `32`

### spec.credentialSync[]

Type: `object`. Required: **no**.

CredentialSync configures one opaque credential file synchronized by the broker.
Remote Secret names, data keys and broker endpoints are administrator configuration.

- **Required child fields**: `config`, `type`

### spec.credentialSync[].config

Type: `object`. Required: **yes**.

CredentialSyncFileConfig names a logical broker key and its native local file.

- **Required child fields**: `key`, `path`

### spec.credentialSync[].config.direction

Type: `string`. Required: **no**.

No description supplied by the release schema.

- **Default** (`default`): `Bidirectional`

- **Allowed values**: `Bidirectional`

### spec.credentialSync[].config.key

Type: `string`. Required: **yes**.

Key is an allowlisted logical broker key, never a Kubernetes Secret name.

- **Maximum length** (`maxLength`): `63`

- **Pattern** (`pattern`): `^[a-z0-9]([-a-z0-9]*[a-z0-9])?$`

### spec.credentialSync[].config.mode

Type: `string`. Required: **no**.

No description supplied by the release schema.

- **Default** (`default`): `0600`

- **Allowed values**: `0600`

### spec.credentialSync[].config.path

Type: `string`. Required: **yes**.

Path is a literal, clean absolute file path under /home/user, outside reserved
controller state. Project paths are forbidden to prevent Git result publication.
Basenames beginning .autocode- are reserved for credential adapter state.

- **Maximum length** (`maxLength`): `1024`

- **Minimum length** (`minLength`): `1`

- **Pattern** (`pattern`): `^/home/user/.+$`

**CEL validation rules** (`x-kubernetes-validations`):

```yaml
x-kubernetes-validations:
- message: credential file basename uses reserved .autocode- prefix
  rule: '!self.matches(''(^|/)[.]autocode-[^/]*$'')'
```

### spec.credentialSync[].type

Type: `string`. Required: **yes**.

No description supplied by the release schema.

- **Allowed values**: `file`

### spec.env

Type: `object`. Required: **no**.

Env contains non-secret configuration and supports $(...) substitutions. Use Che's namespace
Secret mounts for credentials.

### spec.env{}

Type: `string`. Required: **no**.

No description supplied by the release schema.

### spec.files

Type: `array`. Required: **no**.

Files are rendered and written after bootstrap, before the agent launches.

- **List map keys**: `name`

- **List behavior** (`x-kubernetes-list-type`): `map`

### spec.files[]

Type: `object`. Required: **no**.

GeneratedFile is agent-native configuration rendered and written before launch.
Content must not contain secret material; reference Che-mounted Secret environment variables or files instead.

- **Required child fields**: `content`, `name`, `path`

### spec.files[].content

Type: `string`. Required: **yes**.

Content is rendered with the selected Engine.

### spec.files[].engine

Type: `string`. Required: **no**.

Engine selects Placeholder (one-pass $(...) substitution, as in argv) or GoTemplate (Go
text/template over task, parameter, file and MCP data, for iteration such as MCP server lists).

- **Default** (`default`): `Placeholder`

- **Allowed values**: `Placeholder`, `GoTemplate`

### spec.files[].location

Type: `string`. Required: **no**.

Location selects the persistent base directory: Task (task-scoped state under the workspace home) or Home.

- **Default** (`default`): `Task`

- **Allowed values**: `Task`, `Home`

### spec.files[].mode

Type: `string`. Required: **no**.

Mode is the octal file permission.

- **Default** (`default`): `0600`

- **Pattern** (`pattern`): `^0[0-7]{3}$`

### spec.files[].name

Type: `string`. Required: **yes**.

Name identifies the file in $(files.NAME), which expands to its absolute path.

- **Maximum length** (`maxLength`): `63`

- **Pattern** (`pattern`): `^[a-zA-Z][a-zA-Z0-9_-]*$`

### spec.files[].path

Type: `string`. Required: **yes**.

Path is relative to Location and supports $(...) substitutions; it cannot escape Location.

- **Maximum length** (`maxLength`): `1024`

- **Minimum length** (`minLength`): `1`

### spec.launch

Type: `object`. Required: **yes**.

ExecCommand is a literal argv; documented $(...) substitutions are expanded once.

- **Required child fields**: `command`

### spec.launch.args

Type: `array`. Required: **no**.

No description supplied by the release schema.

### spec.launch.args[]

Type: `string`. Required: **no**.

No description supplied by the release schema.

### spec.launch.command

Type: `array`. Required: **yes**.

No description supplied by the release schema.

- **Minimum items** (`minItems`): `1`

### spec.launch.command[]

Type: `string`. Required: **no**.

No description supplied by the release schema.

### spec.parameters

Type: `array`. Required: **no**.

Parameters declares typed settings resolved from Runtime default, Agent value, then Task override.

- **List map keys**: `name`

- **List behavior** (`x-kubernetes-list-type`): `map`

### spec.parameters[]

Type: `object`. Required: **no**.

ParameterSpec declares one typed, non-secret Runtime setting referenced as $(params.NAME).

- **Required child fields**: `name`

### spec.parameters[].default

Type: `string`. Required: **no**.

Default applies when neither the Agent nor the Task supplies a value.

### spec.parameters[].description

Type: `string`. Required: **no**.

No description supplied by the release schema.

### spec.parameters[].enum

Type: `array`. Required: **no**.

Enum restricts effective values when non-empty.

### spec.parameters[].enum[]

Type: `string`. Required: **no**.

No description supplied by the release schema.

### spec.parameters[].name

Type: `string`. Required: **yes**.

No description supplied by the release schema.

- **Maximum length** (`maxLength`): `63`

- **Pattern** (`pattern`): `^[a-zA-Z][a-zA-Z0-9_]*$`

### spec.parameters[].required

Type: `boolean`. Required: **no**.

Required rejects tasks whose effective value is absent. An optional parameter without a value
is unset, and referencing it is a rendering error.

### spec.parameters[].type

Type: `string`. Required: **no**.

Type validates supplied values. $(params.NAME|json) renders Integer and Boolean values as native JSON literals.

- **Default** (`default`): `String`

- **Allowed values**: `String`, `Integer`, `Boolean`

### spec.recovery

Type: `object`. Required: **no**.

Recovery resumes only an explicitly named native session after a confirmed pod replacement.
It never replays the original task instructions.

- **Required child fields**: `check`, `identity`, `maxAttempts`, `resume`

### spec.recovery.check

Type: `object`. Required: **yes**.

ExecCommand is a literal argv; documented $(...) substitutions are expanded once.

- **Required child fields**: `command`

### spec.recovery.check.args

Type: `array`. Required: **no**.

No description supplied by the release schema.

### spec.recovery.check.args[]

Type: `string`. Required: **no**.

No description supplied by the release schema.

### spec.recovery.check.command

Type: `array`. Required: **yes**.

No description supplied by the release schema.

- **Minimum items** (`minItems`): `1`

### spec.recovery.check.command[]

Type: `string`. Required: **no**.

No description supplied by the release schema.

### spec.recovery.identity

Type: `object`. Required: **yes**.

Identity prints exactly one task-owned native session ID/path after launch.

- **Required child fields**: `command`

### spec.recovery.identity.args

Type: `array`. Required: **no**.

No description supplied by the release schema.

### spec.recovery.identity.args[]

Type: `string`. Required: **no**.

No description supplied by the release schema.

### spec.recovery.identity.command

Type: `array`. Required: **yes**.

No description supplied by the release schema.

- **Minimum items** (`minItems`): `1`

### spec.recovery.identity.command[]

Type: `string`. Required: **no**.

No description supplied by the release schema.

### spec.recovery.maxAttempts

Type: `integer`. Required: **yes**.

No description supplied by the release schema.

- **Format** (`format`): `int32`

- **Maximum** (`maximum`): `10`

- **Minimum** (`minimum`): `1`

### spec.recovery.resume

Type: `object`. Required: **yes**.

ExecCommand is a literal argv; documented $(...) substitutions are expanded once.

- **Required child fields**: `command`

### spec.recovery.resume.args

Type: `array`. Required: **no**.

No description supplied by the release schema.

### spec.recovery.resume.args[]

Type: `string`. Required: **no**.

No description supplied by the release schema.

### spec.recovery.resume.command

Type: `array`. Required: **yes**.

No description supplied by the release schema.

- **Minimum items** (`minItems`): `1`

### spec.recovery.resume.command[]

Type: `string`. Required: **no**.

No description supplied by the release schema.

### spec.requiredBinaries

Type: `array`. Required: **no**.

RequiredBinaries are checked after bootstrap, including tmux and every injected registry tool binary.

### spec.requiredBinaries[]

Type: `string`. Required: **no**.

No description supplied by the release schema.

### spec.runtimeEvents

Type: `object`. Required: **no**.

RuntimeEvents opts into task-launch-scoped advisory telemetry, not completion.

- **Required child fields**: `version`

### spec.runtimeEvents.version

Type: `integer`. Required: **yes**.

No description supplied by the release schema.

**Allowed values** (`enum`):

```yaml
enum:
- 1
```

### spec.terminalStrategy

Type: `string`. Required: **no**.

No description supplied by the release schema.

- **Default** (`default`): `Tmux`

- **Allowed values**: `Tmux`

### spec.tool

Type: `object`. Required: **no**.

Tool optionally selects the Runtime's executable from the Che AI Tool Registry. Runtimes whose CLI
is not a registry entry provision it with pinned Bootstrap commands instead.

- **Required child fields**: `providerID`, `tag`

### spec.tool.providerID

Type: `string`. Required: **yes**.

No description supplied by the release schema.

- **Minimum length** (`minLength`): `1`

### spec.tool.tag

Type: `string`. Required: **yes**.

No description supplied by the release schema.

- **Minimum length** (`minLength`): `1`

### spec.transcriptAdapter

Type: `boolean`. Required: **no**.

TranscriptAdapter declares that launch and native resume consume the scoped
append capability. Owner consent and administrator configuration are also required.

### spec.workingDirectory

Type: `string`. Required: **no**.

WorkingDirectory defaults to the cloned project's root; supports $(...) substitutions.

## Provenance

> Generated. Do not edit by hand.

Product release: `v1.11.0`; commit: `ab222644ea4f6f92e0294423cd51036deac3cb02`.

