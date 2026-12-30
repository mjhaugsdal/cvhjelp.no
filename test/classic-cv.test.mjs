import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import { getClassicCvSections } from "../src/lib/classic-cv.ts";
import { newDocument } from "../src/lib/guided-cv.ts";

test("classic CV omits empty sections and preserves Norwegian text and line breaks", () => {
  const document = newDocument();
  document.content.personalDetails = {
    fullName: "Sofie Ås",
    email: "sofie@example.no",
    location: "Trondheim",
  };
  document.content.profile = "Erfaren rådgiver.\nOpptatt av bærekraft.";
  document.content.experience = [{
    id: "550e8400-e29b-41d4-a716-446655440000",
    role: "",
    employer: "",
  }, {
    id: "550e8400-e29b-41d4-a716-446655440002",
    role: "Rådgiver",
    employer: "Blåbær & Sønn",
    startDate: "2020",
    endDate: "nå",
    description: "Ledet utvikling av løsninger for\nhelse og omsorg.",
  }];
  document.content.skills = [
    { id: "550e8400-e29b-41d4-a716-446655440001", name: "" },
    { id: "550e8400-e29b-41d4-a716-446655440003", name: "Samarbeid" },
  ];

  const sections = getClassicCvSections(document);

  assert.deepEqual(sections.map(({ title }) => title), ["Profil", "Arbeidserfaring", "Ferdigheter"]);
  assert.equal(sections[0].entries[0].body, "Erfaren rådgiver.\nOpptatt av bærekraft.");
  assert.equal(sections[1].entries[0].meta, "Blåbær & Sønn · 2020–nå");
  assert.equal(sections[1].entries[0].body, "Ledet utvikling av løsninger for\nhelse og omsorg.");
});

test("new CVs produce no empty preview sections", () => {
  assert.deepEqual(getClassicCvSections(newDocument()), []);
});

test("classic CV filters blank skill and language rows before joining", () => {
  const document = newDocument();
  document.content.skills = [{ id: "1", name: "" }, { id: "2", name: "  " }];
  document.content.languages = [{ id: "3", name: "" }, { id: "4", name: "  " }];

  assert.deepEqual(getClassicCvSections(document), []);

  document.content.skills.splice(1, 0, { id: "5", name: "Samarbeid", level: "God" });
  document.content.languages.splice(1, 0, { id: "6", name: "Norsk", proficiency: "Morsmål" });
  const sections = getClassicCvSections(document);
  assert.equal(sections[0].entries[0].body, "Samarbeid · God");
  assert.equal(sections[1].entries[0].body, "Norsk · Morsmål");
});

test("classic CV omits whitespace-only headings without losing other content", () => {
  const document = newDocument();
  document.content.experience = [{ id: "1", role: "  ", employer: "  " }];
  document.content.education = [{ id: "2", qualification: "  ", institution: "  " }];
  document.content.certificates = [{ id: "3", name: "  " }];
  document.content.courses = [{ id: "4", name: "  " }];

  assert.deepEqual(getClassicCvSections(document), []);

  document.content.experience[0].employer = "Arbeidsgiver";
  document.content.education[0].institution = "Skole";
  document.content.certificates[0].issuer = "Utsteder";
  document.content.courses[0].provider = "Tilbyder";
  const sections = getClassicCvSections(document);
  assert.deepEqual(sections.map(({ entries }) => entries[0].heading), ["", "", "", ""]);
  assert.deepEqual(sections.map(({ entries }) => entries[0].meta), [
    "Arbeidsgiver", "Skole", "Utsteder", "Tilbyder",
  ]);
});

test("classic CV includes education, languages, certificates, and courses", () => {
  const document = newDocument();
  document.content.education = [{
    id: "550e8400-e29b-41d4-a716-446655440000",
    qualification: "Bachelor",
    institution: "Universitetet i Oslo",
    startDate: "2018",
    endDate: "2021",
  }];
  document.content.languages = [{
    id: "550e8400-e29b-41d4-a716-446655440001",
    name: "Norsk",
    proficiency: "Morsmål",
  }];
  document.content.certificates = [{
    id: "550e8400-e29b-41d4-a716-446655440002",
    name: "Førerkort",
    issuer: "Statens vegvesen",
    date: "2022",
  }];
  document.content.courses = [{
    id: "550e8400-e29b-41d4-a716-446655440003",
    name: "Førstehjelp",
    provider: "Røde Kors",
  }];

  const sections = getClassicCvSections(document);

  assert.deepEqual(sections.map(({ title }) => title), [
    "Utdanning", "Språk", "Sertifikater", "Kurs",
  ]);
  assert.equal(sections[0].entries[0].meta, "Universitetet i Oslo · 2018–2021");
  assert.equal(sections[1].entries[0].body, "Norsk · Morsmål");
  assert.equal(sections[2].entries[0].meta, "Statens vegvesen · 2022");
  assert.equal(sections[3].entries[0].meta, "Røde Kors");
});

test("guided CV page offers live preview and print-to-PDF with printable A4 styling", async () => {
  const page = await readFile(new URL("../src/app/ny-cv/cv-editor.tsx", import.meta.url), "utf8");
  const preview = await readFile(new URL("../src/app/ny-cv/cv-preview.tsx", import.meta.url), "utf8");
  const styles = await readFile(new URL("../src/app/globals.css", import.meta.url), "utf8");

  assert.match(page, /<CvPreview document=\{document\} \/>/);
  assert.match(page, /window\.print\(\)/);
  assert.match(preview, /getClassicCvSections\(document\)/);
  assert.match(styles, /@page\s*\{\s*size:\s*A4;\s*margin:\s*15mm;/);
  assert.match(styles, /\.cv-preview-section h3\s*\{[^}]*break-after:\s*avoid-page;/s);
  assert.match(styles, /\.cv-preview-entry\s*\{[^}]*break-inside:\s*avoid-page;/s);
});
