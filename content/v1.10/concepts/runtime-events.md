---
title: "Optional Runtime events (protocol version 1)"
description: "Configure optional advisory runtime telemetry without changing completion authority."
---

Runtime events supplement, never replace, the process/tmux baseline. The controller
has no OMP-specific event interpretation. The receiver/protocol is standard-library
code; `Bindings` adds the existing Kubernetes client/Secret boundary. Runtime
publishers are optional external artifacts; the default Runtimes do not require one.

## Security and transport contract

Issue a fresh `runtimeevents.IssueToken()` capability (32 cryptographically random
bytes encoded as 43-character unpadded base64url) for **each task launch**. Bind it to
the immutable Kubernetes task UID and a fresh controller-generated launch/session
identifier. This session identifier is not a tmux name, task name, or native transcript
path. Rotate both the token and session identifier for a resumed process, and revoke
the old receiver on cancellation, timeout, replacement, terminal task state or
ownership changes. Store controller-side credentials separately from status. Deliver
only the task's capability to its workspace, not a controller API token or Kubernetes
ServiceAccount credential. The producer cannot read, list, execute or mutate other
tasks. Workspace code can use its own telemetry capability; it cannot expand its scope.

The parent registers one receiver per active launch, routes a task-specific POST
endpoint to that receiver, and bounds the registry by active task count. Use HTTPS
with authenticated server certificates (or explicitly trusted TLS termination).
Do not forward bearer credentials over untrusted plaintext, across redirects, or to
a third-party model endpoint. Producer HTTP is accepted only for loopback development.
Use NetworkPolicy to allow workspace egress only to the event service as appropriate.
Set server header/body/read timeouts, maximum header size, and concurrency limits;
handler memory is bounded by the 2,048-byte body limit but the server must bound
concurrent connections. Never log Authorization, request bodies or the bearer token.
No Kubernetes privileges are required in a workspace for this transport.

`Receiver.ServeHTTP` accepts only POST `application/json`, one `Authorization: Bearer`
header, one JSON object, known fields, and a maximum 2,048-byte request body. It returns
204 on admission, 401 on invalid/revoked capability, 400 on invalid payload/scope, 409
on stale/replayed sequence, and 429 on the token's ingress rate limit. It returns no
task or credential details. Ingress is one event/second with a ten-event burst.
Authenticate before reading the body. The receiver compares SHA-256 token hashes in
constant time. No global authentication or Kubernetes operations are exposed by it.

## Payload

```json
{
  "version": 1,
  "taskUID": "78c08135-7d03-4df8-9326-17a120f767a9",
  "sessionID": "58e2dcaa-a2b5-48ad-adf6-df61b328b715",
  "nativeSessionID": "01a10cb7-2607-767e-9ff2-d0471d6b60c2",
  "sequence": 7,
  "eventID": "58e2dcaa-a2b5-48ad-adf6-df61b328b715:7",
  "kind": "Tool",
  "summary": "Executing tool: read"
}
```

* `version` is exactly 1. Unknown versions or kinds fail closed.
* `taskUID`, `sessionID` and `nativeSessionID` are 1–128 ASCII letters, digits,
  underscore, dot or hyphen. Never transmit a native transcript pathname.
* `sequence` is a strictly increasing positive integer up to 9,007,199,254,740,991.
  Gaps are valid: event loss must not block a later current-state report.
* `eventID` is exactly `sessionID + ":" + decimal(sequence)`. This construction
  guarantees unique IDs for an admitted launch without retaining an event-ID log.
* `kind` is `Activity`, `Tool`, `WaitingForInput`, `Retry`, `Compaction` or `Completed`.
* `summary` is a **fixed semantic phrase**, not user-authored text with truncation.
  No arguments, prompts, objective text, tool outputs, error messages, arbitrary tool
  names, provider names, credentials or transcript data are allowed.

The receiver pins `nativeSessionID` on the first valid authenticated event if the
launch binding does not already have a known native ID. A mismatched task, launch or
pinned native ID fails closed. Never allow an unauthenticated payload to register a
binding or select the expected native ID.

