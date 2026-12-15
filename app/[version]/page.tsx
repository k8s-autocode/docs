import {
	DocsPage,
	DocsTitle,
	DocsDescription,
	DocsBody,
} from "fumadocs-ui/layouts/docs/page";
import { readPages, versions, current } from "@/lib/content.mjs";

export function generateStaticParams() {
	return versions.map((version) => ({ version }));
}
export async function generateMetadata({
	params,
}: {
	params: Promise<{ version: string }>;
}) {
	const { version } = await params;
	return {
		title: `Autocode ${version} documentation`,
		alternates: { canonical: `/${version}/` },
	};
}
export default async function Page({
	params,
}: {
	params: Promise<{ version: string }>;
}) {
	const { version } = await params;
	const root = `/${version}/`;
	const pages = readPages([version]);
	const links = [
		["getting-started/developer", ""],
		["operations/local-cluster", "Set up a local cluster"],
		["getting-started/login", "Log in to Autocode"],
		["guides/review-changes", "Review an agent’s patch"],
		["getting-started/first-workspace", "Open a Workspace"],
		["getting-started/administrator", "Prepare a team cluster"],
	];
	return (
		<DocsPage toc={[]}>
			<DocsTitle>Autocode documentation</DocsTitle>
			<DocsDescription>
				Give a coding agent a Git commit and a request. Autocode runs it in a
				separate Kubernetes workspace so you can disconnect and review the
				changes later.
			</DocsDescription>
			<DocsBody>
				{version !== current && (
					<p className="version-note">
						You are reading {version}, an older release.{" "}
						<a href={`/${current}/`}>Read the current documentation</a>.
					</p>
				)}
				<dl className="start-paths">
					{links.map(([path, label]) => {
						const page = pages.find((p) => p.url === `${root}${path}/`);
						if (!page) return null;
						return (
							<div key={path}>
								<dt><a href={page.url}>{label || page.title}</a></dt>
								<dd>{page.description}</dd>
							</div>
						);
					})}
				</dl>
				<h2>How Autocode works</h2>
				<p>
					A <a href={`${root}concepts/overview/`}>Task</a> runs once. A{" "}
					<a href={`${root}concepts/persistent-workspaces/`}>Workspace</a> keeps
					your checkout between sessions. Both use Eclipse Che or OpenShift Dev Spaces.
				</p>
				<p>
					<a href={`${root}guides/providers/`}>Choose an agent</a>: OMP, Codex,
					OpenCode and Claude are examples. Your namespace determines what you can run.
				</p>
				<h2>Find a guide or reference</h2>
				<ul>
					{pages.some((p) => p.slug === "deployments") && (
						<>
							<li><a href={`${root}getting-started/deployments/`}>Compare deployment options</a></li>
							<li><a href={`${root}guides/integrations/`}>Connect GitHub, Alertmanager and model access</a></li>
							<li><a href={`${root}guides/examples/`}>Download YAML examples</a></li>
						</>
					)}
					<li><a href={`${root}operations/troubleshooting/`}>Troubleshoot a Task or Workspace</a></li>
					<li><a href={`${root}api/autocodetask/`}>Look up Task API fields</a></li>
				</ul>
				<p className="machine-links">
					<a href="https://k8s-autocode.dev">Product site</a> ·{" "}
					<a href="https://github.com/k8s-autocode/docs">Docs on GitHub</a> ·{" "}
					<a href="/llms.txt">AI-readable index</a> ·{" "}
					<a href="/llms-full.txt">Complete Markdown</a>
				</p>
			</DocsBody>
		</DocsPage>
	);
}
