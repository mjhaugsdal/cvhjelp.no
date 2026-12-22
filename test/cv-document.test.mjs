import assert from "node:assert/strict";
import { test } from "node:test";
import { CVDocumentSchema } from "../src/lib/cv-document.ts";

const validDocument = {
  version: 1,
  content: {
    language: "nb",
    targetRole: "Sykepleier",
    occupationCategory: "Helse",
    personalDetails: {
      fullName: "Ada Nordmann",
      email: "ada@example.no",
      phone: "+47 123 45 678",
    },
    profile: "Erfaren sykepleier.",
    experience: [
      {
        id: "550e8400-e29b-41d4-a716-446655440000",
        employer: "Eksempel sykehus",
        role: "Sykepleier",
      },
    ],
    education: [
      {
        id: "550e8400-e29b-41d4-a716-446655440001",
        institution: "Universitetet",
        qualification: "Bachelor i sykepleie",
      },
    ],
    skills: [
      {
        id: "550e8400-e29b-41d4-a716-446655440002",
        name: "Pasientomsorg",
      },
    ],
    languages: [
      {
        id: "550e8400-e29b-41d4-a716-446655440003",
        name: "Norsk",
        proficiency: "Morsmål",
      },
    ],
    certificates: [
      {
        id: "550e8400-e29b-41d4-a716-446655440004",
        name: "Førstehjelp",
      },
    ],
    courses: [
      {
        id: "550e8400-e29b-41d4-a716-446655440005",
        name: "Akuttmedisin",
      },
    ],
  },
  presentation: { templateId: "classic" },
};

test("valid CV documents include content and separate template presentation", () => {
  const parsed = CVDocumentSchema.parse(validDocument);

  assert.deepEqual(parsed, validDocument);
  assert.equal(parsed.content.experience[0].id, validDocument.content.experience[0].id);
  assert.equal(parsed.presentation.templateId, "classic");
});

test("future language codes and omitted optional sections are supported", () => {
  const parsed = CVDocumentSchema.parse({
    version: 1,
    content: { language: "nn" },
    presentation: { templateId: "minimal" },
  });

  assert.deepEqual(parsed.content.experience, []);
  assert.deepEqual(parsed.content.education, []);
  assert.deepEqual(parsed.content.skills, []);
  assert.deepEqual(parsed.content.languages, []);
  assert.deepEqual(parsed.content.certificates, []);
  assert.deepEqual(parsed.content.courses, []);
  assert.equal(parsed.content.personalDetails, undefined);
});

test("invalid versions, contact details, and repeated-item IDs are rejected", () => {
  assert.equal(
    CVDocumentSchema.safeParse({ ...validDocument, version: 2 }).success,
    false,
  );
  assert.equal(
    CVDocumentSchema.safeParse({
      ...validDocument,
      content: {
        ...validDocument.content,
        personalDetails: { email: "not-an-email" },
      },
    }).success,
    false,
  );
  assert.equal(
    CVDocumentSchema.safeParse({
      ...validDocument,
      content: {
        ...validDocument.content,
        skills: [{ id: "", name: "Pasientomsorg" }],
      },
    }).success,
    false,
  );
});
