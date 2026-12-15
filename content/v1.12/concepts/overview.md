---
title: What is Autocode?
description: Understand what runs on the cluster, what stays on your laptop and how to choose between a Task and a Workspace.
---

Autocode runs a coding tool in a development environment on Kubernetes. You can close your laptop while the agent works. Your local files aren’t uploaded: the cluster checks out the Git revision you specify.

## What you send

Suppose a website appears zoomed out on phones. You want a small change you can test before anyone pushes it. Submit a **Task** with a repository, a commit, an **Agent** name and instructions:

> Add a viewport declaration and make the image and paragraph fit a phone screen without horizontal scrolling. Preserve zoom. Leave the change for review.

An Agent is a saved configuration, not a model or a running process. It selects a **Runtime** (how to start and finish the tool) and optionally an **Environment** (extra tools and files). [OMP, Codex, OpenCode, Claude and other compatible CLIs](/v1.12/guides/providers/) can have different configurations. Which ones you can use depends on your namespace.

## What happens on the cluster

![The CLI or Mission Control submits a request through Kubernetes. Autocode resolves the Agent and asks the workspace platform for an isolated checkout in the enrolled namespace.](/assets/diagrams/execution.svg)

The controller queues the request, prepares a DevWorkspace through Eclipse Che or OpenShift Dev Spaces and starts the tool there. Git and model access belong to that environment. Asking the model not to push doesn’t remove its permissions.

A **Manual** Task leaves time to inspect and fetch a patch while the tool is live. A **ProcessExit** Task can finish as soon as the command exits. Autocode checks the configured Git requirements before reporting success. It can check that something changed, not that the page now fits a phone.

## When to use a Workspace instead

![The same Agent can back a finite Task and an independent persistent Workspace.](/assets/diagrams/resources.svg)

Choose a [Task](/v1.12/guides/review-changes/) when you can state a concrete outcome. Choose a [Workspace](/v1.12/getting-started/first-workspace/) when you want to explore, edit together or reopen the same checkout tomorrow. A Task never runs inside your persistent Workspace. Disconnecting leaves a running session alone; stopping a Workspace does not preserve its processes.

## Where to start

- [Reproduce the mobile bug locally](/v1.12/getting-started/developer/) without a cluster or model.
- [Compare deployments](/v1.12/getting-started/deployments/) if you want to run the platform yourself.
- [Log in](/v1.12/getting-started/login/) if you already have a namespace.
- [Explore the architecture](/v1.12/architecture/overview/) for controller responsibilities, startup and recovery.

Product v1.12.0, commit `348c649851c2daddeed1f0b3484e7d493c072152`.
