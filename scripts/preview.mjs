import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import path from "node:path";
const root = path.resolve("out");
const types = {
	".html": "text/html; charset=utf-8",
	".css": "text/css",
	".js": "text/javascript",
	".json": "application/json",
	".txt": "text/plain; charset=utf-8",
	".md": "text/markdown; charset=utf-8",
	".svg": "image/svg+xml",
	".yaml": "text/yaml; charset=utf-8",
	".woff2": "font/woff2",
	".png": "image/png",
	".ico": "image/x-icon",
};
createServer(async (req, res) => {
	try {
		const url = new URL(req.url, "http://localhost");
		let file = path.resolve(root, "." + decodeURIComponent(url.pathname));
		if (file !== root && !file.startsWith(root + path.sep)) {
			res.writeHead(403);
			res.end();
			return;
		}
		if ((await stat(file)).isDirectory()) file = path.join(file, "index.html");
		const body = await readFile(file);
		res.writeHead(200, {
			"Content-Type": types[path.extname(file)] ?? "application/octet-stream",
			"Cache-Control": "no-store",
		});
		res.end(req.method === "HEAD" ? undefined : body);
	} catch (error) {
		if (
			error.code !== "ENOENT" &&
			error.code !== "ENOTDIR" &&
			!(error instanceof URIError)
		) {
			console.error(error);
			res.writeHead(500);
			res.end("Preview server error");
			return;
		}
		res.writeHead(404, { "Content-Type": "text/html; charset=utf-8" });
		res.end(await readFile(path.join(root, "404.html")));
	}
}).listen(3000, () =>
	console.log("Static documentation preview: http://localhost:3000"),
);
