import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";

test("Pages deployment retries visibility failures without re-uploading", async () => {
  const workflow = await readFile(new URL("../.github/workflows/pages.yml", import.meta.url), "utf8");
  assert.equal((workflow.match(/uses: actions\/upload-pages-artifact@v3/g) ?? []).length, 1);
  assert.equal((workflow.match(/github-pages-\$\{\{ github\.run_attempt \}\}/g) ?? []).length, 4);
  assert.match(workflow, /id: deployment\n        continue-on-error: true/);
  assert.match(workflow, /run: sleep 10\n        if: steps\.deployment\.outcome == 'failure'/);
  assert.match(workflow, /id: retry_deployment\n        if: steps\.deployment\.outcome == 'failure'\n        continue-on-error: true/);
  assert.match(workflow, /run: sleep 60\n        if: steps\.retry_deployment\.outcome == 'failure'/);
  assert.match(workflow, /id: final_deployment\n        if: steps\.retry_deployment\.outcome == 'failure'\n        with:/);
  assert.match(workflow, /steps\.deployment\.outputs\.page_url \|\| steps\.retry_deployment\.outputs\.page_url \|\| steps\.final_deployment\.outputs\.page_url/);
});
