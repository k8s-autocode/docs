import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";
export const versions = fs
	.readdirSync(path.join(process.cwd(), "content"), { withFileTypes: true })
	.filter((entry) => entry.isDirectory() && /^v\d+\.\d+$/.test(entry.name))
	.map((entry) => entry.name)
	.sort((a, b) => {
		const x = a.slice(1).split(".").map(Number),
			y = b.slice(1).split(".").map(Number);
		return y[0] - x[0] || y[1] - x[1];
	});
export { current } from "./navigation.mjs";
export const origin = "https://docs.k8s-autocode.dev";
export const groups = {
	"getting-started": "Getting started",
	concepts: "Concepts",
	guides: "Guides",
	operations: "Operations",
	api: "API reference",
	architecture: "Architecture",
	contributing: "Contributing",
};
export function readPages(base = path.join(process.cwd(), "content")) {
	const pages = [];
	for (const version of versions)
		for (const group of Object.keys(groups)) {
			const dir = path.join(base, version, group);
			if (!fs.existsSync(dir)) continue;
			for (const file of fs
				.readdirSync(dir)
				.filter((f) => f.endsWith(".md"))
				.sort()) {
				const raw = fs.readFileSync(path.join(dir, file), "utf8");
				const { data, content } = matter(raw);
				if (
					typeof data.title !== "string" ||
					typeof data.description !== "string"
				)
					throw new Error(
						"Missing title/description: " + version + "/" + group + "/" + file,
					);
				const slug = file.slice(0, -3);
				pages.push({
					version,
					group,
					slug,
					title: data.title,
					description: data.description,
					body: content,
					raw,
					url: "/" + version + "/" + group + "/" + slug + "/",
				});
			}
		}
	return pages;
}
/** @returns {import('fumadocs-core/page-tree').Root} */
export function pageTree(version, pages) {
	return {
		name: "Documentation",
		children: Object.entries(groups).flatMap(([group, name]) => {
			const entries = pages.filter(
				(p) => p.version === version && p.group === group,
			);
			return entries.length
				? [
						{
							type: "folder",
							name,
							children: entries.map((p) => ({
								type: "page",
								name: p.title,
								url: p.url,
							})),
						},
					]
				: [];
		}),
	};
}
