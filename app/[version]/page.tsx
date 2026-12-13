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
	const hasLessons = pages.some((page) => page.slug === "first-agent");
	return (
		<DocsPage toc={[]}>
			<DocsTitle>Run coding agents on Kubernetes</DocsTitle>
			<DocsDescription>
				Give OMP or Codex a Git repository and a task. Autocode runs the agent
				in its own checkout on Eclipse Che or OpenShift Dev Spaces. You can
				disconnect, come back and review the changes.
			</DocsDescription>
			<DocsBody>
				{version !== current && (
					<p className="version-note">
						You are reading {version}, an older release.{" "}
						<a href={`/${current}/`}>Read the current documentation</a>.
					</p>
				)}
				{hasLessons && (
					<p>
						<a href={`${root}getting-started/developer/`}>Run your first Task</a>
						{" · "}
						<a href={`${root}getting-started/developer/#try-the-check-locally`}>
							Try the Git check without a cluster
						</a>
					</p>
				)}
				<section className="walkthrough" aria-label="Example of a coding Task">
					<blockquote>
						“Add a regression test for February 29 and fix the date calculation.
						Leave the changes for review.”
					</blockquote>
					<ol>
						<li>
							<strong>You submit a Task.</strong> Choose an agent, a Git commit
							and instructions like these.
						</li>
						<li>
							<strong>Autocode starts the agent.</strong> It runs in a separate
							development environment on the cluster, not in your local
							repository.
						</li>
						<li>
							<strong>You review the work.</strong> Inspect the changes before
							manual completion or use a configured pull request workflow.
						</li>
					</ol>
				</section>
				<p>
					Want to work alongside the agent instead? A{" "}
					<a
						href={`${root}${hasLessons ? "getting-started/first-workspace" : "concepts/persistent-workspaces"}/`}
					>
						Workspace
					</a>{" "}
					keeps your checkout between sessions.{" "}
					<a href={`${root}concepts/overview/`}>How Autocode works</a>
				</p>
				<h2>Where to start</h2>
				<dl className="start-paths">
					<div>
						<dt>
							<a href={`${root}getting-started/developer/`}>
								I have a namespace
							</a>
						</dt>
						<dd>
							{hasLessons
								? "Try a Git check locally, then run it in an enrolled namespace with kubectl. No model account needed."
								: "Run your first Task with the developer examples for this release."}
						</dd>
					</div>
					{hasLessons && (
						<div>
							<dt>
								<a href={`${root}getting-started/first-agent/`}>
									I have model access
								</a>
							</dt>
							<dd>
								Ask a configured Codex agent to read a public repository and
								check how it finished.
							</dd>
						</div>
					)}
					<div>
						<dt>
							<a href={`${root}getting-started/administrator/`}>
								I run the cluster
							</a>
						</dt>
						<dd>
							Check platform requirements and release access, install Autocode
							and give a developer a namespace.
						</dd>
					</div>
				</dl>
				<h2>After your first run</h2>
				<ul>
					{hasLessons && (
						<li>
							<a href={`${root}guides/review-changes/`}>
								Bring an agent’s patch back to your laptop
							</a>{" "}
							with autocodectl.
						</li>
					)}
					<li>
						<a href={`${root}guides/overview/`}>
							Configure tools and integrations
						</a>{" "}
						for your own projects.
					</li>
					<li>
						<a href={`${root}operations/troubleshooting/`}>
							Find out why a Task is stuck
						</a>{" "}
						or failed.
					</li>
					<li>
						<a
							href={`${root}${hasLessons ? "guides/examples" : "api/autocodetask"}/`}
						>
							Browse YAML examples and API fields
						</a>{" "}
						for {version}.
					</li>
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
