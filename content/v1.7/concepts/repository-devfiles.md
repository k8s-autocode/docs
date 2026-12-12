---
title: "Repository devfiles"
description: "Understand native project clone, optional root devfiles and final execution security gates."
---

Both `AutocodeTask` and `AutocodeWorkspace` use native DevWorkspace Operator (DWO)
project-clone for their initial checkout. From v1.6.1, repository devfiles are
**optional**: a usable root `devfile.yaml` or `.devfile.yaml` supplies the development
environment; otherwise automatic selection uses the installed platform defaults.
No source-mode field or hard-coded replacement development image is required.

To customize the repository environment, commit the
[example devfile](/examples/v1.7/devfile.yaml) in its root. `source.revision`
selects both code and devfile; prefer a commit SHA for reproducibility. DWO owns
discovery, parsing, parent/plugin resolution and validation, and checks
`devfile.yaml` before `.devfile.yaml`. Nested paths are not configurable.

The default-selection policy follows native Dev Spaces behavior, **not strict
absence-only fallback**. The stock DWO v1.0.0 no-usable-devfile diagnostic includes
absent, empty and unreadable files. Autocode requires that specific diagnostic and
completed project-clone, not just exit code zero. Generic clone, parsing,
bootstrap-update and API errors do not authorize selection. Requested-revision
validation remains mandatory before execution on either path.

Autocode composes the configured default components and editor from CheCluster,
or the resolved dashboard Deployment environment when those fields are omitted.
The platform must expose a unique dashboard and compatible installed editor
definition, with an unambiguous development container. Unsupported or ambiguous
defaults fail rather than silently selecting an arbitrary image. Discovery uses
the namespace-scoped platform-reader Role; upgrades must reapply its Deployment
list permission. This integration does not invoke the Che factory API or forward
workload credentials to the Che server.

## Bootstrap and execution

```mermaid
sequenceDiagram
  participant A as Autocode
  participant D as DWO / project-clone
  participant P as Final workspace Pod
  A->>D: Initial project, bootstrap attribute, durable editor/tool contribution
  D->>D: Clone requested revision and discover root devfile
  alt Usable repository devfile
    D->>D: Apply devfile and remove bootstrap attribute
  else Completed clone with specific no-usable-devfile diagnostic
    D-->>A: Native diagnostic
    A->>D: Select installed defaults; preserve project and managed boundary
  end
  D->>P: Reconcile selected environment and editor/tool contribution
  A->>P: Verify final container readiness and native checkout revision
  A->>P: Add artifacts, run Runtime/Environment bootstrap and launch session
```

A ready initial Pod or a successful project-clone exit is **not** bootstrap
success. Autocode waits for removal of the bootstrap attribute and rejects the
initial Pod even if its container name matches the eventual execution container.
It resolves the execution target from DWO's effective flattened workspace
metadata mounted by the final Pod, including inherited parent/plugin containers.
Target selection follows DWO's post-merge `merged-contributions` provenance for
the managed editor contribution; the pre-merge selector is removed by DWO.
A missing or ambiguous contribution target is a configuration failure.

On the repository path, DWO supplies its image, components, commands, events,
volumes and projects. On the default path, installed platform components supply
the environment around the same native checkout. Autocode retains the editor and registry-selected
Runtime/Environment tools in a separately owned `DevWorkspaceTemplate`
contribution. DWO merges that contribution into the development container;
`controller.devfile.io/merge-contribution: true` on a container explicitly selects
the target. Use it when a devfile has multiple containers. Containers explicitly
marked `false` are not execution targets.

`AutocodeEnvironment` remains additive: registry tools, environment variables,
editor resources, generated files, artifacts, MCP settings and Autocode bootstrap
commands. Do not translate repository containers or lifecycle commands into an
Environment. The repository image must support the configured editor, injected
tools, shell, Git, timeout and tmux; declaring an image does not prove binary or
architecture compatibility. Environment `editorResources` replace the installed
editor contribution's requests/limits. DWO **adds** those quantities to the target
repository container's resources, using platform defaults for omitted base
quantities; they do not cap the final merged container.

Native parent merging rejects duplicate top-level attributes, including identical
values. Parent devfiles must not redeclare owner-pinned storage, workspace-config
or ServiceAccount-request attributes. Keep these controls in the administrator's
workspace configuration; a conflicting parent fails DWO admission.

### Observable selection

