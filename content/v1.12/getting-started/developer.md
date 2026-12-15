---
title: Try a fix on your laptop
description: Fix a page that looks tiny on phones, then save a patch. No cluster, login or model account needed.
---

You’re reviewing a bug report: **“The page opens zoomed out on my phone.”** You’ll reproduce it in a small public project, make the smallest fix and save a patch. Then you’ll see how to delegate the same change to an agent.

This is a local rehearsal, not an Autocode installation. Want Kubernetes on your laptop instead? [Start with Podman Desktop and kind](/v1.12/operations/local-cluster/).

## 1. Reproduce the problem

Use Git and a POSIX shell in a new directory. You need internet access to clone the sample. No packages from the repository need to be installed.

```sh
git clone https://github.com/octocat/Spoon-Knife.git autocode-sample
cd autocode-sample
git switch --detach d0dd1f61b33d64e29d8bc1372a94ef6a2fee76a9
```

Open `index.html` in a browser. In developer tools, enable phone emulation at **375 px** and reload. In the console, enter `document.documentElement.clientWidth`. A browser using a wide desktop layout reports a value larger than 375. In [the original HTML](https://github.com/octocat/Spoon-Knife/blob/d0dd1f61b33d64e29d8bc1372a94ef6a2fee76a9/index.html), the head has no viewport declaration.

## 2. Fit the page to the phone

Add this line inside `<head>` immediately before `<title>` in `index.html`. Save the file. Leave zoom enabled.

```html
  <meta name="viewport" content="width=device-width, initial-scale=1">
```

Reload in the same phone view. The layout width should now be 375. But try scrolling sideways: the image and paragraph still have fixed widths of 384 and 400 pixels. At the end of `styles.css`, add:

```css
#octocat, p {
  max-width: 100%;
}
```

Reload and enter `document.documentElement.scrollWidth` in the console. Both widths should now be 375. If not, make sure the browser loaded the edited stylesheet and the page has only one viewport declaration.

## 3. Review the patch

```sh
git diff --check
git diff --stat
git diff -- index.html styles.css
git diff -- index.html styles.css > ../mobile-local.patch
```

Expect a silent first command and changes only in `index.html` and `styles.css`. If whole files changed, check your editor’s line endings. The patch is outside the checkout so it won’t become part of the change. Nothing was pushed.

## 4. Turn the bug report into a Task

Save [mobile-task.yaml](/examples/v1.12/mobile-task.yaml) **beside** `autocode-sample`. It pins the original commit, not the file you just edited.

```yaml
apiVersion: autocode.k8s-autocode.dev/v1alpha1
kind: AutocodeTask
metadata:
  name: mobile-viewport
spec:
  agentRef: omp-coder
  source:
    repository: https://github.com/octocat/Spoon-Knife.git
    revision: d0dd1f61b33d64e29d8bc1372a94ef6a2fee76a9
  instructions: >-
    The page looks zoomed out on phones. In index.html add a viewport
    meta tag with width=device-width and initial-scale=1. In styles.css
    cap #octocat and p at max-width: 100% to avoid horizontal scrolling.
    Preserve zoom and content. Do not commit or push. Wait for review.
  timeout: 30m
  workspaceRetention: Never
  completionPolicy:
    changes: Required
    pullRequest: Optional
    gitMode: Agent
```

`agentRef` names a reusable configuration. This one waits for your review. `changes: Required` makes an empty result fail, but it can’t tell whether the page works. That’s what your phone-width check is for.

## Choose the next step

- **Stay local:** [Check this Task on kind](/v1.12/operations/local-cluster/). Test API admission with the public schema, without downloading Autocode images.
- **Run the agent:** [Log in](/v1.12/getting-started/login/), then [retrieve and compare the agent’s patch](/v1.12/guides/review-changes/). That is the first step that uses a model.
- **Deciding what to request?** [Compare deployment options](/v1.12/getting-started/deployments/).

Keep the clone for the comparison. Otherwise, discard only your new sample directory, YAML and patch once you no longer need them.

Product v1.12.0, commit `348c649851c2daddeed1f0b3484e7d493c072152`.
