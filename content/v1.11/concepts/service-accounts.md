---
title: "Workspace ServiceAccounts"
description: "Select approved workload identities and understand sharing, drift repair and cleanup."
---

Use `spec.serviceAccount` on an `AutocodeTask` or `AutocodeWorkspace` to request
a specific workload identity. This is a partial request, not a standalone manifest:

```yaml
spec:
  serviceAccount:
    name: autocode-agent
    annotations:
      example.com/workload-identity: example-agent
```

The account is namespace-local. The same name shares an identity across Tasks and
Workspaces; different names select separate identities. An omitted `name` resolves
to `autocode-agent`; a supplied name must be a nonempty Kubernetes DNS subdomain.
Omitting the entire `serviceAccount` field preserves existing DevWorkspace
Operator behavior and does not require an identity policy.

Identity name and annotations are immutable request configuration, including
adding/removing the field. Workspace `state` remains mutable. Annotation keys must
be Kubernetes qualified names; requests allow at most 16 annotations and 256 KiB
of combined UTF-8 keys/values. Values are identity configuration, not a Secret
transport. The entry bound keeps native CEL validation within API-server costs.
Empty and omitted annotation maps are equivalent, including during typed-client
metadata updates and Workspace start/stop transitions.

## Administrator policy

Cluster-wide installations (v1.5.0+) default to managed identities only. Without
an administrator policy, only an unannotated `autocode-agent` request is allowed,
and that account must be created/owned by Autocode. An independently managed
account with the same name still requires explicit administrator approval.
Custom names and annotations require policy; invalid/unreadable policy denies
selection. Omitting `serviceAccount` retains platform behavior.

Earlier v1.4.1–v1.4.2 installations allowed unrestricted selection when the policy
was confirmed absent. Migrate those allowlists before enabling multi-tenant use.

To restrict identity selection, an administrator creates a ConfigMap named
`autocode-serviceaccounts` in the controller's **installation namespace**, separate
from the tenant-writable managed workspace namespace:

```yaml
apiVersion: v1
kind: ConfigMap
metadata:
  name: autocode-serviceaccounts
  namespace: autocode-system
data:
  policy.json: |
    {
      "accounts": {
        "autocode-agent": {
          "annotations": {
            "example.com/workload-identity": ["example-agent"]
          }
        },
        "autocode-interactive": {
          "annotations": {
            "example.com/workload-identity": ["example-interactive"]
          }
        }
      }
    }
```

When the ConfigMap exists, every resolved account name must be present, and every
requested annotation key and exact value must be allowed for that name. There are
no wildcard grants. An empty `accounts` map denies all explicit identities.
Approving an existing account name authorizes reuse of its existing privileges.
Restrict policy creation, updates **and deletion** to administrators. Deletion
returns selection to managed-default-only behavior and can block consumers that
require custom/external identities. Changes take effect on subsequent reconciliations.

The Deployment supplies `POD_NAMESPACE` through the downward API. The flags
`--serviceaccount-policy-namespace` and `--serviceaccount-policy-configmap` select
an alternative administrator-controlled location. A policy in the managed
namespace is rejected. Local processes default to `--installation-namespace`.
An unconfigured/missing policy permits only the managed, unannotated default;
unreadable or invalid policy still denies selection.
The controller reads policy through its uncached API reader and needs GET
permission even when the ConfigMap is absent. Missing policy never substitutes
the platform-default SA for the explicitly requested account.

Direct-install RBAC grants only `get` on that named ConfigMap in the installation
namespace. OLM installation requires the updated generated `platform-rbac.yaml`,
which also includes this installation-local policy reader. Custom policy names or
namespaces require corresponding administrator-managed, exact read permissions.
No installation/platform namespace write permission is added.

[service-account.yaml](/examples/v1.11/service-account.yaml) includes an administrator
policy plus a shared-account Task and a separate-account persistent Workspace.
Apply it only after configuring the referenced Agent and namespace ownership.

## Provisioning, sharing and drift

Before creating or starting a requested workspace, Autocode ensures its account
and alternate configuration. It creates a missing SA, repairs only its recorded
managed annotation keys and preserves unrelated metadata. An independently
created account is never adopted, modified or deleted: all requested annotations
must already match, otherwise its administrator must configure it explicitly.

