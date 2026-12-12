import { versions } from "@/lib/content.mjs";
export default function NotFound() {
	return (
		<main id="nd-page" className="root-page">
			<h1>Page not found.</h1>
			<p>
				This page may belong to another release, or its address has changed.
			</p>
			{versions.map((v) => (
				<p key={v}>
					<a href={`/${v}/`}>Browse {v} documentation</a>
				</p>
			))}
		</main>
	);
}
