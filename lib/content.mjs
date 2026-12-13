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
// Reading order is independent of the published URLs. A directory entry
// picks up the remaining pages in that directory, including new releases.
const sections = {
	"Start here": [
		"concepts/overview",
		"getting-started/developer",
		"getting-started/first-agent",
		"getting-started/first-workspace",
		"getting-started/administrator",
		"getting-started",
	],
	"Tasks and workspaces": [
		"guides/install-cli",
		"guides/review-changes",
		"operations/task-cli",
		"operations/tasks",
		"concepts/persistent-workspaces",
		"operations/troubleshooting",
	],
	"Configure an agent": [
		"guides/overview",
		"guides/providers",
		"guides/runtime-authoring",
		"concepts/repository-devfiles",
		"concepts/artifacts-and-mcp",
		"guides/credential-sync",
		"guides",
	],
	"Run the platform": [
		"operations/overview",
		"operations/installation",
		"operations/operator-installation",
		"operations/security",
		"concepts/service-accounts",
		"operations/mission-control",
		"operations/optional-services",
		"operations/upgrades",
		"operations",
	],
	"How it works": [
		"concepts/resource-model",
		"concepts",
		"architecture/overview",
		"architecture",
	],
	"YAML and API reference": [
		"guides/examples",
		"api/autocodetask",
		"api/autocodeworkspace",
		"api/autocodeagent",
		"api/autocoderuntime",
		"api",
	],
	Contributing: ["contributing/overview", "contributing"],
};
const positions = new Map(
	Object.entries(sections)
		.flatMap(([section, paths]) => paths.map((key) => ({ section, key })))
		.map(({ section, key }, order) => [key, { section, order }]),
);
const directories = [...positions.keys()].filter((key) => !key.includes("/"));

export function readPages(selected = versions) {
	const base = path.join(process.cwd(), "content");
	const pages = [];
	for (const version of versions) {
		if (!selected.includes(version)) continue;
		const release = [];
		for (const group of directories) {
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
				const position =
					positions.get(`${group}/${slug}`) ?? positions.get(group);
				release.push({
					...position,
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
		pages.push(...release.sort((a, b) => a.order - b.order));
	}
	return pages;
}
/** @returns {import('fumadocs-core/page-tree').Root} */
export function pageTree(version, pages) {
	return {
		name: "Documentation",
		children: [
			{
				type: /** @type {const} */ ("page"),
				name: "Home",
				url: `/${version}`,
			},
			...Object.keys(sections).flatMap((name) => {
				const entries = pages.filter(
					(p) => p.version === version && p.section === name,
				);
				return entries.length
					? [
							{
								type: /** @type {const} */ ("folder"),
								defaultOpen: name === "Start here",
								name,
								children: entries.map((p) => ({
									type: /** @type {const} */ ("page"),
									name: p.title,
									// Fumadocs matches active folders against slashless paths.
									url: p.url.slice(0, -1),
								})),
							},
						]
					: [];
			}),
		],
	};
}
