import { notFound } from "next/navigation";
import Markdown from "react-markdown";
import remarkGfm from "remark-gfm";
import rehypeSlug from "rehype-slug";
import GithubSlugger from "github-slugger";
import {
	DocsPage,
	DocsTitle,
	DocsDescription,
	DocsBody,
} from "fumadocs-ui/layouts/docs/page";
import { readPages, current, groups } from "@/lib/content.mjs";
import { CodeBlock } from "@/components/code-block";
type Params = { version: string; group: string; slug: string };
function get(p: Params) {
	return readPages().find(
		(x) => x.version === p.version && x.group === p.group && x.slug === p.slug,
	);
}
export function generateStaticParams() {
	return readPages().map(({ version, group, slug }) => ({
		version,
		group,
		slug,
	}));
}
export const dynamicParams = false;
export async function generateMetadata({
	params,
}: {
	params: Promise<Params>;
}) {
	const page = get(await params);
	return page
		? {
				title: page.title,
				description: page.description,
				alternates: { canonical: page.url },
				openGraph: {
					title: page.title,
					description: page.description,
					url: page.url,
				},
			}
		: {};
}
export default async function Page({ params }: { params: Promise<Params> }) {
	const page = get(await params);
	if (!page) notFound();
	const body = page.body.trimStart().replace(/^# [^\n]+\n/, "");
	const slugger = new GithubSlugger();
	let fenced = false;
	const toc = body.split("\n").flatMap((line) => {
		if (/^\s*```/.test(line)) {
			fenced = !fenced;
			return [];
		}
		const match = !fenced && /^(#{1,6}) (.+)$/.exec(line);
		if (!match) return [];
		const title = match[2].replace(/[`*]/g, "");
		const url = "#" + slugger.slug(title);
		return match[1].length > 1 ? [{ title, url, depth: match[1].length }] : [];
	});
	return (
		<DocsPage toc={toc}>
			<nav className="breadcrumbs" aria-label="Breadcrumb">
				<a href={"/" + page.version + "/"}>{page.version}</a>
				<span aria-hidden="true"> / </span>
				<span>{groups[page.group as keyof typeof groups]}</span>
			</nav>
			<DocsTitle>{page.title}</DocsTitle>
			<DocsDescription>{page.description}</DocsDescription>
			<div className="page-tools">
				<span>
					{page.version}
					{page.version !== current ? " · Archived release" : ""}
				</span>
				<a href={page.url + "index.md"}>View Markdown ↗</a>
			</div>
			<DocsBody>
				{page.version !== current && (
					<p className="version-note">
						This is {page.version} documentation.{" "}
						<a href={"/" + current + "/"}>Current release: {current}</a>.
					</p>
				)}
				<Markdown
					remarkPlugins={[remarkGfm]}
					rehypePlugins={[rehypeSlug]}
					components={{
						pre: ({ children }) => <CodeBlock>{children}</CodeBlock>,
					}}
				>
					{body}
				</Markdown>
			</DocsBody>
		</DocsPage>
	);
}
