---
title: "Security and tenancy"
description: "Review administrator authority, code execution, credentials and result boundaries before enabling work."
---

## Assign authority deliberately

Administrator-owned enrollment admission policy, platform RBAC and namespace readiness gate execution. The privileged namespace controller creates technical scaffolding separately from the workload controller. Namespace write access alone must not grant enrollment. Protect policy edits, administrator-group impersonation and bootstrap credentials.

Exactly one declared user and no groups can bind a namespace to that real Che identity. Multiple users, groups or no users are shared/headless: no synthetic owner and no validated shared Che browser editor. Human attach uses the caller's Kubernetes authority; a selected ServiceAccount does not authorize a person. See [ServiceAccounts](/v1.10/concepts/service-accounts/).

Runtime/Environment/Agent and artifact write access is code-execution authority. Repository devfiles and hooks are executable input, not passive configuration. Keep restricted DWO overrides and the companion Deployment/Pod admission gates enabled before native bootstrap. Do not grant privileged execution to satisfy a nested agent sandbox.

## Credential delivery is disclosure to code

Keep credentials out of instructions, parameters, literal environment values, generated manifests, Git and status. Provision private Secret mounts before launch. Shared/headless namespaces reject blanket Secret automounts. Artifact/MCP Secret delivery requires the explicit materialization label but label checks are application policy, not Kubernetes RBAC subscope. Namespace administrators and anyone with broad Secret permissions are trusted.

Terminal output may contain secrets even when control characters are stripped. Do not publish unredacted status URLs, terminal transcripts, kubeconfigs or platform objects. Runtime-event capabilities are scoped to one launch and never materializable. The MCP client credential, server bridge capability, helper capability and GitHub credentials have separate audiences.

Credential sync is optional and explicitly shares a provider account among approved workloads. A Pod-bound token does not isolate a container or identify a human. Final-Pod mount rejection cannot undo exposure already introduced by administrator-controlled automounts. Do not enable it for mutually untrusted tenants.

## Result assurance and incident response

Succeeded means declared completion and result policy passed, not independent code correctness, test success or review. Trusted completion keeps Git credentials/helper capability outside workspace code; it does not make the code trustworthy. Quiesce sessions before inspecting/publishing results. Failed or uncertain completion may still have pushed remote changes.

To revoke access, stop affected execution, remove authorization and revoke the credential at its provider; deleting a Pod alone does not revoke a delivered login. Preserve restricted evidence privately. Report vulnerabilities through the operator/vendor's private security channel rather than a public issue containing tokens or exploit details. Review storage snapshots/backups and encryption at rest separately from Task cleanup.

## Release scope

Product v1.10.0, commit `f62cf1c47dd354464af2e71d715e97d068bab3fb`. Implementation and recorded validation are distinct; a procedure is not a claim that it was executed on every platform.
