import { test } from "node:test";
import assert from "node:assert/strict";
import { versionTarget } from "../lib/navigation.mjs";
test("version switch preserves a page only when the target release publishes it", () => {
	assert.equal(
		versionTarget("/v1.7/guides/tasks/", "v1.6", ["/v1.6/guides/tasks/"]),
		"/v1.6/guides/tasks/",
	);
	assert.equal(
		versionTarget("/v1.7/guides/new-feature/", "v1.6", []),
		"/v1.6/",
	);
	assert.equal(versionTarget("/v1.7/", "v1.6", []), "/v1.6/");
});
