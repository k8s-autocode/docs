---
title: "Submit Tasks from an MCP client"
description: "Connect a Model Context Protocol client to one Autocode namespace and follow a Task."
---

Use this service to let an external assistant submit or follow Autocode Tasks. To give a coding agent access to tools **inside** a Task instead, [configure its MCP servers](/v1.12/concepts/artifacts-and-mcp/#mcp-servers).

`cmd/mcp` is an independent, thin Kubernetes client using the [official Go MCP
SDK v1.8.0](https://github.com/modelcontextprotocol/go-sdk/tree/v1.8.0).
`/mcp` implements standard Streamable HTTP, with stateless sessions and JSON
responses. It supports initialize, tool discovery and semantic tool calls; it
has no scheduler, workspace bootstrap, shell, arbitrary patch or pod-exec tool.
The controller remains responsible for all task execution and Git verification.
Supporting MCP clients receive the Autocode display name and an embedded PNG mark
in the initialize response; displaying the icon requires no external image fetch.

## Installation

Prerequisites: the cluster-wide controller and namespace bootstrap controller,
an enrolled, ready task namespace, provisioned Agents and Environments, and the
authenticated task-interaction service. Each MCP instance remains deliberately
fixed to one authorized namespace; adding operator tenants does not broaden an
existing MCP token's authority. The sample manages only
`autocode-workspaces`, runs in `autocode-system`, and uses the internal controller
origin `https://k8s-autocode-interaction.autocode-system.svc:8443`, matching
`install/manifests/interaction`. The controller's exact `--interaction-hosts` must include
`k8s-autocode-interaction.autocode-system.svc:8443`; its certificate must include
the DNS SAN `k8s-autocode-interaction.autocode-system.svc`.
Both namespaces must already exist. Change the deployment namespace, Role,
RoleBinding subject and `--namespace` together when installing elsewhere.

Provision two different random bearer credentials, each at least 32 bytes:

- `k8s-autocode-mcp-token` in `autocode-system`, with key `token`, for MCP clients.
- `k8s-autocode-interaction-token` in `autocode-system`, with key `token`, matching
  one controller credential with `role: "bridge"` and `namespace: "autocode-workspaces"`
  in the mounted `autocode-interaction` Secret's `credentials.json`. Do not use
  the MCP client token. Never give this bridge token to Hermes or workspace editors.

Provision `autocode-interaction-ca` ConfigMap in `autocode-system` with key
`ca.crt` containing the PEM CA certificate chain for the controller's TLS
certificate (public trust material, no private key). The deployment mounts it
for `--interaction-ca-file`. This augments system trust and still verifies the
certificate hostname; no insecure-TLS flag or HTTP bridge mode exists.
If your controller uses a publicly trusted certificate, remove both the CA flag
and the CA volume/mount; system roots suffice. MCP never receives the controller
TLS private key or its full bridge credential list.

Supply Secrets through your normal secret-management system; no credential is
committed in this directory. The kubelet mounts them read-only. The MCP
ServiceAccount has **no Kubernetes Secret permission**, even though it consumes
mounted files. MCP's own tokens are read on startup; restart only the MCP deployment
after changing those files. The operator interaction listener reloads its projected
capability file dynamically, so adding namespace entries does not restart the operator.

Prefer the digest-pinned `k8s-autocode-mcp.yaml` from a published release. To build
your own image from the repository root:

```sh
docker build --target mcp -t registry.example.com/autocode/mcp:v1.0.0 .
```

then update `kustomization.yaml` to that published image and apply:

```sh
kubectl apply -k install/manifests/mcp
```

The supplied manifests do not create a public ingress or issue TLS certificates.
Configure a trusted TLS ingress/gateway for `https://mcp.example.com/mcp`, preserving
Host or setting a specifically allowed upstream Host. Set `--allowed-hosts` to
**exact** authorities (including ports where present), and
`--allowed-origins` to only the browser origins you permit. Neither wildcards nor
forwarded-header trust is enabled. Native Hermes clients need not send Origin.
Do not expose the unauthenticated probe listener on port 8091 publicly.

`networkpolicy.yaml` is a **reference**, intentionally not included in the default
Kustomization: set your real ingress selectors, DNS namespace and API server
IP/CIDR/port, confirm your CNI's service-DNAT behavior, then apply it. The API
address in the reference is a documentation-only IP, not a functional default.
It allows ingress only from a designated gateway, egress only to DNS, the
Kubernetes API and the controller interaction port. Preserve node-originated
probe access according to your CNI policy. Also restrict controller interaction
port ingress to the MCP pod selector; keep that service private.

### Required RBAC

A namespaced Role in the **managed task namespace** grants:

| Resources | Verbs | Purpose |
| --- | --- | --- |
| `autocodetasks` | create, get, list, patch | Submit, inspect, page, annotate cancellation |
| `autocodeagents`, `autocodeenvironments`, `autocoderuntimes` | get, list | Validate selections and semantic discovery |

The MCP identity also needs cluster-scoped `get` on its exact Namespace
(`resourceNames` restricted to the configured namespace) to check live enrollment
and UID-bound readiness. No cluster-wide CR list, watch, delete, Task status mutation,
Secret/ConfigMap access, pod reads or `pods/exec` permissions are needed.
Cancellation patches only the cancel annotation, with UID and resourceVersion
preconditions; Task spec remains immutable. Namespace is server configuration,
never an MCP argument. A shared MCP bearer token authorizes all AutocodeTasks in
that one namespace; provision separate namespace/service/token instances for
separate trust domains. Enrollment is checked on every operation, including
discovery; de-enrollment immediately denies new service access.

### Transport and safety limits

- Client bearer authentication is mandatory and compared with constant-time
  SHA-256 digest comparison on every HTTP request.
- Host is allowlisted even without Origin; supplied Origin must exactly match
  the separate allowlist. Redirects from the interaction service are refused.
- Public request bodies: 128 KiB; responses: 512 KiB; tool request timeout: 30 s.
  HTTP header/read/write/idle timeouts are independently configured by the command.
- Instructions: 64 KiB; follow-up message: 8 KiB, valid UTF-8 without terminal or
  bidi control characters (LF/TAB allowed); output: at most 32 KiB and 200 recent
  lines. The default is 100 lines; byte limits are fixed, not caller-selectable.
- List/discovery pages: at most 100 items (default 50), with opaque Kubernetes
  continuation cursors. Retrieve subsequent pages explicitly.
- The exact bridge wire contracts are
  `POST /interaction/output {"namespace":"autocode-workspaces","name":"<task>","taskUID":"<uid>","lines":100}`
  returning `{"output":"..."}`, and
  `POST /interaction/message {"namespace":"autocode-workspaces","name":"<task>","taskUID":"<uid>","message":"..."}`
  returning `{"accepted":true}`. A distinct namespace-scoped bridge bearer token
  authenticates these requests over verified HTTPS; the URL authority is the exact
  HTTP Host. Redirects and environment proxies cannot forward that capability.
  Terminal requests additionally require `X-Autocode-User-Token` containing the
  actual caller's Kubernetes bearer token (without a `Bearer ` prefix). MCP forwards
  that header only for the current request, never stores it, and never substitutes
  its own ServiceAccount or a namespace/group-derived synthetic owner.
  The controller performs a live TokenReview, then SubjectAccessReviews for
  `get` on the named `autocodetasks` resource and namespace-wide `create` on
  `pods/exec`, using the authenticated username, UID, groups and extras. Denied or
  missing human credentials fail closed even when the bridge token is valid.
  The controller identity requires `create` on TokenReviews and
  SubjectAccessReviews; these do not grant impersonation. It also rechecks live
  enrollment, Task ownership, pod UID and task-owned session before executing.
  Group membership is evaluated by Kubernetes, not inferred from Che ownership.
  Existing externally managed RoleBindings are authoritative for label-only
  namespaces. These terminal checks do not establish shared Che browser support.
- Output is scrubbed by the controller's documented terminal-output policy; MCP
  additionally removes its own and the interaction-service bearer tokens and
  enforces a final byte bound. This is not a proof that arbitrary agent-authored
  text contains no unknown secrets. Do not instruct an agent to print credentials.
- Task views omit instructions, effective parameter values, condition messages,
  raw CRs, pod identities, commands and Secret contents. Discovery omits prompt
  defaults, env values, generated files and bootstrap code. URL projections drop
  credential-bearing URLs and URLs with query/fragment data. API/controller
  failures expose semantic errors, never raw response bodies or credentials.
- Runtime overrides must be declared and are passed as JSON strings, integers or
  booleans matching Runtime types. Unknown overrides, mismatched environments,
  missing references, invalid typed values and enums are rejected before creation.
  Environment is a consistency check against the Agent, not an arbitrary override.

`/healthz` on 8091 checks process health; `/readyz` verifies a bounded Task-list
request to the configured namespace. Readiness does not claim that every Agent,
workspace or running terminal is ready. `get_task_output` and
`send_message_to_task` return semantic session-not-ready/lost/finished errors.


## Connect a client

Configure a Streamable HTTP MCP client with your administrator-provided HTTPS /mcp URL and client bearer credential from private client storage. Do not use the server-only interaction bridge credential. Discover the server tools before invoking them; submit a small Task to an authorized Agent and inspect its returned status. Follow-up input targets a live session and is not a new Task. De-enrollment denies discovery and operations. Client-specific configuration must match the installed client release; do not copy credentials into version-controlled YAML.

## Submit and follow one task

1. Call `list_agents`, `list_environments` and `list_runtimes` with `{}` and follow returned `continue` pages. Use a provisioned Agent and its declared Environment; do not guess names or parameters.
2. Call `start_coding_task` once with an authorized repository, revision and complete instructions. For an existing Agent named `coder` using `coding-tools`, a read-only request can be:

   ```json
   {
     "agent": "coder",
     "environment": "coding-tools",
     "repository": "https://github.com/example/sample-app.git",
     "revision": "main",
     "instructions": "Inspect the parser and report the empty-input behavior. Do not modify files or print credentials.",
     "completionPolicy": {"changes": "Optional", "pullRequest": "Optional"},
     "workspaceRetention": "Always"
   }
   ```

   Replace the synthetic repository with one you can access and prefer a commit SHA for reproducibility. A required PR instead needs an explicit `baseBranch`, a supported canonical GitHub repository and provisioned PR-validation credentials.
3. Preserve the returned `name` and `uid` exactly. Call `get_coding_task` with both. Pending/Starting means wait for controller progress, not submit a duplicate.
4. For `get_task_output` and `send_message_to_task`, the client must additionally supply the actual authenticated Kubernetes user's token through `X-Autocode-User-Token`. Obtain and refresh it through approved identity tooling. Never substitute the controller ServiceAccount token. The namespace MCP bearer alone permits discovery/submission/status, not human terminal authority.
5. Treat output as untrusted task data. `accepted:true` for a message means delivery, not agent agreement or completion. Detach is not completion. Follow the Runtime's ProcessExit or live Manual-attestation contract rather than inferring success from a phrase or telemetry.
6. Once terminal, use `get_task_result` and inspect `ready`, phase, Git evidence and verified PR fields where requested. A tool's printed URL is not result evidence.
7. Use `cancel_coding_task` with the exact identity to stop work. New instructions after terminal completion require a new immutable Task.

Hermes or another MCP client needs the public MCP endpoint/client credential, not kubeconfig, the server bridge credential or provider credentials. Client-specific configuration and protocol switches must be checked against its installed release; this guide deliberately does not prescribe an unverified SDK handshake.

## Release scope

Product v1.12.0, commit `348c649851c2daddeed1f0b3484e7d493c072152`. Implementation and recorded validation are distinct; a procedure is not a claim that it was executed on every platform.
