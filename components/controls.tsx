"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { current, versionTarget } from "@/lib/navigation.mjs";
type Entry = {
	section: string;
	title: string;
	description: string;
	body: string;
	url: string;
	version: string;
};
let index: Promise<Entry[]> | undefined;
export function PortalControls({
	version,
	versions,
	urls,
}: {
	version: string;
	versions: string[];
	urls: string[];
}) {
	const pathname = usePathname();
	const [open, setOpen] = useState(false);
	const [query, setQuery] = useState("");
	const [entries, setEntries] = useState<Entry[]>([]);
	const [error, setError] = useState(false);
	const dialog = useRef<HTMLDialogElement>(null);
	const input = useRef<HTMLInputElement>(null);
	useEffect(() => {
		const key = (e: KeyboardEvent) => {
			if ((e.metaKey || e.ctrlKey) && e.key === "k") {
				e.preventDefault();
				setOpen((v) => !v);
			}
		};
		document.addEventListener("keydown", key);
		return () => document.removeEventListener("keydown", key);
	}, []);
	useEffect(() => {
		if (!open) {
			dialog.current?.close();
			return;
		}
		dialog.current?.showModal();
		input.current?.focus();
		setError(false);
		index ??= fetch("/search-index.json").then((r) => {
			if (!r.ok) throw Error();
			return r.json();
		});
		index.then(setEntries).catch(() => {
			index = undefined;
			setError(true);
		});
	}, [open]);
	const searchable = useMemo(
		() =>
			entries
				.filter((p) => p.version === version)
				.map((page) => ({
					page,
					text: (
						page.title +
						" " +
						page.description +
						" " +
						page.body
					).toLowerCase(),
					title: page.title.toLowerCase(),
				})),
		[entries, version],
	);
	const term = query.toLowerCase().trim();
	const words = term.split(/\s+/);
	const results = term
		? searchable
				.filter((p) => words.every((word) => p.text.includes(word)))
				.sort(
					(a, b) =>
						Number(b.title === term) - Number(a.title === term) ||
						Number(b.title.includes(term)) - Number(a.title.includes(term)) ||
						Number(b.text.includes(term)) - Number(a.text.includes(term)),
				)
				.slice(0, 20)
				.map((p) => p.page)
		: [];
	return (
		<div className="portal-controls">
			<label className="version-select">
				<span className="sr-only">Documentation version</span>
				<select
					value={version}
					onChange={(e) =>
						location.assign(versionTarget(pathname, e.target.value, urls))
					}
				>
					{versions.map((v) => (
						<option key={v} value={v}>
							{v}
							{v === current ? " · Current" : " · Archived"}
						</option>
					))}
				</select>
			</label>
			<button
				className="search-trigger"
				type="button"
				onClick={() => setOpen(true)}
			>
				Search docs <kbd>⌘ K</kbd>
			</button>
			<dialog
				ref={dialog}
				onCancel={() => setOpen(false)}
				onKeyDown={(e) => {
					if (e.key === "Enter" && e.target === input.current && results[0]) {
						location.assign(results[0].url);
					}
				}}
				onClick={(e) => {
					if (e.target === dialog.current) setOpen(false);
				}}
				className="search-dialog"
				aria-label={"Search " + version + " documentation"}
			>
				<div className="search-head">
					<input
						ref={input}
						value={query}
						onChange={(e) => setQuery(e.target.value)}
						placeholder={"Search " + version + " documentation…"}
						aria-label="Search query"
					/>
					<button
						type="button"
						onClick={() => setOpen(false)}
						aria-label="Close search"
					>
						Esc
					</button>
				</div>
				<div className="search-results" aria-live="polite">
					{error ? (
						<p>
							Search could not load. Close and reopen to retry, or browse the
							sidebar.
						</p>
					) : !entries.length ? (
						<p>Loading search…</p>
					) : !query.trim() ? (
						<p>Search this release’s guides, concepts and API reference.</p>
					) : !results.length ? (
						<p>
							No results for “{query}”. Try a resource kind or a shorter phrase.
						</p>
					) : (
						<ul>
							{results.map((p) => (
								<li key={p.url}>
									<a href={p.url}>
										<strong>{p.title}</strong>
										<span>{p.description}</span>
										<small>
											{p.version} · {p.section}
										</small>
									</a>
								</li>
							))}
						</ul>
					)}
				</div>
				<footer>Local search · {version} only · No account required</footer>
			</dialog>
		</div>
	);
}
