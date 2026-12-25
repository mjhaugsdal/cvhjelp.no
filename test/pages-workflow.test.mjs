import assert from "node:assert/strict";
import { access, readFile } from "node:fs/promises";
import { test } from "node:test";

test("deployment uses a server-capable host rather than GitHub Pages", async () => {
  await assert.rejects(
    access(new URL("../.github/workflows/pages.yml", import.meta.url)),
    { code: "ENOENT" },
  );
  const readme = await readFile(new URL("../README.md", import.meta.url), "utf8");
  assert.match(readme, /Deploy til Vercel/);
  assert.match(readme, /ANTHROPIC_API_KEY/);
  assert.match(readme, /ANTHROPIC_MODEL/);
});
