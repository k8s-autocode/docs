---
title: "Development and contribution workflow"
description: "Contribute reviewed documentation and implementation changes with accurate evidence and no confidential data."
---

## Public documentation and implementation ownership

Human-authored public pages and user-facing YAML examples belong to the documentation repository. Do not keep a second independently edited long-form guide in the controller tree. The website consumes the versioned content; API Go definitions, comments, generated CRDs, manifests and behavioral tests remain implementation sources of truth. Published reference pages are generated from the matching release inputs.

Documentation contribution does not require access to the controller's access-controlled source repository, a cluster, model credentials or private registries. If working on controller implementation, obtain authorized source access separately; source-local build commands below assume that authorized checkout, not a public clone URL. Provider image/registry work belongs to the provider project; Autocode tests generic injection and orchestration.

## Match a release

Use one product tag and SHA for provenance. This page's footer identifies the snapshot. Never populate v1.6 pages from v1.7 code, infer publication from a version file, or report a fixture as installed Che evidence. An API change needs updated source annotations, generated artifacts, affected callers/examples and compatibility review together.

For an authorized implementation checkout, inspect that tag's Makefile/tool pins, then use its existing generation and focused behavioral targets. Source commands include make generate, make manifests and make verify-generated. Never hand-edit generated CRDs or deepcopy output. Formatting, race/security analysis, envtest and container checks have distinct scopes; a missing tool/download is not a pass. Native CLI changes have focused make autocodectl and make test-autocodectl targets.

For docs, validate frontmatter, release-specific links, code fences, example schemas and navigation; check public disclosure safety before publication. Use root-relative /v1.11/ links and matching /examples/v1.11/ assets. A description should explain the user outcome; do not duplicate API field definitions by hand.

## Behavior and security review

Keep provider flags in Runtime declarations and task data as literal argv. Preserve UID ownership checks, launch-before-exec checkpoints, no blind replay, bounded status and Secret redaction. Include a focused regression for a consumer-visible failure; do not add tests that merely assert implementation wiring. Platform or model claims require actual versioned evidence, not successful compilation.

Run live tests only in an explicitly disposable authorized scope. Native-DWO tests require actual installed DWO clone/merge/Pod behavior; the lightweight Kind platform fixture deliberately substitutes those parts. Never run either against a user's normal kubeconfig by accident. Credential-related tests use synthetic bytes and suppress payload output. See [credential-sync validation](/v1.11/operations/credential-sync-validation/) for the installed-platform boundary and pending gates.

## Review and publication

Search for existing work; propose one focused change and report expected versus observed behavior with a sanitized reproduction. Follow the destination repository's contribution, security and legitimate DCO attribution rules. Do not expose private source links, account identifiers, hosts, credentials or raw transcripts. Publication and maintainer approval are separate from preparing a patch; never claim an unexecuted check or unreviewed compatibility guarantee.

Use a short decision record for cross-cutting identity, API, lifecycle or security changes: context, decision, alternatives, consequences, compatibility and exercised proof. Historical PoC/manual-provider setup is archival evidence, never the active installation path.

## Validation records

[Platform evidence](/v1.11/operations/platforms/) is the public summary of release implementation versus recorded live/fixture coverage. It explicitly preserves pending Che/Dev Spaces, native CLI, provider sandbox and OAuth gates rather than generalizing older successful runs.

## Release scope

Product v1.11.0, commit `ab222644ea4f6f92e0294423cd51036deac3cb02`. Implementation and recorded validation are distinct; a procedure is not a claim that it was executed on every platform.
