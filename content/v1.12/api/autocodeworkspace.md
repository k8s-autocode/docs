---
title: "AutocodeWorkspace"
description: "AutocodeWorkspace is a persistent interactive environment, never a Task execution target."
---

# AutocodeWorkspace

## YAML examples

[Download readme-workspace.yaml](/examples/v1.12/readme-workspace.yaml) · [Jump to fields](#fields)

See [which resources to create together](/v1.12/guides/examples/) before applying this manifest.

```yaml
apiVersion: autocode.k8s-autocode.dev/v1alpha1
kind: AutocodeWorkspace
metadata:
  name: readme-shell
spec:
  agentRef: readme-check
  source:
    repository: https://github.com/k8s-autocode/docs.git
    revision: ec3417ff4801d40cdc73b9821001c33ab435dd71
  state: Running
```

Other examples:

- [workspace.yaml](/examples/v1.12/workspace.yaml)

## API contract

Kubernetes API: `autocode.k8s-autocode.dev/v1alpha1`. Scope: **Namespaced**. Served: **true**. Storage version: **true**.

This reference describes the structural CRD contract. CEL rules are reproduced verbatim; offline JSON Schema checks do not execute CEL, admission defaulting, update immutability, cross-resource policy, or reconciliation. Validate those against a matching Kubernetes installation.

Non-Autocode YAML documents are explicitly classified with reasons in `scripts/reference/non-autocode.json`. External prerequisite documents are not claimed to pass Autocode schema validation.


## Fields

Required means required by the parent schema when that parent is present. Always include `apiVersion`, `kind` and `metadata` in your manifest. Defaults are applied by the server.

**spec**: [`agentRef`](#specagentref), [`instructions`](#specinstructions), [`launchMode`](#speclaunchmode), [`parameters`](#specparameters), [`serviceAccount`](#specserviceaccount), [`source`](#specsource), [`state`](#specstate), [`transcript`](#spectranscript)

**status**: [`artifacts`](#statusartifacts), [`conditions`](#statusconditions), [`observedGeneration`](#statusobservedgeneration), [`parameters`](#statusparameters), [`phase`](#statusphase), [`prepared`](#statusprepared), [`programStatus`](#statusprogramstatus), [`recovery`](#statusrecovery), [`session`](#statussession), [`sourceCommit`](#statussourcecommit), [`workspace`](#statusworkspace)

### Resource

Type: `object`. Required: **yes**.

AutocodeWorkspace is a persistent interactive environment, never a Task execution target.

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

AutocodeWorkspaceSpec preserves initial configuration while allowing start/stop transitions.

- **Required child fields**: `agentRef`, `source`

**CEL validation rules** (`x-kubernetes-validations`):

```yaml
x-kubernetes-validations:
- message: workspace configuration is immutable except state; create a new workspace
  rule: 'self.agentRef == oldSelf.agentRef && self.source == oldSelf.source && (has(self.instructions)
    ? self.instructions : "") == (has(oldSelf.instructions) ? oldSelf.instructions
    : "") && has(self.parameters) == has(oldSelf.parameters) && (!has(self.parameters)
    || self.parameters == oldSelf.parameters) && has(self.serviceAccount) == has(oldSelf.serviceAccount)
    && (!has(self.serviceAccount) || self.serviceAccount == oldSelf.serviceAccount)'
- message: transcript consent is immutable
  rule: (has(self.transcript) && self.transcript) == (has(oldSelf.transcript) && oldSelf.transcript)
- message: a shell cannot receive agent instructions
  rule: '!has(self.launchMode) || self.launchMode != ''Shell'' || !has(self.instructions)
    || self.instructions == ""'
- message: only a stopped shell can be promoted to Agent while stopped
  rule: '(has(self.launchMode) ? self.launchMode : "") == (has(oldSelf.launchMode)
    ? oldSelf.launchMode : "") || (oldSelf.state == ''Stopped'' && self.state == ''Stopped''
    && (!has(self.instructions) || self.instructions == "") && has(self.launchMode)
    && self.launchMode == ''Agent'')'
```

### spec.agentRef

Type: `string`. Required: **yes**.

No description supplied by the release schema.

- **Minimum length** (`minLength`): `1`

### spec.instructions

Type: `string`. Required: **no**.

Instructions are an optional initial prompt, never replayed on recovery.

### spec.launchMode

Type: `string`. Required: **no**.

LaunchMode defaults to Agent with instructions and Shell without them.
Agent without instructions starts the Runtime interactively, without a prompt.

- **Allowed values**: `Agent`, `Shell`

### spec.parameters

Type: `object`. Required: **no**.

Parameters override Agent values and Runtime defaults with non-secret typed settings.

**CEL validation rules** (`x-kubernetes-validations`):

```yaml
x-kubernetes-validations:
- message: parameter names must match the Runtime parameter name pattern
  rule: self.all(k, k.matches('^[a-zA-Z][a-zA-Z0-9_]*$'))
```

### spec.parameters{}

Type: `string`. Required: **no**.

No description supplied by the release schema.

### spec.serviceAccount

Type: `object`. Required: **no**.

ServiceAccount requests an explicitly policy-authorized workspace identity.

### spec.serviceAccount.annotations

Type: `object`. Required: **no**.

Annotations are non-secret identity configuration. Keys use Kubernetes
qualified names; at most 16 entries and 256 KiB of UTF-8 keys/values.
The entry bound keeps byte-budget CEL validation within API-server cost limits.

**Default** (`default`):

```yaml
default: {}
```

- **Maximum properties** (`maxProperties`): `16`

**CEL validation rules** (`x-kubernetes-validations`):

```yaml
x-kubernetes-validations:
- message: annotation keys must be Kubernetes qualified names
  rule: 'self.all(k, k.size() <= 317 && k.matches(''^([a-z0-9]([-a-z0-9]*[a-z0-9])?([.][a-z0-9]([-a-z0-9]*[a-z0-9])?)*/)?[A-Za-z0-9]([-A-Za-z0-9_.]*[A-Za-z0-9])?$'')
    && (k.contains(''/'') ? k.split(''/'')[0].size() <= 253 && k.split(''/'')[1].size()
    <= 63 : k.size() <= 63))'
- message: annotation values must not exceed 256 KiB
  rule: self.all(k, size(bytes(self[k])) <= 262144)
- message: annotation keys and values together must not exceed 256 KiB
  rule: self.map(k, size(bytes(k)) + size(bytes(self[k]))).sum() <= 262144
```

### spec.serviceAccount.annotations{}

Type: `string`. Required: **no**.

No description supplied by the release schema.

### spec.serviceAccount.name

Type: `string`. Required: **no**.

Name is a Kubernetes ServiceAccount name (a DNS subdomain).

- **Maximum length** (`maxLength`): `253`

- **Minimum length** (`minLength`): `1`

- **Pattern** (`pattern`): `^([a-z0-9]([-a-z0-9]*[a-z0-9])?)(\.[a-z0-9]([-a-z0-9]*[a-z0-9])?)*$`

### spec.source

Type: `object`. Required: **yes**.

WorkspaceSource declares initial Git input cloned by DWO. Subsequent Git state
belongs to the user; environment selection is automatic.

- **Required child fields**: `repository`, `revision`

### spec.source.repository

Type: `string`. Required: **yes**.

No description supplied by the release schema.

- **Minimum length** (`minLength`): `1`

### spec.source.revision

Type: `string`. Required: **yes**.

No description supplied by the release schema.

- **Minimum length** (`minLength`): `1`

### spec.state

Type: `string`. Required: **no**.

No description supplied by the release schema.

- **Default** (`default`): `Running`

- **Allowed values**: `Running`, `Stopped`

### spec.transcript

Type: `boolean`. Required: **no**.

Transcript opts a managed agent into the configured semantic capture adapter.

### status

Type: `object`. Required: **no**.

No description supplied by the release schema.

### status.artifacts

Type: `array`. Required: **no**.

No description supplied by the release schema.

- **List map keys**: `name`

- **List behavior** (`x-kubernetes-list-type`): `map`

### status.artifacts[]

Type: `object`. Required: **no**.

ArtifactStatus is the observed result of materializing one artifact entry.

- **Required child fields**: `name`, `result`, `target`

### status.artifacts[].digest

Type: `string`. Required: **no**.

Digest is the sha256 of the transferred non-Secret payload archive.

### status.artifacts[].installedTree

Type: `string`. Required: **no**.

InstalledTree binds an installed ImageVolume target to its initial file tree.
Absent for skipped or Secret-derived targets.

### status.artifacts[].name

Type: `string`. Required: **yes**.

Name is SOURCE/ENTRY.

### status.artifacts[].result

Type: `string`. Required: **yes**.

Result is Installed or Skipped (CopyIfAbsent with an existing target).

### status.artifacts[].revision

Type: `string`. Required: **no**.

Revision is the resolved Git commit or OCI manifest digest.

### status.artifacts[].sourceUID

Type: `string`. Required: **no**.

SourceUID prevents a recreated ArtifactSource from inheriting an installed tree.

### status.artifacts[].target

Type: `string`. Required: **yes**.

No description supplied by the release schema.

### status.conditions

Type: `array`. Required: **no**.

No description supplied by the release schema.

- **List map keys**: `type`

- **List behavior** (`x-kubernetes-list-type`): `map`

### status.conditions[]

Type: `object`. Required: **no**.

Condition contains details for one aspect of the current state of this API Resource.

- **Required child fields**: `lastTransitionTime`, `message`, `reason`, `status`, `type`

### status.conditions[].lastTransitionTime

Type: `string`. Required: **yes**.

lastTransitionTime is the last time the condition transitioned from one status to another.
This should be when the underlying condition changed.  If that is not known, then using the time when the API field changed is acceptable.

- **Format** (`format`): `date-time`

### status.conditions[].message

Type: `string`. Required: **yes**.

message is a human readable message indicating details about the transition.
This may be an empty string.

- **Maximum length** (`maxLength`): `32768`

### status.conditions[].observedGeneration

Type: `integer`. Required: **no**.

observedGeneration represents the .metadata.generation that the condition was set based upon.
For instance, if .metadata.generation is currently 12, but the .status.conditions[x].observedGeneration is 9, the condition is out of date
with respect to the current state of the instance.

- **Format** (`format`): `int64`

- **Minimum** (`minimum`): `0`

### status.conditions[].reason

Type: `string`. Required: **yes**.

reason contains a programmatic identifier indicating the reason for the condition's last transition.
Producers of specific condition types may define expected values and meanings for this field,
and whether the values are considered a guaranteed API.
The value should be a CamelCase string.
This field may not be empty.

- **Maximum length** (`maxLength`): `1024`

- **Minimum length** (`minLength`): `1`

- **Pattern** (`pattern`): `^[A-Za-z]([A-Za-z0-9_,:]*[A-Za-z0-9_])?$`

### status.conditions[].status

Type: `string`. Required: **yes**.

status of the condition, one of True, False, Unknown.

- **Allowed values**: `True`, `False`, `Unknown`

### status.conditions[].type

Type: `string`. Required: **yes**.

type of condition in CamelCase or in foo.example.com/CamelCase.

- **Maximum length** (`maxLength`): `316`

- **Pattern** (`pattern`): `^([a-z0-9]([-a-z0-9]*[a-z0-9])?(\.[a-z0-9]([-a-z0-9]*[a-z0-9])?)*/)?(([A-Za-z0-9][-A-Za-z0-9_.]*)?[A-Za-z0-9])$`

### status.observedGeneration

Type: `integer`. Required: **no**.

No description supplied by the release schema.

- **Format** (`format`): `int64`

### status.parameters

Type: `object`. Required: **no**.

No description supplied by the release schema.

### status.parameters{}

Type: `string`. Required: **no**.

No description supplied by the release schema.

### status.phase

Type: `string`. Required: **no**.

No description supplied by the release schema.

- **Allowed values**: `Pending`, `Starting`, `Running`, `Stopped`, `Failed`

### status.prepared

Type: `boolean`. Required: **no**.

No description supplied by the release schema.

### status.programStatus

Type: `object`. Required: **no**.

ProgramStatus is independent of the managed session's lifecycle.

- **Required child fields**: `attention`, `available`, `observedAt`, `podUID`, `records`

### status.programStatus.attention

Type: `boolean`. Required: **yes**.

No description supplied by the release schema.

### status.programStatus.available

Type: `boolean`. Required: **yes**.

No description supplied by the release schema.

### status.programStatus.observedAt

Type: `string`. Required: **yes**.

No description supplied by the release schema.

- **Format** (`format`): `date-time`

### status.programStatus.podUID

Type: `string`. Required: **yes**.

No description supplied by the release schema.

### status.programStatus.records

Type: `array`. Required: **yes**.

No description supplied by the release schema.

- **Maximum items** (`maxItems`): `64`

### status.programStatus.records[]

Type: `object`. Required: **no**.

ProgramRecord deliberately excludes free text, credentials and terminal output.

- **Required child fields**: `id`, `state`

### status.programStatus.records[].app

Type: `string`. Required: **no**.

No description supplied by the release schema.

- **Maximum length** (`maxLength`): `32`

### status.programStatus.records[].id

Type: `string`. Required: **yes**.

Empty for the root; slash-separated child segments otherwise.

- **Maximum length** (`maxLength`): `128`

### status.programStatus.records[].kind

Type: `string`. Required: **no**.

No description supplied by the release schema.

- **Allowed values**: `permission`, `question`, `auth`

### status.programStatus.records[].progress

Type: `string`. Required: **no**.

No description supplied by the release schema.

- **Pattern** (`pattern`): `^(100|[1-9]?[0-9])$`

### status.programStatus.records[].state

Type: `string`. Required: **yes**.

No description supplied by the release schema.

- **Allowed values**: `idle`, `working`, `blocked`, `done`, `error`

### status.recovery

Type: `object`. Required: **no**.

RecoveryStatus snapshots the declaration before launch; changing a Runtime cannot alter a live task.

- **Required child fields**: `check`, `directory`, `identity`, `maxAttempts`, `resume`

### status.recovery.attempts

Type: `integer`. Required: **no**.

No description supplied by the release schema.

- **Format** (`format`): `int32`

### status.recovery.check

Type: `object`. Required: **yes**.

ExecCommand is a literal argv; documented $(...) substitutions are expanded once.

- **Required child fields**: `command`

### status.recovery.check.args

Type: `array`. Required: **no**.

No description supplied by the release schema.

### status.recovery.check.args[]

Type: `string`. Required: **no**.

No description supplied by the release schema.

### status.recovery.check.command

Type: `array`. Required: **yes**.

No description supplied by the release schema.

- **Minimum items** (`minItems`): `1`

### status.recovery.check.command[]

Type: `string`. Required: **no**.

No description supplied by the release schema.

### status.recovery.directory

Type: `string`. Required: **yes**.

No description supplied by the release schema.

### status.recovery.env

Type: `object`. Required: **no**.

No description supplied by the release schema.

### status.recovery.env{}

Type: `string`. Required: **no**.

No description supplied by the release schema.

### status.recovery.identity

Type: `object`. Required: **yes**.

ExecCommand is a literal argv; documented $(...) substitutions are expanded once.

- **Required child fields**: `command`

### status.recovery.identity.args

Type: `array`. Required: **no**.

No description supplied by the release schema.

### status.recovery.identity.args[]

Type: `string`. Required: **no**.

No description supplied by the release schema.

### status.recovery.identity.command

Type: `array`. Required: **yes**.

No description supplied by the release schema.

- **Minimum items** (`minItems`): `1`

### status.recovery.identity.command[]

Type: `string`. Required: **no**.

No description supplied by the release schema.

### status.recovery.identityRecorded

Type: `boolean`. Required: **no**.

No description supplied by the release schema.

### status.recovery.maxAttempts

Type: `integer`. Required: **yes**.

No description supplied by the release schema.

- **Format** (`format`): `int32`

### status.recovery.podUID

Type: `string`. Required: **no**.

No description supplied by the release schema.

### status.recovery.resume

Type: `object`. Required: **yes**.

ExecCommand is a literal argv; documented $(...) substitutions are expanded once.

- **Required child fields**: `command`

### status.recovery.resume.args

Type: `array`. Required: **no**.

No description supplied by the release schema.

### status.recovery.resume.args[]

Type: `string`. Required: **no**.

No description supplied by the release schema.

### status.recovery.resume.command

Type: `array`. Required: **yes**.

No description supplied by the release schema.

- **Minimum items** (`minItems`): `1`

### status.recovery.resume.command[]

Type: `string`. Required: **no**.

No description supplied by the release schema.

### status.recovery.transcriptAdapter

Type: `boolean`. Required: **no**.

TranscriptAdapter freezes adapter availability at initial launch.

### status.session

Type: `object`. Required: **no**.

WorkspaceSessionStatus identifies a persistent managed session without Task result semantics.

### status.session.launchCommitted

Type: `boolean`. Required: **no**.

LaunchCommitted persists intent before launch to prevent unsafe instruction replay.

### status.session.name

Type: `string`. Required: **no**.

No description supplied by the release schema.

### status.session.nativeID

Type: `string`. Required: **no**.

No description supplied by the release schema.

### status.session.shell

Type: `object`. Required: **no**.

Shell is present for a managed plain shell and nil for a managed agent.

- **Required child fields**: `directory`

### status.session.shell.directory

Type: `string`. Required: **yes**.

No description supplied by the release schema.

### status.session.shell.env

Type: `object`. Required: **no**.

No description supplied by the release schema.

### status.session.shell.env{}

Type: `string`. Required: **no**.

No description supplied by the release schema.

### status.sourceCommit

Type: `string`. Required: **no**.

SourceCommit pins the initially prepared commit; later user Git changes are not reset.

### status.workspace

Type: `object`. Required: **no**.

No description supplied by the release schema.

### status.workspace.container

Type: `string`. Required: **no**.

No description supplied by the release schema.

### status.workspace.environmentSource

Type: `string`. Required: **no**.

EnvironmentSource records the environment chosen for this workspace.

- **Allowed values**: `RepositoryDevfile`, `PlatformDefault`

### status.workspace.id

Type: `string`. Required: **no**.

No description supplied by the release schema.

### status.workspace.name

Type: `string`. Required: **no**.

No description supplied by the release schema.

### status.workspace.podName

Type: `string`. Required: **no**.

No description supplied by the release schema.

### status.workspace.podUID

Type: `string`. Required: **no**.

No description supplied by the release schema.

### status.workspace.url

Type: `string`. Required: **no**.

No description supplied by the release schema.

## Provenance

> Generated. Do not edit by hand.

Product release: `v1.12.0`; commit: `348c649851c2daddeed1f0b3484e7d493c072152`.