`status.workspace.environmentSource` reports `RepositoryDevfile` or
`PlatformDefault` on Tasks and Workspaces. The DevWorkspace annotation
`autocode.k8s-autocode.dev/environment-source` records the same selection.
Default selection also retains the original native diagnostic and emits an
`EnvironmentSelection` Condition with reason `NativeDefaultDevfileFallback` and
a warning Event. This warns that absence, empty content and read failure cannot
be distinguished by the supported native signal; it does not mark the initial
bootstrap Pod ready.

```sh
kubectl get autocodeworkspace WORKSPACE_NAME -n WORKSPACE_NAMESPACE \
  -o jsonpath='{.status.workspace.environmentSource}{"\n"}'
```

Selection is persisted before final-Pod setup. Controller restart and stop/start
reuse the selected environment; they do not rediscover defaults or clone again.

## Git and lifecycle ownership

DWO is the only initial-clone implementation. Autocode does not clone again,
fetch another revision, or reset the project tree. Before initial adoption, it
checks origin and verifies that checkout `HEAD` matches the requested revision.
DWO can fall back to its default branch for an unknown revision; Autocode rejects
that result instead of launching against different code.

Tasks create only their isolated attempt-specific result branch from the
verified checkout and retain existing Git-result/completion/PR behavior.
`source.baseBranch` is the PR destination, not an alternative checkout revision.
Persistent Workspaces checkpoint the initial commit without creating a Task
branch. Subsequent user branches, commits, edits and remotes remain user-owned.

Ordinary reconciliation, controller restart and persistent stop/start never
restore the initial template or re-enable devfile bootstrap. They do not live-apply
repository devfile changes. Create a new request to use a different initial
source/configuration. Existing DevWorkspaces from the previous internal assembly
flow are not migrated or supported by a parallel implementation.

## Identity, security and private Git

Enrollment, owner UID/labels, namespace access and the selected ServiceAccount
remain authoritative. Before provisioning, the selected namespace-local
`DevWorkspaceOperatorConfig` must retain the existing restricted container
security context and persistent home, and explicitly prohibit native overrides
of ServiceAccount aliases, host namespaces, host-path volumes and Pod/container
security contexts. See [workspace-config.yaml](/examples/v1.7/workspace-config.yaml).
Enrollment repairs these restrictions on Autocode-owned configurations; it does
not adopt externally owned configuration. Derived identity configurations inherit
the restrictions. Repository overrides cannot relax them before creating a Pod.
The administrator Deployment/Pod policy pair also enforces the final container
controls and explicit ServiceAccount before any Pod runs. It preserves DWO's
workspace-name label for reserved Autocode `ac-<UUID>` / `acw-<UUID>` names; do not
use those names for unrelated DevWorkspaces. Install the full policy set before
starting either controller, including upgrades with already-enrolled namespaces.
The initial administrator/editor storage strategy is also pinned; when omitted,
DWO's `common` PVC strategy is retained. A repository cannot switch the workspace
to ephemeral storage during bootstrap and silently discard project data on restart.
Retained Task contributions transfer to the retained DevWorkspace before request
ownership is released. Namespace-local contribution delete permission is required
by Kubernetes owner-reference admission for that transfer; it is not cluster-wide.

DWO's workspace ServiceAccount must have its standard workspace read/update
permissions for native bootstrap. Autocode checks its selected identity and DWO
binding before execution; do not substitute broad cluster-admin permissions.

Private source repositories use either the platform's DWO Git credential Secrets
or an administrator-authorized admission provider's injected native Git helper.
Prepare access before creating the request. A credential broker is optional;
public repositories work without credential injection.
Do not place credentials in `source.repository`, devfiles, Runtime/Environment
literals, logs or agent instructions. Model authentication is separate from Git
clone authentication.

Native Git credential Secrets need both `controller.devfile.io/git-credential=true`
and `controller.devfile.io/watch-secret=true`, with credential-store entries in
the `credentials` data key. The watch label is required for DWO to observe and
mount the Secret; follow the platform's existing credential-management procedure.

### Admission-injected Git helpers

For GitHub Workload Identity, authorize the namespace-local ServiceAccount and
its requested annotations through the administrator identity policy. Select the
`project-clone` **init container** for the helper: DWO performs the initial clone
there, before Autocode can select a final execution container. The broker's
default first-regular-container selection does not authorize this init container.
An explicit selector must name containers present at admission; do not list a
future repository container absent from the initial bootstrap Pod.

