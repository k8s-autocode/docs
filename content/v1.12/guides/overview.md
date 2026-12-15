---
title: Choose your next workflow
description: Move from the sample repository to your own project, tools and review process.
---

[Try a fix locally](/v1.12/getting-started/developer/) or [sign in to your cluster](/v1.12/getting-started/login/). You can [submit from Mission Control](/v1.12/guides/dashboard/) without writing a manifest.

## Work on your own repository

1. Pick a **trusted commit** that the cluster can read. A repository can supply executable setup through its [devfile](/v1.12/concepts/repository-devfiles/). With no usable devfile the platform can supply defaults. For a private repository, [configure clone access](/v1.12/concepts/repository-devfiles/#identity-security-and-private-git) before submitting work.
2. Choose a [configured coding tool](/v1.12/guides/providers/). Check its authentication in a new environment. A model login, permission to clone and permission to publish are three different things.
3. [Preview your Task](/v1.12/operations/task-cli/#review-and-submit) at the full commit ID. For an investigation that doesn't require edits, use `--changes Optional`. For hands-on work, [keep a Workspace](/v1.12/getting-started/first-workspace/) instead.

## Choose how to get changes back

| If you need… | Use… | Watch out for… |
| --- | --- | --- |
| Local review without remote push access | [Fetch a patch](/v1.12/guides/review-changes/) | Fetch before manual completion. |
| A branch or pull request managed outside the workspace | [Trusted Git completion](/v1.12/operations/optional-services/) | An administrator must configure the helper, repository access and credentials. |
| An interactive checkout you can return to | [Stop and restart a Workspace](/v1.12/concepts/persistent-workspaces/#stop-restart-and-recovery) | Save or publish your own work. There is no Task result policy. |

## Give the agent project context

- **Choose a model or change launch arguments.** Learn how an Agent selects a [Runtime and parameters](/v1.12/guides/runtime-authoring/#parameters). Keep secrets out of parameters, prompts and manifests.
- **Distribute skills, instructions or configuration.** Add [reviewed files to an Environment](/v1.12/concepts/artifacts-and-mcp/#artifactsource). For an already prepared shell, check the narrower [refresh requirements](/v1.12/concepts/artifacts-and-mcp/#kubelet-delivery-and-refresh).
- **Start an interactive agent automatically.** Use a [compatible interactive command](/v1.12/guides/runtime-authoring/#interactive-agent-launch) and [Workspace launch mode](/v1.12/concepts/persistent-workspaces/#switch-a-prepared-shell-to-an-interactive-agent), not a one-shot command that expects a prompt.

## Connect other tools

[Choose an integration](/v1.12/guides/integrations/) to turn approved GitHub issues into Tasks, route alerts or grant restricted Git and model access.

There are two directions for Model Context Protocol (MCP). To give a coding agent **access to another tool**, [configure an MCP server in its environment](/v1.12/concepts/artifacts-and-mcp/#mcp-servers). To let an external client **send work to Autocode**, [deploy the Autocode MCP service](/v1.12/guides/mcp/). Neither is required for a normal Task.

For shared infrastructure, [plan platform operations](/v1.12/operations/overview/) before enabling the dashboard, credential reuse, telemetry or transcript storage.

Product v1.12.0, commit `348c649851c2daddeed1f0b3484e7d493c072152`.
