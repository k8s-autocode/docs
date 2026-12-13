import type { Metadata } from "next";
import { RootProvider } from "fumadocs-ui/provider/next";
import "./global.css";
export const metadata: Metadata = {
	metadataBase: new URL("https://docs.k8s-autocode.dev"),
	title: { default: "Autocode documentation", template: "%s · Autocode docs" },
	description:
		"Run coding agents in Kubernetes with Eclipse Che or OpenShift Dev Spaces. Start with a Git check, run an agent and review its changes.",
	icons: { icon: "/assets/brand/mark.svg" },
	openGraph: {
		type: "website",
		siteName: "Autocode documentation",
		images: [{ url: "/og.svg", width: 1200, height: 630 }],
	},
	twitter: { card: "summary_large_image" },
};
export default function Layout({ children }: { children: React.ReactNode }) {
	return (
		<html lang="en" suppressHydrationWarning>
			<body className="flex min-h-screen flex-col">
				<RootProvider search={{ enabled: false }}>
					{children}
				</RootProvider>
			</body>
		</html>
	);
}
