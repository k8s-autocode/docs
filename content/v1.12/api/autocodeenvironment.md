---
title: "AutocodeEnvironment"
description: "Generated AutocodeEnvironment API contract for v1.12"
---

# AutocodeEnvironment

> Generated. Do not edit by hand.

Product release: `v1.12.0`; commit: `348c649851c2daddeed1f0b3484e7d493c072152`.

Kubernetes API: `autocode.k8s-autocode.dev/v1alpha1`. Scope: **Namespaced**. Served: **true**. Storage version: **true**.

This reference describes the structural CRD contract. CEL rules are reproduced verbatim; offline JSON Schema checks do not execute CEL, admission defaulting, update immutability, cross-resource policy, or reconciliation. Validate those against a matching Kubernetes installation.

Non-Autocode YAML documents are explicitly classified with reasons in `scripts/reference/non-autocode.json`. External prerequisite documents are not claimed to pass Autocode schema validation.

## YAML examples

- [environment.yaml](/examples/v1.12/environment.yaml)
- [secondary-codex-environment.yaml](/examples/v1.12/secondary-codex-environment.yaml)

## Fields

Required means required by the immediate parent when that parent is present. Defaults are server-side schema defaults, not client-side substitutions. Missing descriptions are explicitly identified rather than inferred.

### Resource

Type: `object`. Required: **yes**.

AutocodeEnvironment describes workspace tools and utilities independent of the primary agent.

Constraints and schema annotations:

```json
{
  "required": [
    "spec"
  ]
}
```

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

Constraints and schema annotations:

```json
{
  "x-kubernetes-list-type": "set"
}
```

### spec.artifactSources[]

Type: `string`. Required: **no**.

No description supplied by the release schema.

### spec.bootstrap

Type: `array`. Required: **no**.

Bootstrap provisions workspace utilities that are not registry entries, before Runtime bootstrap.

### spec.bootstrap[]

Type: `object`. Required: **no**.

ExecCommand is a literal argv; documented $(...) substitutions are expanded once.

Constraints and schema annotations:

```json
{
  "required": [
    "command"
  ]
}
```

### spec.bootstrap[].args

Type: `array`. Required: **no**.

No description supplied by the release schema.

### spec.bootstrap[].args[]

Type: `string`. Required: **no**.

No description supplied by the release schema.

### spec.bootstrap[].command

Type: `array`. Required: **yes**.

No description supplied by the release schema.

Constraints and schema annotations:

```json
{
  "minItems": 1
}
```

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

Constraints and schema annotations:

```json
{
  "anyOf": [
    {
      "type": "integer"
    },
    {
      "type": "string"
    }
  ],
  "pattern": "^(\\+|-)?(([0-9]+(\\.[0-9]*)?)|(\\.[0-9]+))(([KMGTPE]i)|[numkMGTPE]|([eE](\\+|-)?(([0-9]+(\\.[0-9]*)?)|(\\.[0-9]+))))?$",
  "x-kubernetes-int-or-string": true
}
```

### spec.editorResources.cpuRequest

Type: `unspecified`. Required: **no**.

No description supplied by the release schema.

Constraints and schema annotations:

```json
{
  "anyOf": [
    {
      "type": "integer"
    },
    {
      "type": "string"
    }
  ],
  "pattern": "^(\\+|-)?(([0-9]+(\\.[0-9]*)?)|(\\.[0-9]+))(([KMGTPE]i)|[numkMGTPE]|([eE](\\+|-)?(([0-9]+(\\.[0-9]*)?)|(\\.[0-9]+))))?$",
  "x-kubernetes-int-or-string": true
}
```

### spec.editorResources.memoryLimit

Type: `unspecified`. Required: **no**.

No description supplied by the release schema.

Constraints and schema annotations:

```json
{
  "anyOf": [
    {
      "type": "integer"
    },
    {
      "type": "string"
    }
  ],
  "pattern": "^(\\+|-)?(([0-9]+(\\.[0-9]*)?)|(\\.[0-9]+))(([KMGTPE]i)|[numkMGTPE]|([eE](\\+|-)?(([0-9]+(\\.[0-9]*)?)|(\\.[0-9]+))))?$",
  "x-kubernetes-int-or-string": true
}
```

### spec.editorResources.memoryRequest

Type: `unspecified`. Required: **no**.

No description supplied by the release schema.

Constraints and schema annotations:

```json
{
  "anyOf": [
    {
      "type": "integer"
    },
    {
      "type": "string"
    }
  ],
  "pattern": "^(\\+|-)?(([0-9]+(\\.[0-9]*)?)|(\\.[0-9]+))(([KMGTPE]i)|[numkMGTPE]|([eE](\\+|-)?(([0-9]+(\\.[0-9]*)?)|(\\.[0-9]+))))?$",
  "x-kubernetes-int-or-string": true
}
```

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

Constraints and schema annotations:

```json
{
  "x-kubernetes-list-map-keys": [
    "name"
  ],
  "x-kubernetes-list-type": "map"
}
```

### spec.files[]

Type: `object`. Required: **no**.

GeneratedFile is agent-native configuration rendered and written before launch.
Content must not contain secret material; reference Che-mounted Secret environment variables or files instead.

Constraints and schema annotations:

```json
{
  "required": [
    "content",
    "name",
    "path"
  ]
}
```

### spec.files[].content

Type: `string`. Required: **yes**.

Content is rendered with the selected Engine.

### spec.files[].engine

Type: `string`. Required: **no**.

Engine selects Placeholder (one-pass $(...) substitution, as in argv) or GoTemplate (Go
text/template over task, parameter, file and MCP data, for iteration such as MCP server lists).

Constraints and schema annotations:

```json
{
  "default": "Placeholder",
  "enum": [
    "Placeholder",
    "GoTemplate"
  ]
}
```

### spec.files[].location

Type: `string`. Required: **no**.

Location selects the persistent base directory: Task (task-scoped state under the workspace home) or Home.

Constraints and schema annotations:

```json
{
  "default": "Task",
  "enum": [
    "Task",
    "Home"
  ]
}
```

### spec.files[].mode

Type: `string`. Required: **no**.

Mode is the octal file permission.

Constraints and schema annotations:

```json
{
  "default": "0600",
  "pattern": "^0[0-7]{3}$"
}
```

### spec.files[].name

Type: `string`. Required: **yes**.

Name identifies the file in $(files.NAME), which expands to its absolute path.

Constraints and schema annotations:

```json
{
  "maxLength": 63,
  "pattern": "^[a-zA-Z][a-zA-Z0-9_-]*$"
}
```

### spec.files[].path

Type: `string`. Required: **yes**.

Path is relative to Location and supports $(...) substitutions; it cannot escape Location.

Constraints and schema annotations:

```json
{
  "maxLength": 1024,
  "minLength": 1
}
```

### spec.mcpServers

Type: `array`. Required: **no**.

MCPServers are exposed in declaration order to GoTemplate generated files as .MCPServers.

Constraints and schema annotations:

```json
{
  "x-kubernetes-list-type": "set"
}
```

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

Constraints and schema annotations:

```json
{
  "required": [
    "providerID",
    "tag"
  ]
}
```

### spec.tools[].providerID

Type: `string`. Required: **yes**.

No description supplied by the release schema.

Constraints and schema annotations:

```json
{
  "minLength": 1
}
```

### spec.tools[].tag

Type: `string`. Required: **yes**.

No description supplied by the release schema.

Constraints and schema annotations:

```json
{
  "minLength": 1
}
```

