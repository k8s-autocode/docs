---
title: "Hand alert incidents to an Autocode Task"
description: "Create GitHub incidents from Alertmanager notifications, then explicitly approve an Autocode investigation."
---

Use the optional **alertmanager-github-alert-receiver** sister project to turn firing alerts into managed GitHub issues. A human can then approve an investigation through [github-webhook-receiver](/v1.12/guides/github-webhooks/). Neither receiver is bundled with Autocode v1.12.

![A human approves a GitHub incident for investigation. Resolving the alert closes the issue, not the Task.](/assets/diagrams/incident.svg)

**This is not automatic alert remediation.** The alert receiver writes issues, not Tasks. The GitHub receiver's default policy rejects bot triggers and does not treat `issues: opened`, issue edits or issue closure as commands. There is no built-in alert-resolution-to-Task-cancellation bridge.

The alert receiver currently requires repository access. Obtain its reviewed `README.md`, `examples/config.yaml`, `docs/lifecycle.md`, `docs/integration.md` and deployment instructions from the project maintainer. A public image or installation source is not supplied here. Use the official [Alertmanager configuration reference](https://prometheus.io/docs/alerting/latest/configuration/) for the sender; the receiver-specific lifecycle below comes from the sister project's contract.

## Before you begin

- Evaluate with one synthetic alert and a disposable GitHub repository. Alert labels, annotations and URLs become issue content: do not send private monitoring data to a public repository.
- Obtain an authorized receiver checkout and its documented local prerequisites. Local issue-lifecycle evaluation needs GitHub access but not an Autocode cluster.
- Start with the [local no-model trial](/v1.12/getting-started/developer/). For a real cluster Task, arrange [user access](/v1.12/getting-started/login/), run the [kubectl-only installation check](/v1.12/operations/verify-installation/), then install the separate [GitHub webhook integration](/v1.12/guides/github-webhooks/). Use [review changes](/v1.12/guides/review-changes/) for an OMP coding Task.
- Production authentication is a GitHub App with **Issues: read/write** and **Metadata: read**. This is separate from the GitHub webhook receiver's read-only App and from coding-agent credentials. A personal token is supported only for local development; never commit or paste it into configuration.

## 1. Configure a small local receiver evaluation

In the authorized checkout, make a private copy of `examples/config.yaml`. Preserve its documented schema and replace its synthetic repository and source values. This minimal configuration chooses a single disposable destination:

```yaml
listen: "127.0.0.1:8080"
source:
  id: local-evaluation
repository: example/incident-sandbox
repositories:
  allowlist:
    - example/incident-sandbox
labels:
  defaults:
    - incident-review
filtering:
  severities:
    - warning
    - critical
```

Replace `example/incident-sandbox` with your test repository. Configure credentials through the project's environment/secret workflow, not this YAML. For production App authentication, the documented environment variables are `GITHUB_APP_ID`, `GITHUB_APP_INSTALLATION_ID` and `GITHUB_APP_PRIVATE_KEY_FILE`. The development-only alternative is `GITHUB_TOKEN`.

Set `RECEIVER_CONFIG` to your private configuration file and start the receiver using the upstream local command:

```sh
go run ./cmd/alertmanager-github-alert-receiver
```

Check `GET /healthz` and `GET /readyz` on the local listener without printing credentials. Readiness checks destination access and any configured assignees; an inaccessible destination or ineligible assignee prevents readiness. This local run can create real issues: confirm the repository before sending anything.

The input is unauthenticated `POST /api/v1/alerts`. Bind local evaluation to loopback. In a cluster keep it behind a private Service and restrictive network policy; externally reachable installations require an authenticating TLS-terminating proxy. Sanitization does not authenticate the sender or prevent malicious incident content from influencing an agent later.

## 2. Connect only a synthetic Alertmanager route

In a standalone local Alertmanager configuration, add this receiver and a matching **child route** under the existing route. Merge the `receivers` entry into the existing list; do not overwrite other notification destinations. Replace the URL if the two processes do not share the same network namespace.

```yaml
# Add this entry to the existing route.routes list.
routes:
  - matchers:
      - 'autocode_evaluation="true"'
    receiver: incident-evaluation
    group_by: ['...']
    group_wait: 5s
    group_interval: 1m
    repeat_interval: 1h

# Add this entry to the existing top-level receivers list.
receivers:
  - name: incident-evaluation
    webhook_configs:
      - url: http://127.0.0.1:8080/api/v1/alerts
        send_resolved: true
```

The first fragment belongs inside `route`, not at the top level. Put the narrow child route before broader matching routes; preserve existing continuation behavior. Use Alertmanager's configuration validation and supported reload procedure before generating a synthetic alert with `autocode_evaluation="true"` and `severity="warning"`. Do not change a real platform alert just to test this integration.

The receiver accepts standard Alertmanager webhook version `4` with each alert's `fingerprint` and `status`. `group_by: ['...']` keeps notifications small; identity does not depend on grouping. Keep `send_resolved: true` explicit so issue closure can be tested.

For Prometheus Operator use the upstream `AlertmanagerConfig` instructions (`webhookConfigs`, `sendResolved`), with the API version and selection rules supported by your installed operator. OpenShift user-workload and platform monitoring have different ownership and extension points: follow the project's integration guide and your platform's official monitoring instructions rather than replacing an operator-managed Secret wholesale.

## 3. Bound routing and incident identity

The receiver identifies an incident by **configured `source.id` plus alert fingerprint**, scoped to its routed repository. Keep source identity stable across restarts. Distinct alert streams need distinct source identities/receiver instances; changing identity can produce new issues rather than continuing old ones.

For multiple repositories, add trusted configuration such as:

```yaml
routes:
  - matchers: ['team="payments"']
    repository: example/payments-incidents
    labels: [payments-review]
```

Also add that repository to `repositories.allowlist`. Routes are evaluated after global filtering: **first matching route wins**, and all matchers within a route must match. No match uses the configured default repository. Route severities narrow the global filter rather than overriding it. Alert data selects only among operator-configured destinations; never interpret an alert annotation as a repository or assignee.

This differs from the GitHub webhook receiver, where **all matching templates fan out**. Audit both routing layers before enabling a second repository or template.

Run only **one active alert receiver per `(source.id, repository)` pair**, including upgrades. Its issue deduplication is in-process; two overlapping replicas can create duplicate issues. The documented deployment uses a non-overlapping rollout (`maxSurge: 0`). Do not treat the absence of a local database as cross-replica coordination.

## 4. Verify the issue lifecycle before creating a Task

1. Send one synthetic firing notification through Alertmanager. Expect one open managed issue in the selected repository. Its first body line contains the receiver identity marker; preserve that line and the managed-section delimiters.
2. Repeat the same firing identity. Expect the same issue number with its managed section refreshed, not a second issue. A plain repeat adds no comment. A meaningful label/annotation change can add one change comment.
3. Append human notes **outside** the managed section. The receiver rewrites the managed section on subsequent updates; human notes outside it are preserved.
4. Resolve the same synthetic identity and wait for its resolved notification. Expect the issue to close with resolution recorded in the body and normally a resolution comment. No open matching issue means resolution is a no-op.
5. Fire it again only if you intend another incident. Deduplication searches open managed issues; a firing after resolution creates a **new** issue, leaving the closed occurrence as history.

A manually labelled issue without a valid receiver marker is not a managed incident. Assignees come only from trusted configuration and are set at creation; repeat firing/resolution preserve later human assignment changes.

## 5. Approve an investigation explicitly

Use a new firing test issue if the lifecycle test already closed yours. Configure the [GitHub webhook guide's template](/v1.12/guides/github-webhooks/#3-add-one-narrowly-scoped-template) for this incident repository, an approved Agent and a pinned source revision.

1. A human with current repository `write` permission or stronger reviews the incident, repository and proposed investigation scope.
2. Apply the `autocode-approved` label, then create a new whole comment `/autocode implement`. Keep approval manual; do not map alert data to the approval label or have the alert bot post commands.
3. Verify `issue_comment` with action `created` in the GitHub App delivery record, correlate its GUID to the generated Task, and inspect the Task's phase, Conditions and `status.result.baseCommit`.
4. Review the investigation evidence/patch before using it. Neither sanitizing alert Markdown nor checking the command actor makes alert text trustworthy executable instructions. Use least-privilege Agent credentials and do not give an incident investigation production remediation access by default.

An alert firing is not a `labeled` approval event, and repeat body edits are not new-comment commands. Bot-authored lifecycle comments do not authorize a Task. Automatic alert-to-Task dispatch would require separately designed authorization, deduplication, revision selection, cost limits and cancellation glue; it is not supplied by these integrations.

Resolution closes the GitHub issue but does **not** cancel a Task already created from it, undo a push or merge a fix. Use [Task cancellation](/v1.12/operations/tasks/#completion-and-cancellation) explicitly after checking whether the investigation is still useful.

## 6. Diagnose each boundary

| Symptom | Check |
| --- | --- |
| No issue | Alertmanager route selection, receiver readiness, global filters, severity, repository allowlist and GitHub App installation/permissions. A fully filtered notification makes no GitHub calls. |
| Wrong repository | First-match receiver route order and default repository; labels cannot name an arbitrary destination. |
| Duplicate open issues | Overlapping active receivers or changed source/repository identity. Stop overlap before retrying. |
| Issue never closes | Resolved notification has the same source/fingerprint and destination; `send_resolved` is enabled. |
| Notification fails | Inspect bounded progress counts and GitHub/API errors. Failed or unfinished batches return non-2xx for sender retry; there is no durable internal queue. |
| Incident exists but no Task | Expected until human approval. Then check the GitHub receiver's exact event, allowlists, actor policy, template match and active-policy outcome. |
| Issue closed but Task running | Expected: closure is not cancellation. Inspect and cancel the Task separately if appropriate. |

The alert receiver's default processing budget is 60 seconds; sender/proxy timeouts must accommodate it. GitHub writes are paced and rate-limited, so large batches need reviewed grouping and budgets. Do not truncate notifications to hide capacity failures. A `2xx` means required synchronous issue work completed, not that any Task exists. A resolution-comment failure after successful closure only warns; the body is authoritative. Other partial failures can leave completed issue changes before a retry, so inspect GitHub state rather than assuming failure means no effects.

## 7. Tear down without losing the trail

Remove only the synthetic Alertmanager child route and receiver after restoring/validating its previous configuration. Stop the local receiver or disable its private service intake. Preserve real alert routes and managed-issue markers. Resolve test alerts normally and retain useful incident history; do not bulk-delete unrelated issues. Cancel active test Tasks, retrieve results, then delete only your terminal test Tasks. Task deletion does not remove remote branches or PRs. Retire the separate App/token credentials through the maintainer's revocation process.

## Release scope

Autocode target contract: product v1.12.0, commit `348c649851c2daddeed1f0b3484e7d493c072152`. Receivers are optional, independently released components. Their reviewed contracts were inspected on 2026-12-15; these instructions are not a claim of a live Alertmanager, GitHub or cluster validation run.
