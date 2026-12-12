import {
	DocsPage,
	DocsTitle,
	DocsDescription,
	DocsBody,
} from "fumadocs-ui/layouts/docs/page";
import { readPages, versions, current, groups } from "@/lib/content.mjs";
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
		title: version + " documentation",
		alternates: { canonical: "/" + version + "/" },
	};
}
export default async function Page({
	params,
}: {
	params: Promise<{ version: string }>;
}) {
	const { version } = await params;
	const pages = readPages().filter((p) => p.version === version);
	return (
		<DocsPage toc={[]}>
			<DocsTitle>Build with Autocode.</DocsTitle>
			<DocsDescription>
				Declarative coding tasks and persistent workspaces for Kubernetes.
				Documentation for {version}.
			</DocsDescription>
			<DocsBody>
				{version !== current && (
					<p className="version-note">
						You are reading an older release.{" "}
						<a href={"/" + current + "/"}>Read current documentation</a>.
					</p>
				)}
				<div className="start-paths">
					<a href={"/" + version + "/getting-started/developer/"}>
						<strong>
							Run your first task <span aria-hidden="true">→</span>
						</strong>
						<span>Developer quickstart</span>
					</a>
					<a href={"/" + version + "/getting-started/administrator/"}>
						<strong>
							Prepare your platform <span aria-hidden="true">→</span>
						</strong>
						<span>Administrator quickstart</span>
					</a>
				</div>
				<h2>Explore the documentation</h2>
				<div className="explore">
					{Object.entries(groups).map(([group, label]) => {
						const entries = pages.filter((p) => p.group === group);
						return (
							entries.length > 0 && (
								<section key={group}>
									<h3>{label}</h3>
									<ul>
										{entries.map((p) => (
											<li key={p.url}>
												<a href={p.url}>{p.title}</a>
											</li>
										))}
									</ul>
								</section>
							)
						);
					})}
				</div>
				<p className="machine-links">
					<a href="/llms.txt">AI-readable index</a> ·{" "}
					<a href="/llms-full.txt">Complete Markdown</a>
				</p>
			</DocsBody>
		</DocsPage>
	);
}
