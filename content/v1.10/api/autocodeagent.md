---
title: "AutocodeAgent"
description: "Generated AutocodeAgent API contract for v1.10"
---

# AutocodeAgent

> Generated. Do not edit by hand.

Product release: `v1.10.0`; commit: `f62cf1c47dd354464af2e71d715e97d068bab3fb`.

Kubernetes API: `autocode.k8s-autocode.dev/v1alpha1`. Scope: **Namespaced**. Served: **true**. Storage version: **true**.

This reference describes the structural CRD contract. CEL rules are reproduced verbatim; offline JSON Schema checks do not execute CEL, admission defaulting, update immutability, cross-resource policy, or reconciliation. Validate those against a matching Kubernetes installation.

Non-Autocode YAML documents are explicitly classified with reasons in `scripts/reference/non-autocode.json`. External prerequisite documents are not claimed to pass Autocode schema validation.

## YAML examples

- [agent.yaml](/examples/v1.10/agent.yaml)
- [codex-agent.yaml](/examples/v1.10/codex-agent.yaml)
- [omp-agent.yaml](/examples/v1.10/omp-agent.yaml)

## Fields

Required means required by the immediate parent when that parent is present. Defaults are server-side schema defaults, not client-side substitutions. Missing descriptions are explicitly identified rather than inferred.

### Resource

Type: `object`. Required: **yes**.

AutocodeAgent binds one Runtime to reusable execution defaults.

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

AutocodeAgentSpec supplies reusable execution defaults independent of namespace users.

Constraints and schema annotations:

```json
{
  "required": [
    "runtimeRef"
  ]
}
```

### spec.defaultTimeout

Type: `string`. Required: **no**.

No description supplied by the release schema.

Constraints and schema annotations:

```json
{
  "pattern": "^([0-9]+(h|m|s))+$"
}
```

### spec.environmentRef

Type: `string`. Required: **no**.

EnvironmentRef optionally references an Environment in the same namespace.

### spec.instructionsPrefix

Type: `string`. Required: **no**.

No description supplied by the release schema.

### spec.parameters

Type: `object`. Required: **no**.

Parameters override Runtime parameter defaults. Values are non-secret and recorded in Task status.

Constraints and schema annotations:

```json
{
  "x-kubernetes-validations": [
    {
      "message": "parameter names must match the Runtime parameter name pattern",
      "rule": "self.all(k, k.matches('^[a-zA-Z][a-zA-Z0-9_]*$'))"
    }
  ]
}
```

### spec.parameters{}

Type: `string`. Required: **no**.

No description supplied by the release schema.

### spec.runtimeRef

Type: `string`. Required: **yes**.

RuntimeRef references a Runtime in the same namespace.

Constraints and schema annotations:

```json
{
  "minLength": 1
}
```

