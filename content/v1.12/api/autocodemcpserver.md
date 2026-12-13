---
title: "AutocodeMCPServer"
description: "AutocodeMCPServer declares one reusable MCP server for Environments."
---

# AutocodeMCPServer

## YAML examples

[Download mcpserver.yaml](/examples/v1.12/mcpserver.yaml) · [Jump to fields](#fields)

See [which resources to create together](/v1.12/guides/examples/) before applying this manifest.

```yaml
# Optional; requires node/npx, network approval and a reviewed package version.
# Runtime must render this server into its native configuration.
apiVersion: autocode.k8s-autocode.dev/v1alpha1
kind: AutocodeMCPServer
metadata:
  name: project-files
spec:
  transport: Stdio
  command: npx
  args: [-y, "@modelcontextprotocol/server-filesystem", /projects/source]
```


## API contract

Kubernetes API: `autocode.k8s-autocode.dev/v1alpha1`. Scope: **Namespaced**. Served: **true**. Storage version: **true**.

This reference describes the structural CRD contract. CEL rules are reproduced verbatim; offline JSON Schema checks do not execute CEL, admission defaulting, update immutability, cross-resource policy, or reconciliation. Validate those against a matching Kubernetes installation.

Non-Autocode YAML documents are explicitly classified with reasons in `scripts/reference/non-autocode.json`. External prerequisite documents are not claimed to pass Autocode schema validation.


## Fields

Required means required by the parent schema when that parent is present. Always include `apiVersion`, `kind` and `metadata` in your manifest. Defaults are applied by the server.

**spec**: [`args`](#specargs), [`command`](#speccommand), [`env`](#specenv), [`headers`](#specheaders), [`transport`](#spectransport), [`url`](#specurl)

### Resource

Type: `object`. Required: **yes**.

AutocodeMCPServer declares one reusable MCP server for Environments.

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

AutocodeMCPServerSpec is an agent-neutral MCP server definition rendered by Runtime templates.

- **Required child fields**: `transport`

**CEL validation rules** (`x-kubernetes-validations`):

```yaml
x-kubernetes-validations:
- message: Stdio servers need command (no url/headers); HTTP servers need url (no
    command/args/env)
  rule: 'self.transport == ''Stdio'' ? (has(self.command) && !has(self.url) && !has(self.headers))
    : (has(self.url) && !has(self.command) && !has(self.args) && !has(self.env))'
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

- **List map keys**: `name`

- **List behavior** (`x-kubernetes-list-type`): `map`

### spec.env[]

Type: `object`. Required: **no**.

MCPValue is a header or environment entry with a literal or Secret-backed value.

- **Required child fields**: `name`

**CEL validation rules** (`x-kubernetes-validations`):

```yaml
x-kubernetes-validations:
- message: value and valueFrom are mutually exclusive
  rule: '!(has(self.value) && has(self.valueFrom))'
```

### spec.env[].name

Type: `string`. Required: **yes**.

No description supplied by the release schema.

- **Minimum length** (`minLength`): `1`

### spec.env[].value

Type: `string`. Required: **no**.

No description supplied by the release schema.

### spec.env[].valueFrom

Type: `object`. Required: **no**.

MCPValueSource resolves a value at materialization time.

- **Required child fields**: `secretKeyRef`

### spec.env[].valueFrom.secretKeyRef

Type: `object`. Required: **yes**.

SecretKeySelector selects one key of a same-namespace Secret labeled for materialization.

- **Required child fields**: `key`, `name`

### spec.env[].valueFrom.secretKeyRef.key

Type: `string`. Required: **yes**.

No description supplied by the release schema.

- **Minimum length** (`minLength`): `1`

### spec.env[].valueFrom.secretKeyRef.name

Type: `string`. Required: **yes**.

No description supplied by the release schema.

- **Minimum length** (`minLength`): `1`

### spec.headers

Type: `array`. Required: **no**.

No description supplied by the release schema.

- **List map keys**: `name`

- **List behavior** (`x-kubernetes-list-type`): `map`

### spec.headers[]

Type: `object`. Required: **no**.

MCPValue is a header or environment entry with a literal or Secret-backed value.

- **Required child fields**: `name`

**CEL validation rules** (`x-kubernetes-validations`):

```yaml
x-kubernetes-validations:
- message: value and valueFrom are mutually exclusive
  rule: '!(has(self.value) && has(self.valueFrom))'
```

### spec.headers[].name

Type: `string`. Required: **yes**.

No description supplied by the release schema.

- **Minimum length** (`minLength`): `1`

### spec.headers[].value

Type: `string`. Required: **no**.

No description supplied by the release schema.

### spec.headers[].valueFrom

Type: `object`. Required: **no**.

MCPValueSource resolves a value at materialization time.

- **Required child fields**: `secretKeyRef`

### spec.headers[].valueFrom.secretKeyRef

Type: `object`. Required: **yes**.

SecretKeySelector selects one key of a same-namespace Secret labeled for materialization.

- **Required child fields**: `key`, `name`

### spec.headers[].valueFrom.secretKeyRef.key

Type: `string`. Required: **yes**.

No description supplied by the release schema.

- **Minimum length** (`minLength`): `1`

### spec.headers[].valueFrom.secretKeyRef.name

Type: `string`. Required: **yes**.

No description supplied by the release schema.

- **Minimum length** (`minLength`): `1`

### spec.transport

Type: `string`. Required: **yes**.

No description supplied by the release schema.

- **Allowed values**: `StreamableHTTP`, `SSE`, `Stdio`

### spec.url

Type: `string`. Required: **no**.

No description supplied by the release schema.

## Provenance

> Generated. Do not edit by hand.

Product release: `v1.12.0`; commit: `348c649851c2daddeed1f0b3484e7d493c072152`.

