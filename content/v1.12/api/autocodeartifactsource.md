---
title: "AutocodeArtifactSource"
description: "AutocodeArtifactSource delivers skills, rules, extensions and other files into workspaces."
---

# AutocodeArtifactSource

## YAML examples

[Download artifactsource.yaml](/examples/v1.12/artifactsource.yaml) · [Jump to fields](#fields)

See [which resources to create together](/v1.12/guides/examples/) before applying this manifest.

```yaml
apiVersion: autocode.k8s-autocode.dev/v1alpha1
kind: AutocodeArtifactSource
metadata:
  name: agent-assets
spec:
  artifacts:
    - name: repository-rules
      target: /projects/source/AUTOCODE-RULES.md
      inline:
        content: |
          Inspect existing documentation. Do not push or open pull requests.
```


## API contract

Kubernetes API: `autocode.k8s-autocode.dev/v1alpha1`. Scope: **Namespaced**. Served: **true**. Storage version: **true**.

This reference describes the structural CRD contract. CEL rules are reproduced verbatim; offline JSON Schema checks do not execute CEL, admission defaulting, update immutability, cross-resource policy, or reconciliation. Validate those against a matching Kubernetes installation.

Non-Autocode YAML documents are explicitly classified with reasons in `scripts/reference/non-autocode.json`. External prerequisite documents are not claimed to pass Autocode schema validation.


## Fields

Required means required by the parent schema when that parent is present. Always include `apiVersion`, `kind` and `metadata` in your manifest. Defaults are applied by the server.

**spec**: [`artifacts`](#specartifacts)

### Resource

Type: `object`. Required: **yes**.

AutocodeArtifactSource delivers skills, rules, extensions and other files into workspaces.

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

AutocodeArtifactSourceSpec lists artifacts materialized in declaration order.

- **Required child fields**: `artifacts`

### spec.artifacts

Type: `array`. Required: **yes**.

No description supplied by the release schema.

- **Maximum items** (`maxItems`): `64`

- **Minimum items** (`minItems`): `1`

- **List map keys**: `name`

- **List behavior** (`x-kubernetes-list-type`): `map`

### spec.artifacts[]

Type: `object`. Required: **no**.

ArtifactEntry materializes one source at an absolute target below /home/user or /projects.

- **Required child fields**: `name`, `target`

**CEL validation rules** (`x-kubernetes-validations`):

```yaml
x-kubernetes-validations:
- message: exactly one of git, configMap, secret, inline or oci is required
  rule: '(has(self.git) ? 1 : 0) + (has(self.configMap) ? 1 : 0) + (has(self.secret)
    ? 1 : 0) + (has(self.inline) ? 1 : 0) + (has(self.oci) ? 1 : 0) == 1'
```

### spec.artifacts[].configMap

Type: `object`. Required: **no**.

ObjectArtifact selects a same-namespace ConfigMap or Secret. With Key, the target is one file;
without Key, the target is a directory containing one file per key.

- **Required child fields**: `name`

### spec.artifacts[].configMap.key

Type: `string`. Required: **no**.

No description supplied by the release schema.

### spec.artifacts[].configMap.name

Type: `string`. Required: **yes**.

No description supplied by the release schema.

- **Minimum length** (`minLength`): `1`

### spec.artifacts[].git

Type: `object`. Required: **no**.

GitArtifact copies a repository tree, a subdirectory or one file. Prefer an immutable commit SHA.

- **Required child fields**: `repository`, `revision`

### spec.artifacts[].git.path

Type: `string`. Required: **no**.

Path selects a file or directory inside the repository; empty means the whole tree without .git.

### spec.artifacts[].git.repository

Type: `string`. Required: **yes**.

No description supplied by the release schema.

- **Minimum length** (`minLength`): `1`

### spec.artifacts[].git.revision

Type: `string`. Required: **yes**.

No description supplied by the release schema.

- **Minimum length** (`minLength`): `1`

### spec.artifacts[].inline

Type: `object`. Required: **no**.

InlineArtifact is literal non-secret file content.

- **Required child fields**: `content`

### spec.artifacts[].inline.content

Type: `string`. Required: **yes**.

No description supplied by the release schema.

### spec.artifacts[].mode

Type: `string`. Required: **no**.

Mode, when set, applies to every materialized regular file. Otherwise Git and OCI modes are
preserved, ConfigMap and inline files are 0644 and Secret files are 0600.

- **Pattern** (`pattern`): `^0[0-7]{3}$`

### spec.artifacts[].name

Type: `string`. Required: **yes**.

No description supplied by the release schema.

- **Pattern** (`pattern`): `^[a-z0-9]([-a-z0-9]{0,61}[a-z0-9])?$`

### spec.artifacts[].oci

Type: `object`. Required: **no**.

OCIArtifact selects a registry download or a kubelet-mounted payload.

- **Required child fields**: `reference`

**CEL validation rules** (`x-kubernetes-validations`):

```yaml
x-kubernetes-validations:
- message: ImageVolume requires payloadDigest instead of pullSecret; payloadDigest
    is only valid for ImageVolume
  rule: 'has(self.delivery) && self.delivery == ''ImageVolume'' ? has(self.payloadDigest)
    && !has(self.pullSecret) : !has(self.payloadDigest)'
```

### spec.artifacts[].oci.delivery

Type: `string`. Required: **no**.

Delivery defaults to Controller. ImageVolume uses the node's image pull
credentials and reads /payload.tar from a read-only Kubernetes image volume.

- **Allowed values**: `Controller`, `ImageVolume`

### spec.artifacts[].oci.payloadDigest

Type: `string`. Required: **no**.

PayloadDigest authenticates the exact /payload.tar bytes before extraction.
The archive contains either a single file named payload or a payload/ tree.

- **Pattern** (`pattern`): `^sha256:[0-9a-f]{64}$`

### spec.artifacts[].oci.pullSecret

Type: `string`. Required: **no**.

PullSecret optionally names a kubernetes.io/dockerconfigjson Secret labeled for materialization.

### spec.artifacts[].oci.reference

Type: `string`. Required: **yes**.

Reference is REGISTRY/REPOSITORY@sha256:DIGEST or a tag, which is resolved and recorded.

- **Minimum length** (`minLength`): `1`

### spec.artifacts[].policy

Type: `string`. Required: **no**.

Replace swaps the whole target atomically; CopyIfAbsent leaves an existing target untouched.

- **Default** (`default`): `Replace`

- **Allowed values**: `Replace`, `CopyIfAbsent`

### spec.artifacts[].secret

Type: `object`. Required: **no**.

ObjectArtifact selects a same-namespace ConfigMap or Secret. With Key, the target is one file;
without Key, the target is a directory containing one file per key.

- **Required child fields**: `name`

### spec.artifacts[].secret.key

Type: `string`. Required: **no**.

No description supplied by the release schema.

### spec.artifacts[].secret.name

Type: `string`. Required: **yes**.

No description supplied by the release schema.

- **Minimum length** (`minLength`): `1`

### spec.artifacts[].target

Type: `string`. Required: **yes**.

No description supplied by the release schema.

- **Maximum length** (`maxLength`): `1024`

- **Pattern** (`pattern`): `^/`

## Provenance

> Generated. Do not edit by hand.

Product release: `v1.12.0`; commit: `348c649851c2daddeed1f0b3484e7d493c072152`.

