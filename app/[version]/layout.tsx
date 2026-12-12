import { DocsLayout } from "fumadocs-ui/layouts/docs";
import { notFound } from "next/navigation";
import { pageTree, readPages, versions } from "@/lib/content.mjs";
import { PortalControls } from "@/components/controls";
export default async function Layout({
	children,
	params,
}: {
	children: React.ReactNode;
	params: Promise<{ version: string }>;
}) {
	const { version } = await params;
	if (!versions.includes(version)) notFound();
	const pages = readPages();
	return (
		<DocsLayout
			tree={pageTree(version, pages)}
			nav={{
				url: "/" + version + "/",
				title: (
					<span className="brand">
						<img
							className="logo-light"
							src="/assets/brand/lockup.svg"
							alt="Autocode"
						/>
						<img
							className="logo-dark"
							src="/assets/brand/lockup-light.svg"
							alt="Autocode"
						/>
						<span>Docs</span>
					</span>
				),
			}}
			sidebar={{
				banner: (
					<PortalControls
						version={version}
						versions={versions}
						urls={pages.map((p) => p.url)}
					/>
				),
			}}
			links={[
				{ text: "Product", url: "https://k8s-autocode.dev", external: true },
				{
					text: "GitHub",
					url: "https://github.com/k8s-autocode/docs",
					external: true,
				},
			]}
		>
			{children}
		</DocsLayout>
	);
}
