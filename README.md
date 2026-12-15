# Autocode documentation

Autocode runs coding agents in Kubernetes development environments on Eclipse Che or OpenShift Dev Spaces. Submit a Task against a Git commit, or open a persistent Workspace for interactive work.

- [What is Autocode?](https://docs.k8s-autocode.dev/v1.12/concepts/overview/)
- [Try a mobile layout fix locally](https://docs.k8s-autocode.dev/v1.12/getting-started/developer/)
- [Choose a local or shared deployment](https://docs.k8s-autocode.dev/v1.12/getting-started/deployments/)
- [Sign in](https://docs.k8s-autocode.dev/v1.12/getting-started/login/) and [review an agent's patch](https://docs.k8s-autocode.dev/v1.12/guides/review-changes/)
- [Prepare a cluster](https://docs.k8s-autocode.dev/v1.12/getting-started/administrator/)
- [Browse Kubernetes YAML examples](https://docs.k8s-autocode.dev/v1.12/guides/examples/)

This repository builds the public documentation with Fumadocs UI and Next.js. The default release is v1.12; v1.6 through v1.11 remain available separately. Reading the site requires no account.

## Develop and preview

Use the Node version in .nvmrc (Node 22 LTS) and npm.

```sh
npm ci
npm run dev
# Production checks and a static preview:
npm run typecheck
npm run lint
npm test
npm run build
npm run preview
```

The production artifact is `out/`. Preview serves only that artifact on port 3000, including local search. Deploy the directory unchanged; trailing-slash routes map to index.html. The root links and redirects to the current minor set in `lib/navigation.mjs`, with the same canonical URL.

## Content

Add plain Markdown under `content/<minor>/<group>/<slug>.md` with required plain-string YAML `title` and `description`. Keep published URLs stable. `lib/content.mjs` maps the existing directories to reader goals and controls reading order. An unlisted page appears with the rest of its directory. Use release-qualified, root-relative links and lowercase API kind slugs. Public YAML belongs in `public/examples/<minor>/`.

Separate [tutorials, how-to guides, explanation and reference](https://diataxis.fr/). Give a tutorial one outcome, one recommended path, prerequisites, observable results, failure recovery and safe cleanup. Link to advanced alternatives after the reader succeeds. Follow the [Kubernetes topic guide](https://kubernetes.io/docs/contribute/style/write-new-topic/) and [Google's guidance on procedures](https://developers.google.com/style/procedures). Use YAML for Kubernetes resources. Keep JSON only where a protocol, embedded file or tool actually requires it. Link each tutorial manifest to the matching download and regenerate the API pages with `python scripts/reference/reference.py generate` after changing examples.

For versions with a local cluster guide, the reference generator also writes `public/labs/<minor>/task-crd.yaml` from the reviewed Task schema. This definition is only for a disposable API validation lab. Do not copy installation manifests into the portal. Use labelled Markdown fences for syntax highlighting and include descriptive alt text for diagrams under `public/assets/diagrams/`.

Build emits per-page `index.md`, `llms.txt`, `llms-full.txt`, `sitemap.xml`, and a release-labelled `search-index.json`. Search is browser-local and constrained to the selected release. Switching release preserves the page if available, otherwise opens that release’s homepage. Archived releases are visibly labelled.

## Publication boundary

Never copy private source archives, credentials, internal hostnames, operational cluster details, or private repository links into this repository. Only reviewed human-authored documentation and explicitly approved release-derived references/examples may be published. Cite product release tags and commit SHAs, not private source URLs. Do not silently regenerate historical content from a newer release.

Before merging, follow the [validation and release procedure](MAINTAINERS.md), including the schema and static artifact checks. Review desktop/mobile and light/dark previews and search from a fresh browser session. GitHub Pages configuration and DNS/HTTPS administration are separate from the static build; do not commit credentials.
