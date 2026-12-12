---
title: "AutocodeMCPServer"
description: "Generated AutocodeMCPServer API contract for v1.11"
---

# AutocodeMCPServer

> Generated. Do not edit by hand.

Product release: `v1.11.0`; commit: `ab222644ea4f6f92e0294423cd51036deac3cb02`.

Kubernetes API: `autocode.k8s-autocode.dev/v1alpha1`. Scope: **Namespaced**. Served: **true**. Storage version: **true**.

This reference describes the structural CRD contract. CEL rules are reproduced verbatim; offline JSON Schema checks do not execute CEL, admission defaulting, update immutability, cross-resource policy, or reconciliation. Validate those against a matching Kubernetes installation.

Non-Autocode YAML documents are explicitly classified with reasons in `scripts/reference/non-autocode.json`. External prerequisite documents are not claimed to pass Autocode schema validation.

## YAML examples

- [mcpserver.yaml](/examples/v1.11/mcpserver.yaml)

## Fields

Required means required by the immediate parent when that parent is present. Defaults are server-side schema defaults, not client-side substitutions. Missing descriptions are explicitly identified rather than inferred.

### Resource

Type: `object`. Required: **yes**.

AutocodeMCPServer declares one reusable MCP server for Environments.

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

AutocodeMCPServerSpec is an agent-neutral MCP server definition rendered by Runtime templates.

Constraints and schema annotations:

```json
{
  "required": [
    "transport"
  ],
  "x-kubernetes-validations": [
    {
      "message": "Stdio servers need command (no url/headers); HTTP servers need url (no command/args/env)",
      "rule": "self.transport == 'Stdio' ? (has(self.command) && !has(self.url) && !has(self.headers)) : (has(self.url) && !has(self.command) && !has(self.args) && !has(self.env))"
    }
  ]
}
```

### spec.args

Type: `array`. Required: **no**.

No description supplied by the release schema.

### spec.args[]

Type: `string`. Required: **no**.

No description supplied by the release schema.

### spec.command

Type: `string`. Required: **no**.

No description supplied by the release schema.

### spec.env

Type: `array`. Required: **no**.

No description supplied by the release schema.

Constraints and schema annotations:

```json
{
  "x-kubernetes-list-map-keys": [
    "name"
  ],
  "x-kubernetes-list-type": "map"
}
```

### spec.env[]

Type: `object`. Required: **no**.

MCPValue is a header or environment entry with a literal or Secret-backed value.

Constraints and schema annotations:

```json
{
  "required": [
    "name"
  ],
  "x-kubernetes-validations": [
    {
      "message": "value and valueFrom are mutually exclusive",
      "rule": "!(has(self.value) && has(self.valueFrom))"
    }
  ]
}
```

### spec.env[].name

Type: `string`. Required: **yes**.

No description supplied by the release schema.

Constraints and schema annotations:

```json
{
  "minLength": 1
}
```

### spec.env[].value

Type: `string`. Required: **no**.

No description supplied by the release schema.

### spec.env[].valueFrom

Type: `object`. Required: **no**.

MCPValueSource resolves a value at materialization time.

Constraints and schema annotations:

```json
{
  "required": [
    "secretKeyRef"
  ]
}
```

### spec.env[].valueFrom.secretKeyRef

Type: `object`. Required: **yes**.

SecretKeySelector selects one key of a same-namespace Secret labeled for materialization.

Constraints and schema annotations:

```json
{
  "required": [
    "key",
    "name"
  ]
}
```

### spec.env[].valueFrom.secretKeyRef.key

Type: `string`. Required: **yes**.

No description supplied by the release schema.

Constraints and schema annotations:

```json
{
  "minLength": 1
}
```

### spec.env[].valueFrom.secretKeyRef.name

Type: `string`. Required: **yes**.

No description supplied by the release schema.

Constraints and schema annotations:

```json
{
  "minLength": 1
}
```

### spec.headers

Type: `array`. Required: **no**.

No description supplied by the release schema.

Constraints and schema annotations:

```json
{
  "x-kubernetes-list-map-keys": [
    "name"
  ],
  "x-kubernetes-list-type": "map"
}
```

### spec.headers[]

Type: `object`. Required: **no**.

MCPValue is a header or environment entry with a literal or Secret-backed value.

Constraints and schema annotations:

```json
{
  "required": [
    "name"
  ],
  "x-kubernetes-validations": [
    {
      "message": "value and valueFrom are mutually exclusive",
      "rule": "!(has(self.value) && has(self.valueFrom))"
    }
  ]
}
```

### spec.headers[].name

Type: `string`. Required: **yes**.

No description supplied by the release schema.

Constraints and schema annotations:

```json
{
  "minLength": 1
}
```

### spec.headers[].value

Type: `string`. Required: **no**.

No description supplied by the release schema.

### spec.headers[].valueFrom

Type: `object`. Required: **no**.

MCPValueSource resolves a value at materialization time.

Constraints and schema annotations:

```json
{
  "required": [
    "secretKeyRef"
  ]
}
```

### spec.headers[].valueFrom.secretKeyRef

Type: `object`. Required: **yes**.

SecretKeySelector selects one key of a same-namespace Secret labeled for materialization.

Constraints and schema annotations:

```json
{
  "required": [
    "key",
    "name"
  ]
}
```

### spec.headers[].valueFrom.secretKeyRef.key

Type: `string`. Required: **yes**.

No description supplied by the release schema.

Constraints and schema annotations:

```json
{
  "minLength": 1
}
```

### spec.headers[].valueFrom.secretKeyRef.name

Type: `string`. Required: **yes**.

No description supplied by the release schema.

Constraints and schema annotations:

```json
{
  "minLength": 1
}
```

### spec.transport

Type: `string`. Required: **yes**.

No description supplied by the release schema.

Constraints and schema annotations:

```json
{
  "enum": [
    "StreamableHTTP",
    "SSE",
    "Stdio"
  ]
}
```

### spec.url

Type: `string`. Required: **no**.

No description supplied by the release schema.

