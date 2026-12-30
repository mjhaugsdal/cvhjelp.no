import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";

test("Pages workflow exports and deploys the configured artifact", async () => {
  const workflow = await readFile(new URL("../.github/workflows/pages.yml", import.meta.url), "utf8");
  assert.match(workflow, /NEXT_PUBLIC_GITHUB_PAGES: "true"/);
  assert.match(workflow, /PAGES_BASE_PATH: \$\{\{ steps\.pages\.outputs\.base_path \}\}/);
  assert.match(workflow, /actions\/upload-pages-artifact@/);
  assert.match(workflow, /path: \.\/out/);
  assert.match(workflow, /actions\/deploy-pages@/);
  assert.match(workflow, /pages: write/);
  assert.match(workflow, /id-token: write/);
});

test("deployment documentation describes both hosting options", async () => {
  const readme = await readFile(new URL("../README.md", import.meta.url), "utf8");
  assert.match(readme, /Deploy til GitHub Pages/);
  assert.match(readme, /Deploy til Vercel/);
  assert.match(readme, /ANTHROPIC_API_KEY/);
  assert.match(readme, /ANTHROPIC_MODEL/);
});
