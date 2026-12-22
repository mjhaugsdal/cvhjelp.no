import assert from "node:assert/strict";
import { test } from "node:test";
import { CVDocumentSchema } from "../src/lib/cv-document.ts";
import { pdfDemoDocument } from "../src/lib/pdf-demo.ts";

test("the PDF demo uses valid synthetic Norwegian CV data", () => {
  const parsed = CVDocumentSchema.parse(pdfDemoDocument);

  assert.equal(parsed.content.personalDetails.fullName, "Sofie Ås");
  assert.match(parsed.content.profile, /bærekraftige/);
  assert.ok(parsed.content.experience.length > 1);
  assert.equal(parsed.presentation.templateId, "classic");
});
