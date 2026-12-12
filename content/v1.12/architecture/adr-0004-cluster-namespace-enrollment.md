---
title: "ADR 0004: Dynamic namespace enrollment and privilege-separated bootstrap"
description: "Understand the historical decision, consequences and its current release qualifications."
---

> Historical decision with current qualifications: This decision records its original implementation era. Current behavior is defined by this release snapshot and the linked operational guides, not by an old proof-of-concept. Both controllers now require the complete enrollment, workspace Deployment and workspace Pod admission-policy set.


Status: Accepted

## Context

The accepted design requires one
installation to discover new tenants without deployment or OLM watch-list changes.
Cluster-wide discovery must not become cluster-wide Secret or Pod exec authority.
Namespace lifecycle provenance, declared human access, and technical enrollment
must remain independent.

## Decision

- Discover execution CRs, Namespaces and DevWorkspaces cluster-wide. Check live
  enrollment/readiness before admitting execution. Keep leader Leases and identity
  policy in the installation namespace; scheduler reservations remain namespace-local.
- Run namespace bootstrap under a separate ServiceAccount. It creates/adopts
  Namespaces and reconciles UID-marked technical Roles/RoleBindings and restricted
  DevWorkspace configuration. The workload identity receives sensitive privileges
  only through those namespaced bindings. Bootstrap cannot directly read Secrets
  or execute in Pods; named `bind`/`escalate` authority is trusted provisioning power.
- Create owned empty Roles before named updates: Kubernetes escalation authorization
  uses the request path name, which is absent for collection-path CREATE. Do not
  replace that boundary with cluster-wide workload permissions.
- Require administrator-installed, fail-closed admission policy. Direct manifests
  include it; OLM registry bundles cannot carry this resource type, so OLM ships a
  standalone prerequisite. Bootstrap refuses startup without its enforcing binding.
- A label enrolls an externally owned namespace without implicitly granting humans
  access. A cluster-scoped `AutocodeNamespace` authoritatively enrolls its name and
  manages only explicitly declared human subjects through owned bindings.
- Persist creating CR UID on newly created Namespaces and observed Namespace UID in
  status. Never attach a garbage-collecting Namespace ownerReference. Replacement
  or conflicting provenance blocks rather than silently acquiring lifecycle rights.
- Retain Namespace, PVC and unrelated content on offboarding. Remove readiness first;
  retain cleanup permissions until execution resources/finalizers drain, then remove
  only UID-marked scaffolding. Conservative draining can require explicit cleanup.
- Derive personal identity from actual Che ownership; one declared user and no groups
  can associate a compatible namespace with that user. Shared execution invents no
  owner. Pin the observed assignment and reject unreviewed changes. Shared browser
  URLs are suppressed; real multi-user Che editing is not claimed.
- Human remote interaction requires a namespace-bound bridge capability plus actual
  Kubernetes TokenReview and task-read/Pod-exec SubjectAccessReviews. MCP instances
  remain namespace-bound. Execution ServiceAccounts are selected on Tasks/Workspaces,
  never on Agents, groups or enrollment CRs.

## Alternatives

A single privileged workload controller would simplify bootstrap but expose every
tenant's credentials and exec endpoints to one execution-facing identity. Static
watch lists require restarts and fail dynamic onboarding. Namespace ownerReferences
or automatic deletion create unacceptable storage/workload deletion risks.

## Consequences and evidence

AllNamespaces installation requires explicit, non-destructive migration from the
older namespaced contract. Existing externally managed configuration conflicts are
reported, not overwritten. Admission-policy/group and bootstrap-token administration
are security-sensitive cluster operations. Cluster discovery metadata is visible to
the workload controller, but tenant-facing services must independently authorize scope.

Real API-server tests exercise shipped bootstrap RBAC, named escalation and namespace
isolation. A live namespace-controller smoke scenario exercised dynamic personal/shared
onboarding, provenance, admission denial and retained offboarding. These checks do not
certify an installed OLM runtime or upstream Che/OpenShift Dev Spaces browser behavior.

Kubernetes implementation evidence: [role escalation and binding authorization](https://github.com/kubernetes/kubernetes/blob/master/pkg/registry/rbac/escalation_check.go).


Read [architecture](/v1.12/architecture/overview/), [security](/v1.12/operations/security/) and [provider guidance](/v1.12/guides/providers/) for current boundaries.

## Release scope

Product v1.12.0, commit `348c649851c2daddeed1f0b3484e7d493c072152`. Implementation and recorded validation are distinct; a procedure is not a claim that it was executed on every platform.
