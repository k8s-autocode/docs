# Documentation release maintenance

## Hosting and required configuration

Use GitHub Pages with **GitHub Actions** as the source, domain `docs.k8s-autocode.dev`, and enforced HTTPS. An administrator must configure the domain verification record and DNS CNAME to `k8s-autocode.github.io`, then verify the certificate. No DNS credentials belong in this repository. Configure the `github-pages` environment to permit deployments only from `main`; protect `main` with review and the Docs checks and Pages check. Pull requests never upload or deploy a Pages artifact.

Node is pinned by `.nvmrc`. Local checks: `npm ci`, `python -m pip install -r scripts/reference/requirements.txt`, `python scripts/reference/reference.py generate --check`, `python scripts/reference/reference.py validate`, `npm run typecheck`, `npm run lint`, `npm test`, `npm run build`, and `python scripts/site-check.py out`. Preview exported output with `python -m http.server --directory out 8080`.

## Safe release handoff

A product release exports contracts but does **not** deploy this site. Track the documentation handoff until the public root, version selector, search and `llms.txt` agree on the reviewed release. Compare the product tag with `schemas/<minor>/provenance.json` and the default in `lib/navigation.mjs`. If multiple minors are missing, import them in order using each minor's own tagged bundle. Finish reviewing one minor before copying its guides into the next. Keep unreleased commands out of older guides.

Human-authored pages and validated examples live here. Only approved schema contracts cross the source-to-public boundary. Never download source with a public-repository token, publish source archives, copy operational configuration, or embed source-repository URLs. Provenance is a product release tag plus exact commit SHA, not a private URL. Review remains mandatory even when automated scans pass.

1. A product release prepares a private `docs-review-bundle` artifact, which can also be regenerated offline by a maintainer from an exact product release tag. The exporter reads CRDs at the tag, not the live working tree. This job has read-only source access and **no public-repository credentials**. Failed exports have no effect on published docs. Artifacts expire after 14 days; rerun the exporter if necessary.
2. An authorized maintainer downloads the artifact locally. Extract its version directory beneath `incoming/<tag>/schemas/`. Review **every file** and provenance, and run `python scripts/site-check.py incoming/<tag> --scan-only`. The fixed allowlist is eight `autocode<kind>-v1alpha1.json` contracts plus `provenance.json`. A new API kind or version requires an explicitly reviewed allowlist change first. Never upload the original workflow logs or source tree.
3. Submit the sanitized `incoming/<tag>/` bundle through an ordinary public review. No automation retrieves private artifacts. Reviewers independently check the expected tag, SHA, schema hashes, examples and disclosure safety. This intentionally separates private access from public write permissions.
4. After the incoming bundle is approved and merged, dispatch **Prepare reviewed release PR** on `main`. For a new minor, choose `minor` and the existing `from_version` to snapshot. For a compatible patch, choose `patch` with no source version. Import copies human-authored pages/examples only for a new minor, regenerates API references, and records the exact bundle under immutable `snapshots/<tag>/`. Existing historical minors are never overwritten by a new minor. Patch updates require explicit dispatch and review; no blind overwrite.
5. The workflow opens a reviewable PR, not a deployment. Inspect all copied guides, version links and examples for changed release behavior; copying is not evidence that a guide is valid. The selector discovers new minor folders, but promoting a release to the default requires an explicit reviewed change to `current` in `lib/navigation.mjs` (drives root canonical/redirect and release labels). Confirm provenance and generated checks. Merge only after normal CI and human approval. A merge to `main` deploys a validated static artifact under the promotion policy below.

For automated PR creation, configure the protected `release-import` environment with required reviewers and secret `DOCS_PR_TOKEN`: a short-lived GitHub App installation token (or fine-grained token) scoped **only to this public repository**, with Contents and Pull requests write. It must not have source-repository access. Supply/refresh the short-lived token before dispatch. The ordinary `GITHUB_TOKEN` remains read-only. Using a separate token allows normal PR checks to run. No cross-repository App permission is necessary with this manual review boundary. Review automation changes and the dispatch inputs before authorizing the environment.

