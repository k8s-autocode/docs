import { notFound } from "next/navigation";
import Markdown from "react-markdown";
import { highlight } from "fumadocs-core/highlight";
import remarkGfm from "remark-gfm";
import rehypeSlug from "rehype-slug";
import GithubSlugger from "github-slugger";
import {
	DocsPage,
	DocsTitle,
	DocsDescription,
	DocsBody,
} from "fumadocs-ui/layouts/docs/page";
import { readPages, current } from "@/lib/content.mjs";
import { CodeBlock } from "@/components/code-block";
type Params = { version: string; group: string; slug: string };

async function Snippet({ lang, source }: { lang: string; source: string }) {
	return await highlight(source, {
		lang: lang === "sh" ? "bash" : lang,
		structure: "inline",
		// Copy reads textContent, which would otherwise drop Shiki's <br> breaks.
		components: { br: () => "\n" },
		themes: { light: "github-light", dark: "github-dark" },
		defaultColor: "light-dark()",
	});
}
function get(p: Params) {
	return readPages([p.version]).find(
		(x) => x.group === p.group && x.slug === p.slug,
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
		// Nested API fields have their own index. Don't bury the sections
		// below hundreds of wrapped property paths in the page outline.
		if (page.group === "api" && title.split(".").length > 2) return [];
		return match[1].length > 1 ? [{ title, url, depth: match[1].length }] : [];
	});
	return (
		<DocsPage toc={toc} breadcrumb={{ enabled: false }}>
			<nav className="breadcrumbs" aria-label="Breadcrumb">
				<a href={"/" + page.version + "/"}>{page.version}</a>
				<span aria-hidden="true"> / </span>
				<span>{page.section}</span>
			</nav>
			<DocsTitle>{page.title}</DocsTitle>
			<DocsDescription>{page.description}</DocsDescription>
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
						code: ({ children, className }) => {
							const lang = className?.match(/\blanguage-([\w-]+)/)?.[1];
							if (!lang || lang === "text" || typeof children !== "string")
								return <code className={className}>{children}</code>;
							return (
								<code className={className}>
									<Snippet lang={lang} source={children} />
								</code>
							);
						},
					}}
				>
					{body}
				</Markdown>
			</DocsBody>
			<div className="page-tools">
				<a href="./index.md">View Markdown</a>
			</div>
		</DocsPage>
	);
}
