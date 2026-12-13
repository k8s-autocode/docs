---
title: "AutocodeAgent"
description: "AutocodeAgent binds one Runtime to reusable execution defaults."
---

# AutocodeAgent

## YAML examples

[Download readme-agent.yaml](/examples/v1.12/readme-agent.yaml) · [Jump to fields](#fields)

See [which resources to create together](/v1.12/guides/examples/) before applying this manifest.

```yaml
apiVersion: autocode.k8s-autocode.dev/v1alpha1
kind: AutocodeAgent
metadata:
  name: readme-check
spec:
  runtimeRef: readme-check
```

Other examples:

- [agent.yaml](/examples/v1.12/agent.yaml)
- [codex-agent.yaml](/examples/v1.12/codex-agent.yaml)
- [omp-agent.yaml](/examples/v1.12/omp-agent.yaml)

## API contract

Kubernetes API: `autocode.k8s-autocode.dev/v1alpha1`. Scope: **Namespaced**. Served: **true**. Storage version: **true**.

This reference describes the structural CRD contract. CEL rules are reproduced verbatim; offline JSON Schema checks do not execute CEL, admission defaulting, update immutability, cross-resource policy, or reconciliation. Validate those against a matching Kubernetes installation.

Non-Autocode YAML documents are explicitly classified with reasons in `scripts/reference/non-autocode.json`. External prerequisite documents are not claimed to pass Autocode schema validation.


## Fields

Required means required by the parent schema when that parent is present. Always include `apiVersion`, `kind` and `metadata` in your manifest. Defaults are applied by the server.

**spec**: [`defaultTimeout`](#specdefaulttimeout), [`environmentRef`](#specenvironmentref), [`instructionsPrefix`](#specinstructionsprefix), [`parameters`](#specparameters), [`runtimeRef`](#specruntimeref)

### Resource

Type: `object`. Required: **yes**.

AutocodeAgent binds one Runtime to reusable execution defaults.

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

AutocodeAgentSpec supplies reusable execution defaults independent of namespace users.

- **Required child fields**: `runtimeRef`

### spec.defaultTimeout

Type: `string`. Required: **no**.

No description supplied by the release schema.

- **Pattern** (`pattern`): `^([0-9]+(h|m|s))+$`

### spec.environmentRef

Type: `string`. Required: **no**.

EnvironmentRef optionally references an Environment in the same namespace.

### spec.instructionsPrefix

Type: `string`. Required: **no**.

No description supplied by the release schema.

### spec.parameters

Type: `object`. Required: **no**.

Parameters override Runtime parameter defaults. Values are non-secret and recorded in Task status.

**CEL validation rules** (`x-kubernetes-validations`):

```yaml
x-kubernetes-validations:
- message: parameter names must match the Runtime parameter name pattern
  rule: self.all(k, k.matches('^[a-zA-Z][a-zA-Z0-9_]*$'))
```

### spec.parameters{}

Type: `string`. Required: **no**.

No description supplied by the release schema.

### spec.runtimeRef

Type: `string`. Required: **yes**.

RuntimeRef references a Runtime in the same namespace.

- **Minimum length** (`minLength`): `1`

## Provenance

> Generated. Do not edit by hand.

Product release: `v1.12.0`; commit: `348c649851c2daddeed1f0b3484e7d493c072152`.

