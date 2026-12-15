---
title: Submit a Task in Mission Control
description: Use the browser to request the mobile fix and inspect the result without writing YAML.
---

Use this **instead of** submitting from the terminal. The agent consumes model quota. You still need [autocodectl for patch retrieval](/v1.12/guides/review-changes/#before-you-begin) in this manual workflow. Prepare the clean comparison checkout first.

## 1. Choose where to run

[Sign in](/v1.12/getting-started/login/#sign-in-with-a-browser), enter your enrolled namespace and choose **Use**. Select **Tasks → Create Task**. If no approved Agent appears, check the namespace and [Agent setup](/v1.12/guides/providers/). Don’t substitute a tool with a different completion strategy.

## 2. Describe the change

Use these values for the [mobile exercise](/v1.12/getting-started/developer/). Choose an Agent without Git write access.

| Field | Value |
| --- | --- |
| Name | `mobile-viewport` (must be unused) |
| Agent | `omp-coder`, with the Manual Runtime |
| Repository | `https://github.com/octocat/Spoon-Knife.git` |
| Revision | `d0dd1f61b33d64e29d8bc1372a94ef6a2fee76a9` |
| Execution timeout | `30m` |
| Changes / Pull request | `Required` / `Optional` |
| Git mode / Workspace retention | `Agent` / `Never` |

Paste this in **Instructions**:

> The page looks zoomed out on phones. In index.html add a viewport meta tag with width=device-width and initial-scale=1. In styles.css cap #octocat and p at max-width: 100% to avoid horizontal scrolling. Preserve zoom and content. Do not commit or push. Wait for review.

## 3. Review, then submit once

Select **Review and validate**. Compare the namespace, commit, Agent, instructions and policy with the values above. A successful server dry run does not start work. Editing the form requires another validation.

Choose **Submit one request** once. If the outcome is uncertain, look for `mobile-viewport` under **Tasks** before trying again. Open the detail page and check **Request → UID** and the revision. If the phase stays at `Starting`, [check workspace startup](/v1.12/operations/troubleshooting/).

## 4. Review while it runs

In a terminal signed in to the same namespace, copy the UID from **Request** when prompted:

```sh
printf 'Task UID: '
read -r TASK_UID
: "${TASK_UID:?Copy the UID from Mission Control}"
autocodectl task status mobile-viewport -n "$WORKSPACE_NAMESPACE"
```

Match the UID, then [watch the edit, fetch the patch and complete or cancel](/v1.12/guides/review-changes/#3-wait-for-the-edit). Don’t complete before saving the patch. After completion, inspect **Verified Git result** when available. It records Git evidence, not the phone-width test.

Product v1.12.0, commit `348c649851c2daddeed1f0b3484e7d493c072152`.
