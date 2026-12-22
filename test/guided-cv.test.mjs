import assert from "node:assert/strict";
import { test } from "node:test";
import { CVDocumentSchema } from "../src/lib/cv-document.ts";
import { getSummarySections, newDocument, prepareDocument, steps, validateStep } from "../src/lib/guided-cv.ts";

test("all steps accept an empty document and optional whitespace", () => {
  const document = newDocument();
  document.content.targetRole = " ";
  document.content.jobPosting = " ";
  document.content.personalDetails = { email: " ", phone: " " };
  document.content.profile = " ";

  for (let step = 0; step < steps.length; step++) {
    assert.deepEqual(validateStep(document, step), {});
  }
  assert.equal(CVDocumentSchema.safeParse(prepareDocument(document)).success, true);
});

test("validation identifies invalid contact details only on the personal step", () => {
  const document = newDocument();
  document.content.personalDetails = { email: "ikke en e-post" };
  assert.deepEqual(validateStep(document, 0), {});
  assert.match(validateStep(document, 1)["personalDetails.email"], /e-postadresse/);
  document.content.personalDetails.email = "test@example.no";
  assert.deepEqual(validateStep(document, 1), {});
});

test("multiple entries retain IDs and validate required fields in their own steps", () => {
  const document = newDocument();
  document.content.experience = [
    { id: "550e8400-e29b-41d4-a716-446655440000", role: "Utvikler", employer: "Eksempel", location: " " },
    { id: "550e8400-e29b-41d4-a716-446655440001", role: "", employer: "Annen" },
  ];
  document.content.education = [
    { id: "550e8400-e29b-41d4-a716-446655440002", qualification: "Bachelor", institution: "Universitet" },
    { id: "550e8400-e29b-41d4-a716-446655440003", qualification: "Master", institution: "" },
  ];
  document.content.skills = [{ id: "550e8400-e29b-41d4-a716-446655440004", name: "" }];

  assert.ok(validateStep(document, 2)["experience.1.role"]);
  assert.ok(validateStep(document, 3)["education.1.institution"]);
  assert.ok(validateStep(document, 4)["skills.0.name"]);
  document.content.experience[1].role = "Designer";
  document.content.education[1].institution = "Høyskole";
  document.content.skills[0].name = "Samarbeid";
  const prepared = prepareDocument(document);
  assert.equal(CVDocumentSchema.safeParse(prepared).success, true);
  assert.deepEqual(prepared.content.experience.map(({ id }) => id), document.content.experience.map(({ id }) => id));
  assert.equal(prepared.content.experience[0].location, undefined);
  assert.equal(prepared.content.education.length, 2);
});

test("summary includes entered information and links it to the relevant step", () => {
  const document = newDocument();
  document.content.targetRole = "Utvikler";
  document.content.personalDetails = { fullName: "Ada Nordmann", photo: "blob:photo" };
  document.content.experience = [{
    id: "550e8400-e29b-41d4-a716-446655440000",
    role: "Utvikler",
    employer: "Eksempel",
    description: "Bygget løsninger",
  }];
  document.content.education = [{
    id: "550e8400-e29b-41d4-a716-446655440001",
    qualification: "Bachelor",
    institution: "Universitet",
  }];
  document.content.skills = [{ id: "550e8400-e29b-41d4-a716-446655440002", name: "TypeScript" }];
  document.content.languages = [{ id: "550e8400-e29b-41d4-a716-446655440003", name: "Norsk" }];
  document.content.certificates = [{ id: "550e8400-e29b-41d4-a716-446655440004", name: "Førstehjelp" }];
  document.content.courses = [{ id: "550e8400-e29b-41d4-a716-446655440005", name: "Sikkerhet" }];
  document.content.profile = "Løsningsorientert.";

  const summary = getSummarySections(document);
  assert.deepEqual(summary.map(({ step }) => step), [0, 1, 2, 3, 4, 5]);
  assert.deepEqual(summary[0].fields, [{ label: "Ønsket rolle", value: "Utvikler" }]);
  assert.ok(summary[1].fields.some(({ label, value }) => label === "Bilde" && value === "Bilde valgt"));
  assert.ok(summary[2].fields.some(({ label, value }) => label === "Arbeidsoppgaver og resultater 1" && value === "Bygget løsninger"));
  assert.ok(summary[3].fields.some(({ value }) => value === "Bachelor"));
  assert.ok(summary[4].fields.some(({ value }) => value === "TypeScript"));
  assert.ok(summary[4].fields.some(({ value }) => value === "Norsk"));
  assert.ok(summary[4].fields.some(({ value }) => value === "Førstehjelp"));
  assert.ok(summary[4].fields.some(({ value }) => value === "Sikkerhet"));
  assert.deepEqual(summary[5].fields, [{ label: "Om meg", value: "Løsningsorientert." }]);
});

test("summary omits blank optional values and handles an empty document", () => {
  const document = newDocument();
  document.content.targetRole = " ";
  document.content.personalDetails = { fullName: " ", email: undefined };
  document.content.experience = [{
    id: "550e8400-e29b-41d4-a716-446655440000",
    role: " ",
    employer: " ",
  }];

  const summary = getSummarySections(document);
  assert.equal(summary.length, steps.length);
  assert.ok(summary.every(({ fields }) => fields.length === 0));
});
