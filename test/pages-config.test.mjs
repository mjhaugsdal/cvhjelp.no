import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { test } from "node:test";

function readConfig(env) {
  const output = execFileSync(
    process.execPath,
    ["--import", "tsx", "--input-type=module", "-e",
      'import config from "./next.config.ts"; console.log(JSON.stringify(config.default ?? config));'],
    { cwd: new URL("..", import.meta.url), env: { ...process.env, ...env } },
  );
  return JSON.parse(output);
}

test("legacy Pages environment variables do not enable static export", () => {
  const config = readConfig({ GITHUB_PAGES: "true", PAGES_BASE_PATH: "/cvhjelp.no" });
  assert.equal(config.output, undefined);
  assert.equal(config.basePath, undefined);
  assert.equal(config.trailingSlash, undefined);
  assert.equal(config.cacheComponents, true);
  assert.equal(config.partialPrefetching, true);
});

test("ordinary builds retain the Next.js defaults", () => {
  const config = readConfig({ GITHUB_PAGES: "", PAGES_BASE_PATH: "/cvhjelp.no" });
  assert.equal(config.output, undefined);
  assert.equal(config.basePath, undefined);
  assert.equal(config.trailingSlash, undefined);
  assert.equal(config.cacheComponents, true);
  assert.equal(config.partialPrefetching, true);
});
