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
		"getting-started/developer",
		"getting-started/deployments",
		"operations/local-cluster",
		"getting-started/login",
		"guides/review-changes",
		"getting-started/first-workspace",
		"getting-started",
	],
	"How-to guides": [
		"guides/overview",
		"guides/install-cli",
		"getting-started/first-agent",
		"guides/dashboard",
		"guides/providers",
		"guides/credential-sync",
		"operations/troubleshooting",
		"guides",
	],
	Integrations: [
		"guides/integrations",
		"guides/github-webhooks",
		"guides/alertmanager",
		"guides/github-identity",
		"guides/omp-gateway",
		"guides/mcp",
	],
	"Install and operate": [
		"getting-started/administrator",
		"operations/installation",
		"operations/operator-installation",
		"operations/verify-installation",
		"operations/overview",
		"operations/mission-control",
		"operations/optional-services",
		"operations/security",
		"operations/upgrades",
		"operations",
	],
	"How it works": [
		"concepts/overview",
		"architecture/overview",
		"concepts/resource-model",
		"concepts/persistent-workspaces",
		"concepts/repository-devfiles",
		"concepts/artifacts-and-mcp",
		"concepts/service-accounts",
		"concepts",
	],
	"CLI and YAML reference": [
		"getting-started/glossary",
		"operations/task-cli",
		"operations/tasks",
		"guides/runtime-authoring",
		"concepts/runtime-events",
		"guides/examples",
	],
	"Kubernetes API": [
		"api/autocodetask",
		"api/autocodeworkspace",
		"api/autocodeagent",
		"api/autocoderuntime",
		"api",
	],
	"Contributing and decisions": ["contributing/overview", "contributing", "architecture"],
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
