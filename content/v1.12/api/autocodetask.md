---
title: "AutocodeTask"
description: "AutocodeTask is one immutable coding request with bounded current-state status."
---

# AutocodeTask

## YAML examples

[Download readme-task.yaml](/examples/v1.12/readme-task.yaml) · [Jump to fields](#fields)

See [which resources to create together](/v1.12/guides/examples/) before applying this manifest.

```yaml
apiVersion: autocode.k8s-autocode.dev/v1alpha1
kind: AutocodeTask
metadata:
  name: check-readme
spec:
  agentRef: readme-check
  source:
    repository: https://github.com/k8s-autocode/docs.git
    revision: ec3417ff4801d40cdc73b9821001c33ab435dd71
  instructions: "# Autocode documentation"
  timeout: 5m
  workspaceRetention: Never
  completionPolicy:
    changes: Optional
    pullRequest: Optional
    gitMode: Agent
```

Other examples:

- [codex-task.yaml](/examples/v1.12/codex-task.yaml)
- [mobile-task.yaml](/examples/v1.12/mobile-task.yaml)
- [omp-task.yaml](/examples/v1.12/omp-task.yaml)
- [task.yaml](/examples/v1.12/task.yaml)

## API contract

Kubernetes API: `autocode.k8s-autocode.dev/v1alpha1`. Scope: **Namespaced**. Served: **true**. Storage version: **true**.

This reference describes the structural CRD contract. CEL rules are reproduced verbatim; offline JSON Schema checks do not execute CEL, admission defaulting, update immutability, cross-resource policy, or reconciliation. Validate those against a matching Kubernetes installation.

Non-Autocode YAML documents are explicitly classified with reasons in `scripts/reference/non-autocode.json`. External prerequisite documents are not claimed to pass Autocode schema validation.


## Metadata annotations

Annotation identifiers exported from the release API constants. Authorization and reconciliation semantics are controller-side policy, not structural schema validation.

- `CancelAnnotation`: `autocode.k8s-autocode.dev/cancel`
- `CompleteAnnotation`: `autocode.k8s-autocode.dev/complete`

## Fields

Required means required by the parent schema when that parent is present. Always include `apiVersion`, `kind` and `metadata` in your manifest. Defaults are applied by the server.

**spec**: [`agentRef`](#specagentref), [`completionPolicy`](#speccompletionpolicy), [`instructions`](#specinstructions), [`parameters`](#specparameters), [`priority`](#specpriority), [`retryPolicy`](#specretrypolicy), [`serviceAccount`](#specserviceaccount), [`source`](#specsource), [`startupTimeout`](#specstartuptimeout), [`timeout`](#spectimeout), [`transcript`](#spectranscript), [`ttlSecondsAfterFinished`](#specttlsecondsafterfinished), [`workspaceRetention`](#specworkspaceretention), [`workspaceTTLSeconds`](#specworkspacettlseconds)

**status**: [`admittedAt`](#statusadmittedat), [`artifacts`](#statusartifacts), [`completionEvidence`](#statuscompletionevidence), [`completionPolicy`](#statuscompletionpolicy), [`completionStrategy`](#statuscompletionstrategy), [`conditions`](#statusconditions), [`deadlineAt`](#statusdeadlineat), [`finishedAt`](#statusfinishedat), [`lastFailureReason`](#statuslastfailurereason), [`observedGeneration`](#statusobservedgeneration), [`parameters`](#statusparameters), [`phase`](#statusphase), [`programStatus`](#statusprogramstatus), [`recovery`](#statusrecovery), [`result`](#statusresult), [`retryAt`](#statusretryat), [`retryCount`](#statusretrycount), [`runtimeActivity`](#statusruntimeactivity), [`session`](#statussession), [`startedAt`](#statusstartedat), [`startupDeadlineAt`](#statusstartupdeadlineat), [`workspace`](#statusworkspace)

### Resource

Type: `object`. Required: **yes**.

AutocodeTask is one immutable coding request with bounded current-state status.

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

AutocodeTaskSpec is immutable. Cancel/complete via the documented metadata annotations.

- **Required child fields**: `agentRef`, `instructions`, `source`

**CEL validation rules** (`x-kubernetes-validations`):

```yaml
x-kubernetes-validations:
- message: task spec is immutable; create a new task
  rule: self == oldSelf
```

### spec.agentRef

Type: `string`. Required: **yes**.

No description supplied by the release schema.

- **Minimum length** (`minLength`): `1`

### spec.completionPolicy

Type: `object`. Required: **no**.

CompletionPolicy separates result requirements from process state and human attachment.

### spec.completionPolicy.changes

Type: `string`. Required: **no**.

Changes defaults to Required; Optional explicitly permits a no-change result.

- **Default** (`default`): `Required`

- **Allowed values**: `Required`, `Optional`

### spec.completionPolicy.gitMode

Type: `string`. Required: **no**.

GitMode selects agent-managed Git or the operator-configured trusted helper.

- **Default** (`default`): `Agent`

- **Allowed values**: `Agent`, `Trusted`

### spec.completionPolicy.pullRequest

Type: `string`. Required: **no**.

PullRequest requires canonical GitHub identity/head/base validation when Required.

- **Default** (`default`): `Optional`

- **Allowed values**: `Required`, `Optional`

### spec.instructions

Type: `string`. Required: **yes**.

No description supplied by the release schema.

- **Minimum length** (`minLength`): `1`

### spec.parameters

Type: `object`. Required: **no**.

Parameters override Agent values and Runtime defaults for this request only.

**CEL validation rules** (`x-kubernetes-validations`):

```yaml
x-kubernetes-validations:
- message: parameter names must match the Runtime parameter name pattern
  rule: self.all(k, k.matches('^[a-zA-Z][a-zA-Z0-9_]*$'))
```

### spec.parameters{}

Type: `string`. Required: **no**.

No description supplied by the release schema.

### spec.priority

Type: `integer`. Required: **no**.

Higher priorities are admitted first; equal priorities use creation time then UID.

- **Format** (`format`): `int32`

### spec.retryPolicy

Type: `object`. Required: **no**.

RetryPolicy permits fresh attempts only before an agent launch has been committed.

- **Required child fields**: `maxRetries`

### spec.retryPolicy.backoffSeconds

Type: `integer`. Required: **no**.

No description supplied by the release schema.

- **Default** (`default`): `10`

- **Format** (`format`): `int32`

- **Maximum** (`maximum`): `3600`

- **Minimum** (`minimum`): `1`

### spec.retryPolicy.maxRetries

Type: `integer`. Required: **yes**.

No description supplied by the release schema.

- **Format** (`format`): `int32`

- **Maximum** (`maximum`): `10`

- **Minimum** (`minimum`): `0`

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

Source identifies the Git input cloned by DWO.

- **Required child fields**: `repository`, `revision`

### spec.source.baseBranch

Type: `string`. Required: **no**.

BaseBranch names the explicit PR target. Required for PR-required/trusted Git completion.

- **Maximum length** (`maxLength`): `200`

### spec.source.repository

Type: `string`. Required: **yes**.

No description supplied by the release schema.

- **Minimum length** (`minLength`): `1`

### spec.source.revision

Type: `string`. Required: **yes**.

No description supplied by the release schema.

- **Minimum length** (`minLength`): `1`

### spec.startupTimeout

Type: `string`. Required: **no**.

StartupTimeout bounds admitted workspace startup, independently of queue time.

- **Default** (`default`): `10m`

- **Pattern** (`pattern`): `^([0-9]+(h|m|s))+$`

### spec.timeout

Type: `string`. Required: **no**.

Timeout is an execution deadline starting immediately before bootstrap/launch, not workspace startup.

- **Pattern** (`pattern`): `^([0-9]+(h|m|s))+$`

### spec.transcript

Type: `boolean`. Required: **no**.

Transcript opts into the configured semantic capture adapter for this owner only.

### spec.ttlSecondsAfterFinished

Type: `integer`. Required: **no**.

No description supplied by the release schema.

- **Format** (`format`): `int64`

- **Maximum** (`maximum`): `315360000`

- **Minimum** (`minimum`): `0`

### spec.workspaceRetention

Type: `string`. Required: **no**.

Always retains a stopped workspace; OnFailure retains Failed/Cancelled workspaces; Never deletes it.

- **Default** (`default`): `Always`

- **Allowed values**: `Always`, `OnFailure`, `Never`

### spec.workspaceTTLSeconds

Type: `integer`. Required: **no**.

No description supplied by the release schema.

- **Format** (`format`): `int64`

- **Maximum** (`maximum`): `315360000`

- **Minimum** (`minimum`): `0`

### status

Type: `object`. Required: **no**.

No description supplied by the release schema.

### status.admittedAt

Type: `string`. Required: **no**.

Admission is persisted before provisioning, so restart does not lose concurrency reservations.

- **Format** (`format`): `date-time`

### status.artifacts

Type: `array`. Required: **no**.

Artifacts record materialized artifact identities; Secret content and digests are never recorded.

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

### status.completionEvidence

Type: `string`. Required: **no**.

CompletionEvidence checkpoints declared completion before quiescing the agent.

- **Allowed values**: `ManualAttestation`, `ProcessExit`

### status.completionPolicy

Type: `object`. Required: **no**.

CompletionPolicy declares required result evidence independently of agent liveness.
Runtime completionStrategy supplies the process or authorized manual attestation.

### status.completionPolicy.changes

Type: `string`. Required: **no**.

Changes defaults to Required; Optional explicitly permits a no-change result.

- **Default** (`default`): `Required`

- **Allowed values**: `Required`, `Optional`

### status.completionPolicy.gitMode

Type: `string`. Required: **no**.

GitMode selects agent-managed Git or the operator-configured trusted helper.

- **Default** (`default`): `Agent`

- **Allowed values**: `Agent`, `Trusted`

### status.completionPolicy.pullRequest

Type: `string`. Required: **no**.

PullRequest requires canonical GitHub identity/head/base validation when Required.

- **Default** (`default`): `Optional`

- **Allowed values**: `Required`, `Optional`

### status.completionStrategy

Type: `string`. Required: **no**.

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

### status.deadlineAt

Type: `string`. Required: **no**.

DeadlineAt, CompletionStrategy and Parameters snapshot resolved defaults before launch.

- **Format** (`format`): `date-time`

### status.finishedAt

Type: `string`. Required: **no**.

No description supplied by the release schema.

- **Format** (`format`): `date-time`

### status.lastFailureReason

Type: `string`. Required: **no**.

No description supplied by the release schema.

### status.observedGeneration

Type: `integer`. Required: **no**.

No description supplied by the release schema.

- **Format** (`format`): `int64`

### status.parameters

Type: `object`. Required: **no**.

Parameters are the effective non-secret Runtime parameter values used for rendering.

### status.parameters{}

Type: `string`. Required: **no**.

No description supplied by the release schema.

### status.phase

Type: `string`. Required: **no**.

No description supplied by the release schema.

- **Allowed values**: `Pending`, `Starting`, `Running`, `Succeeded`, `Failed`, `Cancelled`

### status.programStatus

Type: `object`. Required: **no**.

ProgramStatus is untrusted OSC 7501 metadata, never completion evidence.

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

### status.result

Type: `object`. Required: **no**.

GitResultStatus is bounded source-control evidence, never terminal output or credentials.
Nonempty BaseCommit/Branch/HeadCommit identify a successfully inspected result;
Changed=false then distinguishes no changes from an uninspected repository.

### status.result.baseBranch

Type: `string`. Required: **no**.

No description supplied by the release schema.

### status.result.baseCommit

Type: `string`. Required: **no**.

No description supplied by the release schema.

### status.result.branch

Type: `string`. Required: **no**.

No description supplied by the release schema.

### status.result.changed

Type: `boolean`. Required: **no**.

No description supplied by the release schema.

### status.result.dirty

Type: `boolean`. Required: **no**.

No description supplied by the release schema.

### status.result.headCommit

Type: `string`. Required: **no**.

No description supplied by the release schema.

### status.result.pullRequestNumber

Type: `integer`. Required: **no**.

No description supplied by the release schema.

- **Format** (`format`): `int64`

### status.result.pullRequestState

Type: `string`. Required: **no**.

No description supplied by the release schema.

### status.result.pullRequestURL

Type: `string`. Required: **no**.

No description supplied by the release schema.

### status.retryAt

Type: `string`. Required: **no**.

No description supplied by the release schema.

- **Format** (`format`): `date-time`

### status.retryCount

Type: `integer`. Required: **no**.

No description supplied by the release schema.

- **Format** (`format`): `int32`

### status.runtimeActivity

Type: `object`. Required: **no**.

RuntimeActivityStatus is a bounded, secret-free current observation, never an event history.

- **Required child fields**: `eventID`, `kind`, `nativeSessionID`, `observedAt`, `sequence`, `sessionID`, `summary`, `version`

### status.runtimeActivity.eventID

Type: `string`. Required: **yes**.

No description supplied by the release schema.

- **Maximum length** (`maxLength`): `145`

### status.runtimeActivity.kind

Type: `string`. Required: **yes**.

No description supplied by the release schema.

- **Allowed values**: `Activity`, `Tool`, `WaitingForInput`, `Retry`, `Compaction`, `Completed`

### status.runtimeActivity.nativeSessionID

Type: `string`. Required: **yes**.

No description supplied by the release schema.

- **Maximum length** (`maxLength`): `128`

### status.runtimeActivity.observedAt

Type: `string`. Required: **yes**.

No description supplied by the release schema.

- **Format** (`format`): `date-time`

### status.runtimeActivity.sequence

Type: `integer`. Required: **yes**.

No description supplied by the release schema.

- **Format** (`format`): `int64`

- **Maximum** (`maximum`): `9007199254740991`

- **Minimum** (`minimum`): `1`

### status.runtimeActivity.sessionID

Type: `string`. Required: **yes**.

No description supplied by the release schema.

- **Maximum length** (`maxLength`): `128`

### status.runtimeActivity.summary

Type: `string`. Required: **yes**.

No description supplied by the release schema.

- **Maximum length** (`maxLength`): `64`

### status.runtimeActivity.version

Type: `integer`. Required: **yes**.

No description supplied by the release schema.

**Allowed values** (`enum`):

```yaml
enum:
- 1
```

### status.session

Type: `object`. Required: **no**.

No description supplied by the release schema.

### status.session.eventSessionID

Type: `string`. Required: **no**.

EventSessionID is the public launch generation, rotated on native resume.
Credentials and replay fences live exclusively in controller-owned Secrets.

- **Maximum length** (`maxLength`): `128`

### status.session.exitCode

Type: `integer`. Required: **no**.

No description supplied by the release schema.

- **Format** (`format`): `int32`

### status.session.launchCommitted

Type: `boolean`. Required: **no**.

LaunchCommitted records launch intent before execution, permitting safe crash recovery checks.

### status.session.name

Type: `string`. Required: **no**.

Name identifies the task-owned tmux server session; it is not a pod identity.

### status.session.nativeID

Type: `string`. Required: **no**.

NativeID is passed as $(task.session) for Runtime-native session naming. No recent-session guessing.

### status.startedAt

Type: `string`. Required: **no**.

No description supplied by the release schema.

- **Format** (`format`): `date-time`

### status.startupDeadlineAt

Type: `string`. Required: **no**.

No description supplied by the release schema.

- **Format** (`format`): `date-time`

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