Allowed summaries (the implementation's `validSummary` is normative):

| Kind | Fixed phrases |
| --- | --- |
| Activity | Session started; Working; Goal updated; Goal active; Goal reached; Goal dropped; Tool finished; Tool failed; Retry finished; Compaction finished |
| Tool | Executing tool; Executing tool: NAME, where NAME is bash, read, write, edit, grep, glob, python, task, fetch, web_search, todo_write, goal or ask |
| WaitingForInput | Awaiting input; Awaiting approval; Goal paused; Goal budget limited |
| Retry | Retrying; Retry exhausted; Using fallback |
| Compaction | Compacting context |
| Completed | Runtime declared completion |

This finite vocabulary prevents telemetry from becoming an accidental exfiltration
channel into Kubernetes status. Unknown/custom tools use `Executing tool`.

## Exact durable API projection

`api.RuntimeActivityStatus` mirrors `runtimeevents.ActivityStatus` as the task's optional
`status.runtimeActivity`, using `metav1.Time` for `observedAt`:

| JSON field | Type | Meaning |
| --- | --- | --- |
| version | integer | 1 |
| sessionID | string | Controller launch generation |
| nativeSessionID | string | Pinned native opaque identity |
| sequence | int64 | Latest admitted event sequence, bounded to JavaScript's exact integer range |
| eventID | string | Unique generation/sequence identity |
| kind | string enum | Current semantic activity |
| summary | string | Fixed, bounded semantic phrase |
| observedAt | RFC3339 timestamp | Controller receipt time, not a workspace-supplied clock |

Task UID already belongs to the Task object/receiver binding and is not repeated in
activity status. There is one bounded current value, no event array or event history.
`Completed` is an agent declaration only. It does **not** turn `Manual` or
`ProcessExit` into event-driven completion, bypass artifact/result checks, or equate
an OMP `agent_end` with task success. Only the Runtime's declared completion policy
and existing controller lifecycle rules can complete a Task.

Project `WaitingForInput=True` only while a fresh snapshot's kind is
`WaitingForInput`; for other fresh kinds the condition is false. On unavailable or
expired telemetry, clear `runtimeActivity` and set the condition false with
`RuntimeEventsUnavailable`. Do not leave stale waiting/completed telemetry as a
lifecycle authority and do not fail a task solely because admitted events stop.

## Controller integration

### Public API

`AutocodeRuntimeSpec.RuntimeEvents` (`spec.runtimeEvents.version: 1`) opts a
Runtime in. `status.session.eventSessionID` is the public launch generation and
`status.runtimeActivity` the single current observation with exactly the eight
fields above. Neither contains a token, credential reference, endpoint or event
history. The generation is independent of the tmux name and native transcript path.

### Components

- `internal/runtimeevents` (`protocol`, `receiver`, `http`, `bindings`, `server`).
  `Bindings` reserves a launch (`Reserve`), authenticates capabilities, projects
  the current observation, retries failed projections, revokes, and evicts
  missing or recreated Tasks from its bounded registry. The receiver checkpoints
  each admitted event durably **before** advancing memory or acknowledging it.
- Controller hooks reserve before initial launch intent, clone the launch-only
  environment after the public Recovery snapshot, rotate before a committed native
  resume, periodically project activity, and revoke on cancellation, timeout,
  completion quiescence, pre-launch retry, terminal state and deletion.
  Workspace/process/tmux reconciliation and completion policy always still run.
- The executor validates the target pod UID and container, then transfers the
  launch environment NUL-delimited over **pods/exec stdin**, not argv, public Pod
  env, generated files, tmux pane command text or Secret mounts. Bash is therefore
  a required workspace binary. A new task-owned tmux server inherits only its launch
  environment; an existing live session is inspected, not relaunched or updated.
- `cmd/controller` always creates `Bindings` (so revocation works even with the
  listener disabled) and runs the listener as a manager Runnable that requires
  leadership, unlike the read-only interaction listener. Deploy one controller
  replica (the default), or route this listener's Service only to the leader.

### Private persistence, ownership and lifetime

There is one fixed-size Opaque Secret `ac-events-<taskUID>` in the managed task
namespace. It has an explicit controller owner reference to the exact AutocodeTask
UID and `autocode.k8s-autocode.dev/runtime-credential: "true"`. It is never labelled
`autocode.k8s-autocode.dev/materialize: "true"`, mounted by Che, or returned by MCP
or interaction APIs. Private data is exactly `taskName`, `podUID`, `sessionID`,
`token`, `nativeSessionID`, `sequence`, and `revoked`.

* Reservation is committed to the Secret before launch intent. Repeating the same
  pending task/pod reservation reuses that capability, including after a crash
  before the Task status patch. The endpoint rejects an uncommitted generation.
* Each confirmed replacement-pod resume replaces generation and token and closes
  the former receiver. The former token cannot authorize the new generation.
  A native transcript pathname is never used as a wire native ID: the real producer
  pins its opaque native session ID on its first admitted event for that launch.
* Every admitted event resourceVersion-conditionally writes the private native-ID
  and sequence fence **before** HTTP 204. This write is not debounced. Conflicting or
  unavailable storage returns 503 without advancing memory, so restart cannot
  admit a sequence previously acknowledged by this controller. Replays return 409;
  mismatched task/generation/native identity fails closed. The current observation
  is not restored as live telemetry after restart; a fresh heartbeat must repair it.
* Revocation erases `token` and retains a private tombstone/fence until task owner
  garbage collection. Secret/status failures cannot remove the finalizer or claim
  successful termination before revocation. Process stop is attempted independently
  before returning a revocation error. Disabling the listener on restart retains
  revocation support; native recovery can proceed without telemetry after revocation.
* The receiver registry is bounded by configured task concurrency; it retains one
  observation and token bucket per active task, not an event log. Public projection
  is debounced to five seconds and expires after 90 seconds without admitted input.
  An event stream cannot extend task deadlines or create completion evidence.
  Missing tasks and same-name recreations evict their former in-memory binding;
  their tokens still fail exact persisted UID checks, including in-flight requests.
* `AUTOCODE_EVENT_*`, `AUTOCODE_TASK_UID` and `AUTOCODE_SESSION_ID` are reserved
  against Runtime/Environment overrides even when telemetry is disabled. The token
  exists only in the controller Secret and the intended task process environment.
  Producer state is secret-free `taskUID/sessionID/nativeSessionID/sequence`;
  existing atomic generated-file materialization seeds its task-owned parent before
  initial launch. Recovery does not overwrite that state.

The enrolled-namespace workload identity has Secret get/list/create/update authority. Runtime-event capability Secrets are private, owned and never materializable. Application label checks are not an RBAC Secret subscope; the tombstone is removed by owner garbage collection.
Kubernetes RBAC cannot restrict dynamic Secret names by label: users, MCP bridges
and workspace ServiceAccounts must not have broad Secret get/list/update privileges
in this managed namespace. Treat namespace admins as trusted. Restrict Secret
access to the controller identity, apply encryption-at-rest and Secret audit
redaction, and do not mark these credentials for artifact materialization.

### Listener flags and deployment boundary

```text
--runtime-events-bind-address=:8444
--runtime-events-url=https://events.example.com
--runtime-events-hosts=events.example.com
--runtime-events-tls-cert-file=/etc/runtime-events/tls.crt
--runtime-events-tls-key-file=/etc/runtime-events/tls.key
```

Mount the certificate/private key controller-only from an operator-provisioned TLS
Secret and expose the listener through a Service with the exact configured Host.
Do not reuse interaction bridge tokens or the completion-helper capability.
The task-only capability is accepted **only** by the exact
`POST /v1/tasks/<immutable-taskUID>/events` route; path suffixes, escaped path
aliases, query strings, browser origins and unlisted Hosts are rejected.
Headers are bounded to 8 KiB, bodies to 2 KiB, request handling to four seconds,
HTTP reads to five seconds, and inflight handlers to 32. HTTP 503 denotes transient
storage loss and does not revoke the producer; 401/403 denotes invalid/revoked scope.

An operator may instead use `--runtime-events-allow-insecure=true` for a listener
behind trusted TLS termination with NetworkPolicy excluding every other ingress
source; the producer-facing URL must still use HTTPS. Plain HTTP origins are
accepted only for explicit loopback development. Keep certificate verification
enabled. Allow workspace egress to this service without admitting telemetry tokens
to Kubernetes, model-provider, controller interaction or completion-helper APIs.
Leave bind address `0` to disable the listener; a Runtime that explicitly opts in
cannot start a new telemetry launch until the listener is configured.


## Optional OMP producer

Use only an externally packaged, reviewed immutable extension compatible with the installed OMP release. The controller does not ship an OMP extension or install its SDK. Deliver that artifact using an ArtifactSource and configure the producer according to its publisher. No producer is required by the standard Runtime. If optional observations stop, execution and process/manual completion remain authoritative. An opted-in Runtime still requires the listener before a new launch; to run without telemetry, use a separately named Runtime without runtimeEvents.

## Release scope

Product v1.10.0, commit `f62cf1c47dd354464af2e71d715e97d068bab3fb`. Implementation and recorded validation are distinct; a procedure is not a claim that it was executed on every platform.
