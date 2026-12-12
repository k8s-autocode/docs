import type { Metadata } from "next";
import { current, versions } from "@/lib/content.mjs";
export const metadata: Metadata = {
	alternates: { canonical: `/${current}/` },
	title: "Autocode documentation",
};
export default function Page() {
	return (
		<main id="nd-page" className="root-page">
			<meta httpEquiv="refresh" content={`0;url=/${current}/`} />
			<h1>Autocode documentation</h1>
			<p>
				<a href={`/${current}/`}>Continue to {current} documentation</a>
			</p>
			{versions
				.filter((v) => v !== current)
				.map((v) => (
					<p key={v}>
						<a href={`/${v}/`}>Browse {v}</a>
					</p>
				))}
		</main>
	);
}
