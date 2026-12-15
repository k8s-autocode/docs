---
title: Install autocodectl
description: Install the terminal client on macOS or Linux and check which cluster and namespace it can reach.
---

`autocodectl` uses your [Kubernetes login](/v1.12/getting-started/login/). Use it to attach to a terminal, follow a Task, diagnose a failure or fetch a patch. You can [verify the installation with kubectl](/v1.12/operations/verify-installation/) without it.

## Choose a download

The Homebrew tap is public, but the release binaries are **private**. If you don't have read access to the release, ask your administrator for a v1.12.0 archive and its trusted checksum. You don't need a source checkout. Both distribution paths support macOS and Linux on Apple Silicon or other ARM64 machines (`arm64`) and Intel or AMD 64-bit machines (`amd64`).

## Install an archive

Run `uname -s` and `uname -m`. Select `darwin` for macOS or `linux` for Linux. Use `arm64` for `arm64` or `aarch64`, and `amd64` for `x86_64`.

For example, on an Apple Silicon Mac, put `autocodectl_v1.12.0_darwin_arm64.tar.gz` and the release's `SHA256SUMS` in a new directory. From that directory, run:

```sh
archive=autocodectl_v1.12.0_darwin_arm64.tar.gz
awk -v file="$archive" '$2 == file { print }' SHA256SUMS | shasum -a 256 -c -
```

On Linux, set `archive` to the matching filename and use `sha256sum -c -` in place of `shasum -a 256 -c -`. **Stop unless the exact archive reports `OK`.** Install only the verified binary. Check first that you won't replace a different installation.

```sh
mkdir -p "$HOME/.local/bin"
tar -xzf "$archive" -C "$HOME/.local/bin" autocodectl
export PATH="$HOME/.local/bin:$PATH"
```

Keep that directory on your shell's `PATH` for future sessions. Proceed to [check the installation](#check-the-installation).

## Install with Homebrew instead

Use this path only with an authorized GitHub account, Homebrew and GitHub CLI. Sign in with `gh auth login` and confirm your account has read access to the release assets. Run the entire block together with shell tracing **off**. It passes a temporary, host-scoped credential to Homebrew's downloader and removes the temporary files on exit.

```sh
(
  set -eu
  umask 077
  dir=$(mktemp -d)
  trap 'rm -rf -- "$dir"' EXIT
  printf 'machine api.github.com login x-access-token password ' > "$dir/netrc"
  gh auth token --hostname github.com >> "$dir/netrc"
  printf 'netrc-file = "%s/netrc"\nnetrc-optional\n' "$dir" > "$dir/curlrc"
  HOMEBREW_CURLRC="$dir/curlrc" brew install k8s-autocode/tap/autocodectl
)
```

Homebrew installs the tap's current release, which might be newer than this guide. For an upgrade, run `brew update` and replace `brew install` with `brew upgrade` in the block. If the private download fails, verify release access or use an administrator-provided archive. Don't share credentials or disable checksum checks.

## Check the installation

Install `kubectl` or `oc` for attachment, patch retrieval and Workspace refresh. The following example uses `kubectl`. Sign in to your cluster first. Replace `team-dev` with the namespace supplied by your administrator.

```sh
export WORKSPACE_NAMESPACE=team-dev
autocodectl --version
kubectl config current-context
autocodectl task list -n "$WORKSPACE_NAMESPACE"
autocodectl workspace list -n "$WORKSPACE_NAMESPACE"
```

Check for v1.12.0 and your intended context. Empty lists are fine. `Unauthorized` means you need to sign in again; for `Forbidden`, check the selected namespace and ask for the relevant list permission. The client uses your existing Kubernetes identity. It doesn't grant access or create sessions.

**Next:** [Attach to your first Workspace](/v1.12/getting-started/first-workspace/), [review a patch](/v1.12/guides/review-changes/) or [look up Task commands](/v1.12/operations/task-cli/).

Product v1.12.0, commit `348c649851c2daddeed1f0b3484e7d493c072152`.
