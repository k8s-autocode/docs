export const current = "v1.12";
/** @param {string} pathname @param {string} version @param {string[]} urls */
export function versionTarget(pathname, version, urls) {
	const parts = pathname.split("/").filter(Boolean);
	parts[0] = version;
	const target = "/" + parts.join("/") + "/";
	return urls.includes(target) ? target : "/" + version + "/";
}
