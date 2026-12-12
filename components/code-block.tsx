"use client";
import { useRef, useState } from "react";
export function CodeBlock({ children }: { children: React.ReactNode }) {
	const ref = useRef<HTMLPreElement>(null);
	const [status, setStatus] = useState("Copy");
	return (
		<div className="code-block">
			<button
				type="button"
				onClick={async () => {
					try {
						await navigator.clipboard.writeText(ref.current?.textContent ?? "");
						setStatus("Copied");
					} catch {
						setStatus("Select code to copy");
					}
				}}
				aria-live="polite"
			>
				{status}
			</button>
			<pre ref={ref}>{children}</pre>
		</div>
	);
}