All live Task/Workspace consumers must request compatible values for shared keys.
Disjoint annotations are combined. A retained DevWorkspace keeps its original
request in a Devfile attribute after its Task CR disappears, so later consumers
cannot remove or overwrite that identity requirement. Conflicts leave an
unsatisfied Condition rather than racing to overwrite annotations.

Managed accounts and configurations are UID-fenced. A same-name replacement is
not silently treated as the previous identity. If an account disappears while
actual DevWorkspaces or Pods still depend on it, reconciliation reports an
ownership mismatch instead of continuing under an unrelated account.

Identity reconciliation is separate from source checkout, artifact delivery,
bootstrap and agent launch. It repairs managed identity/configuration drift
without replaying those execution steps. Stopped/terminal consumers are revisited;
a leader-owned maintenance sweep also covers retained-only consumers and orphan
cleanup after restart. This does **not** enable live ArtifactSource refresh.

## DevWorkspace Operator and Che configuration

Autocode creates one namespace-local, non-global DWOC per selected account and
sets `config.workspace.serviceAccount.serviceAccountName` and
`disableCreation: true`. The generated DevWorkspace selects it through
`spec.template.attributes["controller.devfile.io/devworkspace-config"]`.

A DevWorkspace selects only one alternate DWOC. Autocode preserves the full
configured managed-namespace base and any alternate explicitly selected by the
installed editor definition, copying their `config` payloads without modifying
Che-owned resources. Disjoint settings are combined; overlapping leaf/list
values must agree. Conflicts or unreadable references fail clearly rather than
silently dropping editor, routing, storage or security settings. Only the selected
account name and DWO account-creation setting are overridden. DWO then applies its
normal global-plus-alternate merge. Source changes are reconciled into the copy.
Platform RBAC allows reading `devworkspace-config`; other administrator-selected
references need equally scoped read authorization.

DWO creates its standard workspace Role/RoleBinding. Autocode verifies the actual
Pod's SA, workspace linkage and standard binding before delivering source,
artifacts, credentials or executing bootstrap/launch/recovery. It grants no
application `edit`, `cluster-admin`, RBAC write or `bind` permission.

DWO 0.43 can remove a shared account's standard binding subject when finalizing
one workspace. For an eligible surviving started workspace, Autocode requests
DWO reconciliation through an optimistic metadata-only update and waits for the
actual binding to return. It does not modify RoleBindings or restart a stopped
workspace. Normal DWO start provisions the standard permissions for stopped
workspaces. See upstream [finalization](https://github.com/devfile/devworkspace-operator/blob/v0.43.0/pkg/provision/workspace/rbac/finalize.go)
and [update predicates](https://github.com/devfile/devworkspace-operator/blob/v0.43.0/controllers/workspace/predicates.go).
Human Attach/Detach remains authorized through existing Che access and Kubernetes
`pods/exec`; SA selection does not change human authorization.

## Cleanup and diagnostics

A stopped Workspace, terminal Task or retained DevWorkspace remains an actual
consumer. Deleting one shared consumer does not delete the identity. Autocode
removes its created SA and alternate DWOC only after all CR/DW/Pod consumers are
gone and DWO has removed its workspace RBAC subjects. UID/resource-version delete
preconditions and finalizers protect teardown; transient API failures retry.
Independent accounts and platform/administrator DWOCs are never garbage-collected.

Inspect the request's `status.conditions` for `ServiceAccountDenied`,
`ServiceAccountConflict`, `ServiceAccountForbidden`,
`ServiceAccountOwnershipMismatch`, `ServiceAccountConfigConflict`,
`ServiceAccountPodMismatch`, `ServiceAccountRoleBindingFailed` or
`ServiceAccountUnavailable`. Resolve policy/configuration/permissions explicitly;
do not patch request identity, remove finalizers, or grant broad RBAC as a shortcut.

Independent upstream-Che and OpenShift-Dev-Spaces configuration-shape tests cover
preservation and conflicts. They are not live distribution certification; see the
[validation record](/v1.11/contributing/development/#validation-records).

## Release scope

Product v1.11.0, commit `ab222644ea4f6f92e0294423cd51036deac3cb02`. Implementation and recorded validation are distinct; a procedure is not a claim that it was executed on every platform.
