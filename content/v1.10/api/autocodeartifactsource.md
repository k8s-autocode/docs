---
title: "AutocodeArtifactSource"
description: "Generated AutocodeArtifactSource API contract for v1.10"
---

# AutocodeArtifactSource

> Generated. Do not edit by hand.

Product release: `v1.10.0`; commit: `f62cf1c47dd354464af2e71d715e97d068bab3fb`.

Kubernetes API: `autocode.k8s-autocode.dev/v1alpha1`. Scope: **Namespaced**. Served: **true**. Storage version: **true**.

This reference describes the structural CRD contract. CEL rules are reproduced verbatim; offline JSON Schema checks do not execute CEL, admission defaulting, update immutability, cross-resource policy, or reconciliation. Validate those against a matching Kubernetes installation.

Non-Autocode YAML documents are explicitly classified with reasons in `scripts/reference/non-autocode.json`. External prerequisite documents are not claimed to pass Autocode schema validation.

## YAML examples

- [artifactsource.yaml](/examples/v1.10/artifactsource.yaml)

## Fields

Required means required by the immediate parent when that parent is present. Defaults are server-side schema defaults, not client-side substitutions. Missing descriptions are explicitly identified rather than inferred.

### Resource

Type: `object`. Required: **yes**.

AutocodeArtifactSource delivers skills, rules, extensions and other files into workspaces.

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

AutocodeArtifactSourceSpec lists artifacts materialized in declaration order.

Constraints and schema annotations:

```json
{
  "required": [
    "artifacts"
  ]
}
```

### spec.artifacts

Type: `array`. Required: **yes**.

No description supplied by the release schema.

Constraints and schema annotations:

```json
{
  "maxItems": 64,
  "minItems": 1,
  "x-kubernetes-list-map-keys": [
    "name"
  ],
  "x-kubernetes-list-type": "map"
}
```

### spec.artifacts[]

Type: `object`. Required: **no**.

ArtifactEntry materializes one source at an absolute target below /home/user or /projects.

Constraints and schema annotations:

```json
{
  "required": [
    "name",
    "target"
  ],
  "x-kubernetes-validations": [
    {
      "message": "exactly one of git, configMap, secret, inline or oci is required",
      "rule": "(has(self.git) ? 1 : 0) + (has(self.configMap) ? 1 : 0) + (has(self.secret) ? 1 : 0) + (has(self.inline) ? 1 : 0) + (has(self.oci) ? 1 : 0) == 1"
    }
  ]
}
```

### spec.artifacts[].configMap

Type: `object`. Required: **no**.

ObjectArtifact selects a same-namespace ConfigMap or Secret. With Key, the target is one file;
without Key, the target is a directory containing one file per key.

Constraints and schema annotations:

```json
{
  "required": [
    "name"
  ]
}
```

### spec.artifacts[].configMap.key

Type: `string`. Required: **no**.

No description supplied by the release schema.

### spec.artifacts[].configMap.name

Type: `string`. Required: **yes**.

No description supplied by the release schema.

Constraints and schema annotations:

```json
{
  "minLength": 1
}
```

### spec.artifacts[].git

Type: `object`. Required: **no**.

GitArtifact copies a repository tree, a subdirectory or one file. Prefer an immutable commit SHA.

Constraints and schema annotations:

```json
{
  "required": [
    "repository",
    "revision"
  ]
}
```

### spec.artifacts[].git.path

Type: `string`. Required: **no**.

Path selects a file or directory inside the repository; empty means the whole tree without .git.

### spec.artifacts[].git.repository

Type: `string`. Required: **yes**.

No description supplied by the release schema.

Constraints and schema annotations:

```json
{
  "minLength": 1
}
```

### spec.artifacts[].git.revision

Type: `string`. Required: **yes**.

No description supplied by the release schema.

Constraints and schema annotations:

```json
{
  "minLength": 1
}
```

### spec.artifacts[].inline

Type: `object`. Required: **no**.

InlineArtifact is literal non-secret file content.

Constraints and schema annotations:

```json
{
  "required": [
    "content"
  ]
}
```

### spec.artifacts[].inline.content

Type: `string`. Required: **yes**.

No description supplied by the release schema.

### spec.artifacts[].mode

Type: `string`. Required: **no**.

Mode, when set, applies to every materialized regular file. Otherwise Git and OCI modes are
preserved, ConfigMap and inline files are 0644 and Secret files are 0600.

Constraints and schema annotations:

```json
{
  "pattern": "^0[0-7]{3}$"
}
```

### spec.artifacts[].name

Type: `string`. Required: **yes**.

No description supplied by the release schema.

Constraints and schema annotations:

```json
{
  "pattern": "^[a-z0-9]([-a-z0-9]{0,61}[a-z0-9])?$"
}
```

### spec.artifacts[].oci

Type: `object`. Required: **no**.

OCIArtifact selects a registry download or a kubelet-mounted payload.

Constraints and schema annotations:

```json
{
  "required": [
    "reference"
  ],
  "x-kubernetes-validations": [
    {
      "message": "ImageVolume requires payloadDigest instead of pullSecret; payloadDigest is only valid for ImageVolume",
      "rule": "has(self.delivery) && self.delivery == 'ImageVolume' ? has(self.payloadDigest) && !has(self.pullSecret) : !has(self.payloadDigest)"
    }
  ]
}
```

### spec.artifacts[].oci.delivery

Type: `string`. Required: **no**.

Delivery defaults to Controller. ImageVolume uses the node's image pull
credentials and reads /payload.tar from a read-only Kubernetes image volume.

Constraints and schema annotations:

```json
{
  "enum": [
    "Controller",
    "ImageVolume"
  ]
}
```

### spec.artifacts[].oci.payloadDigest

Type: `string`. Required: **no**.

PayloadDigest authenticates the exact /payload.tar bytes before extraction.
The archive contains either a single file named payload or a payload/ tree.

Constraints and schema annotations:

```json
{
  "pattern": "^sha256:[0-9a-f]{64}$"
}
```

### spec.artifacts[].oci.pullSecret

Type: `string`. Required: **no**.

PullSecret optionally names a kubernetes.io/dockerconfigjson Secret labeled for materialization.

### spec.artifacts[].oci.reference

Type: `string`. Required: **yes**.

Reference is REGISTRY/REPOSITORY@sha256:DIGEST or a tag, which is resolved and recorded.

Constraints and schema annotations:

```json
{
  "minLength": 1
}
```

### spec.artifacts[].policy

Type: `string`. Required: **no**.

Replace swaps the whole target atomically; CopyIfAbsent leaves an existing target untouched.

Constraints and schema annotations:

```json
{
  "default": "Replace",
  "enum": [
    "Replace",
    "CopyIfAbsent"
  ]
}
```

### spec.artifacts[].secret

Type: `object`. Required: **no**.

ObjectArtifact selects a same-namespace ConfigMap or Secret. With Key, the target is one file;
without Key, the target is a directory containing one file per key.

Constraints and schema annotations:

```json
{
  "required": [
    "name"
  ]
}
```

### spec.artifacts[].secret.key

Type: `string`. Required: **no**.

No description supplied by the release schema.

### spec.artifacts[].secret.name

Type: `string`. Required: **yes**.

No description supplied by the release schema.

Constraints and schema annotations:

```json
{
  "minLength": 1
}
```

### spec.artifacts[].target

Type: `string`. Required: **yes**.

No description supplied by the release schema.

Constraints and schema annotations:

```json
{
  "maxLength": 1024,
  "pattern": "^/"
}
```