Fallback without the App: after approval, run `python scripts/import-release.py --tag <tag> --mode minor --from-version <previous-minor>` (or `--mode patch`) locally on a new branch, run all checks, and submit a normal reviewed PR using the maintainer's approved public identity. Do not copy any additional private files. Keep previously published URLs and older schemas intact.

### Release acceptance

- Compare the matching `autocodectl --version` and `autocodectl --help` with the CLI guide, Task operations and both quickstarts. Check binary distribution and authentication separately from the public tap.
- Review new fields, default changes, provider requirements and upgrade steps against the tagged contracts and release notes. Do not rewrite the versions cited in historical validation records. Check every new guide for its exact release SHA.
- After deployment, open the public root in a fresh browser, search for a new command, follow the versioned link, and switch to an older minor. If the guide did not exist then, the selector should open that minor's homepage. A successful schema export alone does not close the handoff.

## Corrections, withdrawal and rollback

Do not mutate an immutable `snapshots/<tag>/` record. A corrected product release uses a new patch tag and an intentional patch import; human documentation-only errata use a normal reviewed change without rewriting schema provenance. For a withdrawn release, retain historical URLs and add a visible warning plus the supported alternative. Do not silently replace its API definition with today's source.

To roll back a bad deployment, revert the offending docs merge in a reviewed PR and let `main` rebuild and deploy, or use the GitHub Pages environment to redeploy the last known-good successful deployment while preparing the revert. Never manually deploy an unverified PR artifact; only the checked promotion path below may reuse PR output. Verify the root canonical destination, both historical version homepages, API/example links, search, machine-readable routes and HTTPS after deployment. A deleted private artifact does not undo a public disclosure; revoke any exposed credentials and follow the organization's incident process.

## Validated static output promotion

Same-repository PR checks build once and retain the checked static output for seven days as an ordinary Actions artifact, not a Pages artifact. PR jobs have no Pages or deployment-token permissions. Fork PRs still receive fresh checks but cannot supply promotion artifacts.

On a push to `main`, the workflow looks up merged PRs associated with the pushed commit (including fast-forward merges). Reuse requires the same repository and main base, exact PR head, expected workflow path and PR event, latest run and its successful latest attempt/check job, and an unexpired uniquely named artifact. The downloaded ZIP must match GitHub's SHA-256 digest. Its recorded actual checkout commit must contain the PR head and have exactly the current main Git tree, including workflow and check scripts. Traversal, links, special files, duplicate paths and oversized archives are rejected before extraction. No artifact scripts execute.

The main checkout rechecks immutable snapshots against the push's previous SHA and scans all reused site output again before packaging it for Pages. Missing metadata, unavailable API/artifact, changed content, forks, expired artifacts or failed checks fall back to the existing full build and safety checks. Manual dispatch always builds fresh. A later unsuccessful or pending run is not bypassed in favor of an older success. Reuse is an optimization, not an alternate approval or deployment authority.

Local promotion edge checks: `python -m unittest discover -s scripts -p 'promote_site_test.py'`. Live GitHub provenance and Pages deployment require a reviewed workflow run; local tests do not publish.

## Scope of automated checks

Narrow exclusions cover the documented `/home/user` container path, the framework's generated `file:///` URL constructor, and the three shipped product service DNS names in installation examples. Arbitrary internal hostnames remain forbidden. Compressed gzip content is inspected; other opaque archive formats are rejected rather than silently skipped.

The static checker scans bytes in **all shipped files**, including JavaScript, JSON, CSS, SVG, fonts/image metadata and gzip contents, not only Markdown. It rejects private-source URLs, common credentials, authenticated URLs, local paths, private host suffixes and source maps. It checks local HTML links/assets/fragments, required older homepages, machine-readable pages and client assets without network calls. Standard URL schemes (including `mailto:` and embedded `data:` assets) are not treated as filesystem links. Public issue/example domains are not blanket-rejected. This is a conservative safety gate, not proof of sanitization or a substitute for human review; external link reachability and deployed browser behavior require release smoke review.

The source-side targeted gate requests documentation/changelog evidence for API/CLI changes and regenerates schemas independently, catching changed API fields whose committed CRDs were not regenerated. It deliberately does not require documentation for every implementation-only edit. Human review still owns behavioral drift outside those explicit public-contract paths.
