import fs from "node:fs";
import path from "node:path";
import { readPages, versions, origin, current } from "../lib/content.mjs";
const pages = readPages();
function put(file, text) {
	const target = path.join("out", file);
	fs.mkdirSync(path.dirname(target), { recursive: true });
	fs.writeFileSync(target, text);
}
for (const p of pages) put(p.url + "index.md", p.raw);
put(
	"search-index.json",
	JSON.stringify(
		pages.map(({ title, description, body, url, version, section }) => ({
			section,
			title,
			description,
			body,
			url,
			version,
		})),
	),
);
put(
	"llms.txt",
	"# Autocode documentation\n\n> Release-specific documentation. Current stable: " +
		current +
		". Kubernetes API version is separate from product release.\n\n" +
		versions
			.map(
				(v) =>
					"## " +
					v +
					"\n\n" +
					pages
						.filter((p) => p.version === v)
						.map(
							(p) =>
								"- [" +
								p.title +
								"](" +
								origin +
								p.url +
								"index.md): " +
								p.description,
						)
						.join("\n"),
			)
			.join("\n\n") +
		"\n",
);
put(
	"llms-full.txt",
	"# Autocode documentation\n\n" +
		pages
			.map(
				(p) =>
					"## " +
					p.version +
					" — " +
					p.title +
					"\n\nSource: " +
					origin +
					p.url +
					"\n\n" +
					p.body,
			)
			.join("\n\n---\n\n"),
);
put(
	"sitemap.xml",
	'<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
		[...versions.map((v) => "/" + v + "/"), ...pages.map((p) => p.url)]
			.map((url) => "<url><loc>" + origin + url + "</loc></url>")
			.join("") +
		"</urlset>",
);
put(
	"robots.txt",
	"User-agent: *\nAllow: /\nSitemap: " + origin + "/sitemap.xml\n",
);
put(".nojekyll", "");