With a broker version supporting the explicit `@first` selector, use
`githubworkloadidentity.dev/containers: "@first,project-clone"` on the authorized
ServiceAccount, or `["@first", "project-clone"]` in a named
binding's `containers` array. This preserves first-regular-container delivery
across the initial `bootstrap` Pod and the final repository-defined Pod while
also authorizing native checkout. Upgrade the broker before applying this
selector, wait for binding readiness, and recreate the Pods; changing a
ServiceAccount does not add mounts to existing Pods.

`@first` follows Pod ordering, not Autocode's execution-container selection.
Ensure the intended Git-enabled runtime is first, or use literal container names
where both Pod templates permit them. A final template that disables or omits
`project-clone` cannot use a strict selector containing that name. Do not replace
missing-name rejection with blanket sidecar injection.

The broker's explicit `@all` selector can instead select every regular and init
container present at admission, but also exposes that binding to gateways and
tool-injection containers. It is not needed for ordinary native checkout; prefer
the narrower `@first,project-clone` selection when Pod ordering is appropriate.

Native project-clone inherits the admitted `GIT_CONFIG_COUNT`,
`GIT_CONFIG_KEY_n` and `GIT_CONFIG_VALUE_n` configuration without an Autocode
reset. Legacy single-binding helpers and named multi-App helpers use that same
Git interface; named bindings additionally require `credential.useHttpPath=true`.
Repository routing, exact-over-owner precedence, fail-closed selection and token
rotation belong to the credential provider. Tokens remain in read-only Secret
projections; the helper reads the selected file for each request. Keep HTTPS
certificate verification enabled and configure the platform's CA trust.

The native DWO Secret path remains supported without a broker, and its mounts
may coexist with injected helpers. Coexistence is not credential fallback:
the broker's GitHub HTTPS helper clears inherited helpers for that host, so an
unusable or denied broker binding must not fall through to a broader native
credential. Native credential configuration for other hosts remains intact.

This is an administrator/admission provenance boundary, not a general allowlist
for arbitrary inherited Git configuration. Trust the selected ServiceAccount,
provider and project-clone image/configuration. Git settings from other image or
`envFrom` sources can affect native Git; do not assume a provider validated those
sources merely because it injected a helper. Repository devfiles still authorize
code execution, not an untrusted sandbox.

Autocode's subsequent Task and Workspace preparation only **adopts** the native
checkout; it neither clones nor fetches. These local operations and local result
inspection clear runtime Git configuration, including `GIT_CONFIG_PARAMETERS`,
and ignore global/system/default-user configuration. They retain repository-local
Git state, preserve user edits, disable interactive prompting and do not import
remote credentials. The controller-only trusted completion helper separately
constructs its own environment and credentials; no workload helper crosses into
trusted commit/push/PR operations.

## Diagnose bootstrap failures

Inspect the request's `Ready` Condition and warning Events first, then the actual
workspace's project-clone logs through authorized Kubernetes access.

| Reason | Meaning / action |
| --- | --- |
| `DevfileBootstrapPending` | DWO has not completed template replacement; wait for the final Pod, not just the initial editor container. |
| `NativeDefaultDevfileFallback` (`EnvironmentSelection`) | Automatic platform defaults were selected from the native no-usable-devfile outcome; inspect the retained diagnostic for the empty/read-error limitation. |
| `DevfileInvalid` | DWO could not decode the file; correct the repository devfile. |
| `ProjectCloneFailed` | Check repository access, native Git credentials and requested revision. |
| `BootstrapReadFailed`, `BootstrapUpdateFailed` | Check selected ServiceAccount permissions and DWO/admission diagnostics. |
| `BootstrapFailed` | Project-clone finished without the required bootstrap transition, or could not apply the devfile. A zero exit status alone is insufficient. |
| `UnsupportedTemplate`, `ExecutionContainerMissing` | Inspect native template/contribution compatibility and the effective final container. |
| `WorkspaceUnavailable` | DWO reports a failed workspace; inspect its Conditions and Pod events for image, editor and lifecycle-command errors. |
| `SourceRevisionUnavailable`, `SourceRevisionMismatch` | Native checkout did not honor the requested revision; no second checkout or reset is attempted. |

Bootstrap failures cannot make the initial Pod an apparently healthy Autocode
execution target. A failed Task is terminal; a persistent Workspace continues
reporting its actionable Condition while reconciliation retries. Default discovery
or composition failures remain configuration/provisioning failures, never a
successful fallback.

## Release scope

Product v1.7.0, commit `13a8fa3d1d85b305865e004703c3e3861117758a`. Implementation and recorded validation are distinct; a procedure is not a claim that it was executed on every platform.
