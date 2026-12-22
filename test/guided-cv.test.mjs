import assert from "node:assert/strict";
import { test } from "node:test";
import { CVDocumentSchema } from "../src/lib/cv-document.ts";
import { newDocument, prepareDocument, steps, validateStep } from "../src/lib/guided-cv.ts";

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
