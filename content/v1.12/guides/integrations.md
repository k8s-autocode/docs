---
title: Choose an integration
description: Connect alerts, GitHub issues, repository credentials or model access without giving every component the same permissions.
---

None of these projects is required for a normal Task. They install separately. Ask the platform team for the approved distribution of the component you need. The guides below describe the settings shared with Autocode; access to the project’s release files may be restricted.

## Start work from an issue or alert

![Alertmanager creates an incident through the alert receiver. A human approves work with a label and comment. The GitHub receiver creates a Task; resolving the alert closes the issue but does not cancel the Task.](/assets/diagrams/incident.svg)

1. [Connect github-webhook-receiver](/v1.12/guides/github-webhooks/) first. Prove that a human can request **one** Task on a disposable GitHub issue. Check the commit, Agent and target namespace.
2. [Add alertmanager-github-alert-receiver](/v1.12/guides/alertmanager/) if incidents should open those issues. Use a separate GitHub App with issue write access. Verify a repeated alert updates the same incident before approving work.

For this route, an alert alone does not authorize an agent. The example requires an authorized person to add a label and post a new command. Closing an issue does not terminate a running Task.

## Give a workspace access

| Need | Integration | What stays outside the workspace |
| --- | --- | --- |
| Clone a private repository over HTTPS | [github-workload-identity](/v1.12/guides/github-identity/) | The GitHub App private key. The selected workload receives a scoped, expiring installation token. |
| Let OMP use a centrally authenticated model | [omp-auth-broker-gateway](/v1.12/guides/omp-gateway/) | Provider credentials and refresh state. OMP receives only its gateway credential. |
| Publish a reviewed change without workspace write access | [Trusted Git completion](/v1.12/operations/optional-services/) | The publication helper’s separate Git credentials. |

These don’t sign you in to [Mission Control or Kubernetes](/v1.12/getting-started/login/). Check each identity separately. For instance, successful model inference says nothing about whether the initial Git checkout can read a private repository.

## Connect an MCP client or tool

[Submit work from an MCP client](/v1.12/guides/mcp/) when another application should orchestrate Tasks. To let the coding tool call a server from inside its workspace, [configure the Environment and Runtime](/v1.12/concepts/artifacts-and-mcp/#mcp-servers) instead.

Product v1.12.0, commit `348c649851c2daddeed1f0b3484e7d493c072152`.
