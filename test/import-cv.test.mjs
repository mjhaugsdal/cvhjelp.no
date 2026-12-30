import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import { normalizeImportedCv } from "../src/lib/import-cv.ts";
import { createAISuggestionsInput } from "../src/lib/ai-review.ts";
import { getSummarySections, prepareDocument, validateStep } from "../src/lib/guided-cv.ts";
import { CVDocumentSchema } from "../src/lib/cv-document.ts";

test("normalizes recognizable sections without inventing missing fields", () => {
  const document = normalizeImportedCv(
    "Ada Nordmann\r\nada@example.no\r\nPROFIL:\r\nBygger prototyper.\r\nArbeidserfaring\r\nDesigner hos Eksempel AS\r\n2019–2022\r\nUtdanning\r\nBachelor\r\nFerdigheter\r\n• Figma\r\n* Samarbeid",
  );
  assert.equal(document.content.profile, "Bygger prototyper.");
  assert.deepEqual(document.content.personalDetails, {});
  assert.equal(document.content.experience[0].role, "");
  assert.equal(document.content.experience[0].employer, "");
  assert.equal(document.content.experience[0].description, "Designer hos Eksempel AS\n2019–2022");
  assert.equal(document.content.education[0].qualification, "");
  assert.equal(document.content.education[0].description, "Bachelor");
  assert.deepEqual(document.content.skills.map(({ name }) => name), ["Figma", "Samarbeid"]);
  assert.ok(validateStep(document, 2)["experience.0.role"]);
  assert.ok(validateStep(document, 3)["education.0.institution"]);
  assert.notEqual(document.content.experience[0].id, document.content.education[0].id);
});

test("corrected import is a valid editable document and review uses only relevant confirmed fields", () => {
  const document = normalizeImportedCv("Profil\nErfaring med prototyper.\nFerdigheter\nFigma");
  document.content.profile = "Erfaring med digitale prototyper.";
  document.content.personalDetails = { fullName: "Ada Nordmann", email: "ada@example.no" };
  assert.equal(CVDocumentSchema.safeParse(prepareDocument(document)).success, true);
  assert.ok(getSummarySections(document)[5].fields.some(({ value }) => value === document.content.profile));
  const input = createAISuggestionsInput(document, undefined, "review");
  assert.equal(input.task, "review");
  assert.equal(input.profile, document.content.profile);
  assert.deepEqual(input.skills, ["Figma"]);
  assert.doesNotMatch(JSON.stringify(input), /Ada|example\.no/);
  document.presentation.templateId = "modern";
  assert.equal(document.content.profile, "Erfaring med digitale prototyper.");
});

test("unknown layouts are not guessed or silently made into personal facts", () => {
  const document = normalizeImportedCv("Ada Nordmann\nconstructor\nEksempel AS\nDesigner");
  assert.equal(document.content.profile, undefined);
  assert.deepEqual(document.content.experience, []);
  assert.deepEqual(document.content.skills, []);
});

test("limits automatically created skills while keeping unusual text as data", () => {
  const document = normalizeImportedCv(`Ferdigheter\nconstructor\n${Array.from({ length: 30 }, (_, index) => `Ferdighet ${index}`).join("\n")}`);
  assert.equal(document.content.skills.length, 20);
  assert.equal(document.content.skills[0].name, "constructor");
});

test("unsupported sections end the active section until another recognized heading", () => {
  for (const heading of ["SPRÅK:", "Språkkunnskaper", "Sertifikat", "Sertifikater", "Sertifiseringer", "Kurs", "Referanse", "Referanser", "Kontakt", "Kontaktinformasjon", "Kontaktopplysninger", "Personalia", "Personopplysninger"]) {
    for (const previous of ["Profil", "Arbeidserfaring", "Utdanning", "Ferdigheter"]) {
      const document = normalizeImportedCv(`${previous}\nBehold\n${heading}\nIkke importer\nFerdigheter\nFigma`);
      assert.deepEqual(document.content.skills.map(({ name }) => name), previous === "Ferdigheter" ? ["Behold", "Figma"] : ["Figma"]);
      assert.doesNotMatch(JSON.stringify(document.content), /Ikke importer/);
      assert.doesNotMatch(JSON.stringify(createAISuggestionsInput(document, undefined, "review")), /Ikke importer/);
    }
  }
});

test("imported editor focuses the step heading when mounted", async () => {
  const editor = await readFile(new URL("../src/app/ny-cv/cv-editor.tsx", import.meta.url), "utf8");
  assert.match(editor, /useEffect\(\(\) => \{ if \(source\) heading\.current\?\.focus\(\); \}, \[source\]\)/);
  assert.match(editor, /<h2 tabIndex=\{-1\} ref=\{heading\}>/);
});
