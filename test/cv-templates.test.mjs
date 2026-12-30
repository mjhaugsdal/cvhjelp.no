import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import { getClassicCvSections } from "../src/lib/classic-cv.ts";
import { cvTemplates, getTemplateRecommendation } from "../src/lib/cv-templates.ts";
import { newDocument } from "../src/lib/guided-cv.ts";

test("IT recommendations match whole words, not unrelated roles", () => {
  const document = newDocument();
  for (const role of ["Servitør", "Credit analyst"]) {
    document.content.targetRole = role;
    assert.equal(getTemplateRecommendation(document).templateId, "classic");
  }
  document.content.targetRole = "IT-konsulent";
  assert.equal(getTemplateRecommendation(document).templateId, "modern");
});

test("three selectable templates share the document content and recommend by role", async () => {
  assert.deepEqual(cvTemplates.map(({ id }) => id), ["classic", "modern", "academic"]);

  const document = newDocument();
  assert.equal(getTemplateRecommendation(document).templateId, "classic");
  document.content.targetRole = "Elektriker";
  assert.equal(getTemplateRecommendation(document).templateId, "modern");
  document.content.targetRole = "Forsker";
  assert.equal(getTemplateRecommendation(document).templateId, "academic");

  document.content.profile = "Erfaren fagperson.";
  document.content.experience = [{ id: "1", role: "Rådgiver", employer: "Eksempel" }];
  document.content.education = [{ id: "2", qualification: "Bachelor", institution: "Universitet" }];
  document.content.skills = [{ id: "3", name: "Samarbeid" }];
  document.content.languages = [{ id: "4", name: "Norsk" }];
  document.content.certificates = [{ id: "5", name: "Førstehjelp" }];
  document.content.courses = [{ id: "6", name: "Kurs" }];
  const sectionsByTemplate = cvTemplates.map(({ id }) => {
    document.presentation.templateId = id;
    return getClassicCvSections(document);
  });
  assert.deepEqual(sectionsByTemplate[1], sectionsByTemplate[0]);
  assert.deepEqual(sectionsByTemplate[2], sectionsByTemplate[0]);
  assert.deepEqual(sectionsByTemplate[0].map(({ title }) => title), [
    "Profil", "Arbeidserfaring", "Utdanning", "Ferdigheter", "Språk", "Sertifikater", "Kurs",
  ]);

  const preview = await readFile(new URL("../src/app/ny-cv/cv-preview.tsx", import.meta.url), "utf8");
  assert.match(preview, /getClassicCvSections\(document\)/);
  assert.match(preview, /cv-template-\$\{templateId\}/);
  assert.match(preview, /templateId === "modern" && personal\?\.photo/);
});

test("template choice is user-controlled and the preview is included in print output", async () => {
  const page = await readFile(new URL("../src/app/ny-cv/cv-editor.tsx", import.meta.url), "utf8");
  const styles = await readFile(new URL("../src/app/globals.css", import.meta.url), "utf8");

  assert.match(page, /name="cv-template"/);
  assert.match(page, /presentation: \{ \.\.\.current\.presentation, templateId: template\.id \}/);
  assert.match(page, /getTemplateRecommendation\(document\)/);
  assert.match(styles, /\.cv-template-modern \.cv-preview-header/);
  assert.match(styles, /\.cv-template-academic \.cv-preview-header/);
  assert.match(styles, /@media print/);
  assert.match(styles, /\.cv-preview-document\s*\{/);
});
