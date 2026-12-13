---
title: "AutocodeEnvironment"
description: "AutocodeEnvironment describes workspace tools and utilities independent of the primary agent."
---

# AutocodeEnvironment

## YAML examples

[Download environment.yaml](/examples/v1.6/environment.yaml) · [Jump to fields](#fields)

Prepare the referenced resources and any required credentials before applying this manifest.

```yaml
apiVersion: autocode.k8s-autocode.dev/v1alpha1
kind: AutocodeEnvironment
metadata:
  name: coding-tools
spec:
  requiredBinaries: [tmux, git]
  editorResources:
    memoryRequest: 1Gi
    memoryLimit: 4Gi
```

Other examples:

- [secondary-codex-environment.yaml](/examples/v1.6/secondary-codex-environment.yaml)

## API contract

Kubernetes API: `autocode.k8s-autocode.dev/v1alpha1`. Scope: **Namespaced**. Served: **true**. Storage version: **true**.

This reference describes the structural CRD contract. CEL rules are reproduced verbatim; offline JSON Schema checks do not execute CEL, admission defaulting, update immutability, cross-resource policy, or reconciliation. Validate those against a matching Kubernetes installation.

Non-Autocode YAML documents are explicitly classified with reasons in `scripts/reference/non-autocode.json`. External prerequisite documents are not claimed to pass Autocode schema validation.


## Fields

Required means required by the parent schema when that parent is present. Always include `apiVersion`, `kind` and `metadata` in your manifest. Defaults are applied by the server.

**spec**: [`artifactSources`](#specartifactsources), [`bootstrap`](#specbootstrap), [`editorResources`](#speceditorresources), [`env`](#specenv), [`files`](#specfiles), [`mcpServers`](#specmcpservers), [`requiredBinaries`](#specrequiredbinaries), [`tools`](#spectools)

### Resource

Type: `object`. Required: **yes**.

AutocodeEnvironment describes workspace tools and utilities independent of the primary agent.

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

AutocodeEnvironmentSpec describes workspace-wide capabilities shared by the agents that reference it.

### spec.artifactSources

Type: `array`. Required: **no**.

ArtifactSources are materialized in order, after source checkout and before bootstrap.

- **List behavior** (`x-kubernetes-list-type`): `set`

### spec.artifactSources[]

Type: `string`. Required: **no**.

No description supplied by the release schema.

### spec.bootstrap

Type: `array`. Required: **no**.

Bootstrap provisions workspace utilities that are not registry entries, before Runtime bootstrap.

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

### spec.editorResources

Type: `object`. Required: **no**.

EditorResources override the installed editor contribution's requests and limits.
DWO adds that contribution to the repository container's resources (or platform defaults).
Agent CLIs share the resulting container with the editor.

### spec.editorResources.cpuLimit

Type: `unspecified`. Required: **no**.

No description supplied by the release schema.

**Alternative schemas** (`anyOf`):

```yaml
anyOf:
- type: integer
- type: string
```

- **Pattern** (`pattern`): `^(\+|-)?(([0-9]+(\.[0-9]*)?)|(\.[0-9]+))(([KMGTPE]i)|[numkMGTPE]|([eE](\+|-)?(([0-9]+(\.[0-9]*)?)|(\.[0-9]+))))?$`

- **Accepts integer or string** (`x-kubernetes-int-or-string`): `true`

### spec.editorResources.cpuRequest

Type: `unspecified`. Required: **no**.

No description supplied by the release schema.

**Alternative schemas** (`anyOf`):

```yaml
anyOf:
- type: integer
- type: string
```

- **Pattern** (`pattern`): `^(\+|-)?(([0-9]+(\.[0-9]*)?)|(\.[0-9]+))(([KMGTPE]i)|[numkMGTPE]|([eE](\+|-)?(([0-9]+(\.[0-9]*)?)|(\.[0-9]+))))?$`

- **Accepts integer or string** (`x-kubernetes-int-or-string`): `true`

### spec.editorResources.memoryLimit

Type: `unspecified`. Required: **no**.

No description supplied by the release schema.

**Alternative schemas** (`anyOf`):

```yaml
anyOf:
- type: integer
- type: string
```

- **Pattern** (`pattern`): `^(\+|-)?(([0-9]+(\.[0-9]*)?)|(\.[0-9]+))(([KMGTPE]i)|[numkMGTPE]|([eE](\+|-)?(([0-9]+(\.[0-9]*)?)|(\.[0-9]+))))?$`

- **Accepts integer or string** (`x-kubernetes-int-or-string`): `true`

### spec.editorResources.memoryRequest

Type: `unspecified`. Required: **no**.

No description supplied by the release schema.

**Alternative schemas** (`anyOf`):

```yaml
anyOf:
- type: integer
- type: string
```

- **Pattern** (`pattern`): `^(\+|-)?(([0-9]+(\.[0-9]*)?)|(\.[0-9]+))(([KMGTPE]i)|[numkMGTPE]|([eE](\+|-)?(([0-9]+(\.[0-9]*)?)|(\.[0-9]+))))?$`

- **Accepts integer or string** (`x-kubernetes-int-or-string`): `true`

### spec.env

Type: `object`. Required: **no**.

Env contains non-secret configuration shared with the agent; keys may not conflict with Runtime Env.

### spec.env{}

Type: `string`. Required: **no**.

No description supplied by the release schema.

### spec.files

Type: `array`. Required: **no**.

Files are rendered before Runtime files. They may use $(task.*), $(environment.*) and $(files.*),
but not Runtime $(params.*).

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

### spec.mcpServers

Type: `array`. Required: **no**.

MCPServers are exposed in declaration order to GoTemplate generated files as .MCPServers.

- **List behavior** (`x-kubernetes-list-type`): `set`

### spec.mcpServers[]

Type: `string`. Required: **no**.

No description supplied by the release schema.

### spec.requiredBinaries

Type: `array`. Required: **no**.

RequiredBinaries are checked after all bootstrap commands.

### spec.requiredBinaries[]

Type: `string`. Required: **no**.

No description supplied by the release schema.

### spec.tools

Type: `array`. Required: **no**.

Tools are additional Che AI Tool Registry entries injected alongside the Runtime tool. Identical
references are injected once; different tags of one provider or overlapping binaries are rejected.

### spec.tools[]

Type: `object`. Required: **no**.

ToolReference selects an entry in the administrator-managed Eclipse Che registry.

- **Required child fields**: `providerID`, `tag`

### spec.tools[].providerID

Type: `string`. Required: **yes**.

No description supplied by the release schema.

- **Minimum length** (`minLength`): `1`

### spec.tools[].tag

Type: `string`. Required: **yes**.

No description supplied by the release schema.

- **Minimum length** (`minLength`): `1`

## Provenance

> Generated. Do not edit by hand.

Product release: `v1.6.2`; commit: `a13c82fbf51c27a2a55391c30833560a0fbf6b61`.

