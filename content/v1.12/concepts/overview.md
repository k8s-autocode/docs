---
title: What is Autocode?
description: Follow a request from a Git repository to a reviewed change, without needing a cluster to read along.
---

Autocode runs coding tools such as OMP and Codex on a Kubernetes cluster. You give it a repository, a revision and a request. It prepares a checkout, runs the configured tool there and tracks the result. Your laptop can disconnect while the work continues.

Imagine a test fails every February 29. You want an agent to add a regression test and fix the date calculation, but you don't want it to push to your repository.

## What you send

You submit a **Task**. It names a saved **Agent** configuration, pins the commit to work from and gives the agent instructions. For this example you would choose an Agent configured to wait for review and without Git push credentials.

> Add a failing test for February 29, fix the calculation and run the date tests. Leave the changes in the checkout for me to review. Don't commit or push.

Instructions guide the model. Permissions, not the wording of a prompt, determine what it can access.

## What happens on the cluster

1. Autocode resolves the Agent and queues the Task. An Agent is a reusable configuration, not a process waiting on your laptop.
2. Eclipse Che or Red Hat OpenShift Dev Spaces prepares a development environment called a **DevWorkspace**. It checks out the selected revision. A repository can supply its own development setup or use the platform default.
3. Autocode starts the tool in a terminal session. You can follow the Task, attach to see what the tool is doing, or disconnect and come back.
4. With manual completion, you review the diff and fetch a patch **while the Task is running**. After you request completion, Autocode checks the Git result against the Task's policy and stops or removes the environment.

You now have a local patch to inspect, test and commit yourself. Other workflows can finish on process exit or use a separately configured service to publish a pull request. A successful Task means its completion rules passed. It doesn't mean the fix is correct.

## When to use a Workspace instead

If you want to explore the bug with the agent, edit files yourself and resume the same checkout tomorrow, open a **Workspace**. You decide when to stop and restart it. A Task always gets a separate checkout; it cannot work inside your existing Workspace.

| You want to… | Start with |
| --- | --- |
| Check the setup without an AI account | [Run your first Task](/v1.12/getting-started/developer/) |
| Ask a model to read a repository | [Run a coding agent](/v1.12/getting-started/first-agent/) |
| Review code before it leaves the cluster | [Bring back a patch](/v1.12/guides/review-changes/) |
| Work interactively over several sessions | [Open a Workspace](/v1.12/getting-started/first-workspace/) |

## What you need

**Using an existing installation?** Ask for access to an enrolled Kubernetes namespace (your team's working area) and the name of an approved Agent. The first exercise uses only `kubectl` and a fixed Git check. Model-backed work also needs a tool, a model account and permission to use it.

**Setting up a cluster?** Autocode is a controller, not an AI model or a hosted development service. It needs Che or Dev Spaces, storage and an approved Autocode distribution. The public examples alone cannot install it. [Prepare a cluster](/v1.12/getting-started/administrator/) explains the installation and handoff.

**No cluster yet?** [Try the same check locally](/v1.12/getting-started/developer/#try-the-check-locally) to see the input and result before setting up Kubernetes.

Product v1.12.0, commit `348c649851c2daddeed1f0b3484e7d493c072152`.
