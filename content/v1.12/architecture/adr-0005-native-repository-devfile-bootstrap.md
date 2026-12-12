---
title: "ADR 0005: Native repository devfile bootstrap"
description: "Understand the historical decision, consequences and its current release qualifications."
---

> Historical decision with current qualifications: This decision records its original implementation era. Current behavior is defined by this release snapshot and the linked operational guides, not by an old proof-of-concept. The optional-devfile policy amendment is already present in both v1.6.2 and v1.7.0. Installed-platform DWO behavior must be validated independently of synthetic fixtures.


Status: Accepted; default-selection policy amended for v1.6.1 / historical design record.

## Context

The accepted design requires the
repository devfile to define the development environment for both execution owner
kinds. DWO already clones native projects and bootstraps from recognized root
files. The previous editor-first assembly and independent initial Git clone
bypassed that behavior. A second devfile parser or dashboard dependency would
create competing precedence and lifecycle rules.

The accepted design restores optional
devfiles. The accepted policy follows native Dev Spaces behavior: a no-usable-file
decision can include empty or unreadable files, rather than claiming strict proof
that both recognized files are absent. No request-mode switch is introduced.

## Decision

Use DWO-native `spec.template.projects` and
`controller.devfile.io/bootstrap-devworkspace: true`. DWO alone performs initial
clone, file discovery and parsing. It replaces the template for usable devfiles;
Autocode selects installed platform defaults for its specific native
no-usable-devfile outcome. Store editor/tool additions in a durable, UID-owned
DevWorkspaceTemplate contribution.

The contribution carries `autocode.k8s-autocode.dev/contribution-protection` until
the DevWorkspace no longer exists. DWO's admission webhook still resolves it
during native and foreground-GC finalizer updates, so merely waiting for native
storage/RBAC finalizers to clear is insufficient. Retained Task contributions
transfer to a non-blocking DevWorkspace owner reference; namespace-local
maintenance releases protection after that DevWorkspace disappears. Namespace
draining preserves the maintenance grant until protected contributions are gone.

Treat bootstrap-attribute removal and final ready-Pod discovery as separate
required gates. Mark initial Pods non-executable with a reserved environment
variable, including at the executor's pre-exec boundary. Resolve the final
container from DWO's mounted effective flattened workspace metadata, not from the
unresolved root component list or the original editor container name.

Enforce native DWO override restrictions before creating bootstrap workloads;
after-the-fact rejection cannot prevent a repository override from running under
a different ServiceAccount. Owned namespace configuration scaffolds those
restrictions and derived identity configuration inherits them. Preserve existing
container-security, storage, enrollment, ownership and access checks.
Require companion Deployment/Pod admission policies to reject raw security-context
and ServiceAccount deletion before execution. DWO's typed override checks alone
accept nil pointers later applied as destructive raw patches. Deployment admission
preserves DWO's workspace-name label for reserved `ac-<UUID>` / `acw-<UUID>` names;
Pod admission enforces the final container controls. Other DWO names are outside
this policy scope. Both controllers require the complete administrator policy set.

Do not infer fallback from zero exit, elapsed time or generic failure. Stock DWO
v1.0.0's completed project-clone and exact no-usable-devfile diagnostic authorize
the default-selection transition. That version-specific signal conflates absent,
empty and unreadable files; this limitation is accepted, not described as an
absence-only guarantee. Clone, decode and API read/update errors retain distinct
failure handling. Persist the original native diagnostic as an observable warning.

Read configured default components/editor from CheCluster, or resolved defaults
from the uniquely identified dashboard Deployment when fields are omitted.
Require a compatible installed editor definition and unique development target;
never substitute an arbitrary image. Preserve the observed resource version,
owner, attributes, source project/path/remotes, storage and contribution when
replacing components and removing the bootstrap attribute. A concurrent DWO update
requests reconciliation, not a new provisioning attempt or clone.

Adopt the native checkout read-only after validating the requested revision.
Native project-clone may fall back to its default branch for an unknown ref;
Autocode must not launch against that different input. Keep Task result-branch
creation separate. Persistent Workspace Git state remains user-owned after its
initial commit checkpoint.

## Consequences

- No custom devfile fields/parser, second initial clone, legacy assembly switch,
  migration of existing DevWorkspaces, or live reapplication of repository edits.
- AutocodeEnvironment remains additive on repository and platform-default paths.
- Editor resource overrides configure the durable editor contribution; native DWO
  adds its resource quantities to the selected repository container, rather than
  treating them as a final merged-container cap.
- Template replacement must preserve contributions across reconciliation,
  controller restart, retention and stop/start without re-enabling bootstrap.
- Effective metadata is a native DWO contract; unsupported/missing final targets
  fail explicitly rather than guessing a container.
- Real installed DWO coverage is required in addition to API fixtures, because the
  transformation and merge occur inside native project-clone/DWO.

See [repository devfiles](/v1.12/concepts/repository-devfiles/) for the operational
contract, restrictions, supported paths and diagnostics.

## Upstream evidence

- [Bootstrap and template replacement](https://github.com/devfile/devworkspace-operator/blob/main/project-clone/internal/bootstrap/bootstrap.go)
- [Recognized file discovery](https://github.com/devfile/devworkspace-operator/blob/main/project-clone/internal/bootstrap/util.go)
- [Native Git reference resolution](https://github.com/devfile/devworkspace-operator/blob/main/project-clone/internal/shell/execute.go)
- [Effective workspace metadata](https://github.com/devfile/devworkspace-operator/blob/main/pkg/provision/metadata/metadata.go)
- [Pod override restrictions](https://github.com/devfile/devworkspace-operator/blob/main/pkg/library/overrides/restrictions/pod_restrictions.go)
- [Native Che default selection and its empty/read-error policy](https://github.com/eclipse-che/che-server/blob/main/wsmaster/che-core-api-factory/src/main/java/org/eclipse/che/api/factory/server/urlfactory/URLFactoryBuilder.java)
- [DWO v1.0.0 no-usable-devfile discovery](https://github.com/devfile/devworkspace-operator/blob/v1.0.0/project-clone/internal/bootstrap/util.go)
- [DWO existing-checkout reuse](https://github.com/devfile/devworkspace-operator/blob/v1.0.0/project-clone/internal/git/setup.go)


Read [architecture](/v1.12/architecture/overview/), [security](/v1.12/operations/security/) and [provider guidance](/v1.12/guides/providers/) for current boundaries.

## Release scope

Product v1.12.0, commit `348c649851c2daddeed1f0b3484e7d493c072152`. Implementation and recorded validation are distinct; a procedure is not a claim that it was executed on every platform.
