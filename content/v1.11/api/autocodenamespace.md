---
title: "AutocodeNamespace"
description: "Generated AutocodeNamespace API contract for v1.11"
---

# AutocodeNamespace

> Generated. Do not edit by hand.

Product release: `v1.11.0`; commit: `ab222644ea4f6f92e0294423cd51036deac3cb02`.

Kubernetes API: `autocode.k8s-autocode.dev/v1alpha1`. Scope: **Cluster**. Served: **true**. Storage version: **true**.

This reference describes the structural CRD contract. CEL rules are reproduced verbatim; offline JSON Schema checks do not execute CEL, admission defaulting, update immutability, cross-resource policy, or reconciliation. Validate those against a matching Kubernetes installation.

Non-Autocode YAML documents are explicitly classified with reasons in `scripts/reference/non-autocode.json`. External prerequisite documents are not claimed to pass Autocode schema validation.

## YAML examples

- [namespace.yaml](/examples/v1.11/namespace.yaml)

## Fields

Required means required by the immediate parent when that parent is present. Defaults are server-side schema defaults, not client-side substitutions. Missing descriptions are explicitly identified rather than inferred.

### Resource

Type: `object`. Required: **yes**.

AutocodeNamespace enrolls a namespace; deletion always retains its contents.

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

Type: `object`. Required: **no**.

No description supplied by the release schema.

### spec.access

Type: `object`. Required: **no**.

NamespaceAccess declares explicit Kubernetes human subjects, not execution identities.

### spec.access.groups

Type: `array`. Required: **no**.

No description supplied by the release schema.

Constraints and schema annotations:

```json
{
  "x-kubernetes-list-type": "set"
}
```

### spec.access.groups[]

Type: `string`. Required: **no**.

No description supplied by the release schema.

Constraints and schema annotations:

```json
{
  "minLength": 1,
  "pattern": "^[^\\x00-\\x20\\x7f]+$"
}
```

### spec.access.users

Type: `array`. Required: **no**.

No description supplied by the release schema.

Constraints and schema annotations:

```json
{
  "x-kubernetes-list-type": "set"
}
```

### spec.access.users[]

Type: `string`. Required: **no**.

No description supplied by the release schema.

Constraints and schema annotations:

```json
{
  "minLength": 1,
  "pattern": "^[^\\x00-\\x20\\x7f]+$"
}
```

### status

Type: `object`. Required: **no**.

No description supplied by the release schema.

### status.conditions

Type: `array`. Required: **no**.

No description supplied by the release schema.

Constraints and schema annotations:

```json
{
  "x-kubernetes-list-map-keys": [
    "type"
  ],
  "x-kubernetes-list-type": "map"
}
```

### status.conditions[]

Type: `object`. Required: **no**.

Condition contains details for one aspect of the current state of this API Resource.

Constraints and schema annotations:

```json
{
  "required": [
    "lastTransitionTime",
    "message",
    "reason",
    "status",
    "type"
  ]
}
```

### status.conditions[].lastTransitionTime

Type: `string`. Required: **yes**.

lastTransitionTime is the last time the condition transitioned from one status to another.
This should be when the underlying condition changed.  If that is not known, then using the time when the API field changed is acceptable.

Constraints and schema annotations:

```json
{
  "format": "date-time"
}
```

### status.conditions[].message

Type: `string`. Required: **yes**.

message is a human readable message indicating details about the transition.
This may be an empty string.

Constraints and schema annotations:

```json
{
  "maxLength": 32768
}
```

### status.conditions[].observedGeneration

Type: `integer`. Required: **no**.

observedGeneration represents the .metadata.generation that the condition was set based upon.
For instance, if .metadata.generation is currently 12, but the .status.conditions[x].observedGeneration is 9, the condition is out of date
with respect to the current state of the instance.

Constraints and schema annotations:

```json
{
  "format": "int64",
  "minimum": 0
}
```

### status.conditions[].reason

Type: `string`. Required: **yes**.

reason contains a programmatic identifier indicating the reason for the condition's last transition.
Producers of specific condition types may define expected values and meanings for this field,
and whether the values are considered a guaranteed API.
The value should be a CamelCase string.
This field may not be empty.

Constraints and schema annotations:

```json
{
  "maxLength": 1024,
  "minLength": 1,
  "pattern": "^[A-Za-z]([A-Za-z0-9_,:]*[A-Za-z0-9_])?$"
}
```

### status.conditions[].status

Type: `string`. Required: **yes**.

status of the condition, one of True, False, Unknown.

Constraints and schema annotations:

```json
{
  "enum": [
    "True",
    "False",
    "Unknown"
  ]
}
```

### status.conditions[].type

Type: `string`. Required: **yes**.

type of condition in CamelCase or in foo.example.com/CamelCase.

Constraints and schema annotations:

```json
{
  "maxLength": 316,
  "pattern": "^([a-z0-9]([-a-z0-9]*[a-z0-9])?(\\.[a-z0-9]([-a-z0-9]*[a-z0-9])?)*/)?(([A-Za-z0-9][-A-Za-z0-9_.]*)?[A-Za-z0-9])$"
}
```

### status.namespaceUID

Type: `string`. Required: **no**.

No description supplied by the release schema.

### status.origin

Type: `string`. Required: **no**.

No description supplied by the release schema.

Constraints and schema annotations:

```json
{
  "enum": [
    "Created",
    "Adopted"
  ]
}
```

### status.phase

Type: `string`. Required: **no**.

No description supplied by the release schema.

