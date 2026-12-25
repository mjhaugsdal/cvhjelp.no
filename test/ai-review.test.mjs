import assert from "node:assert/strict";
import { test } from "node:test";
import { applyAISuggestion, createAISuggestionsInput, mergeAIProposals, restoreAISuggestion } from "../src/lib/ai-review.ts";
import { AISuggestionsInputSchema } from "../src/lib/ai-contracts.ts";
import { newDocument } from "../src/lib/guided-cv.ts";
import { AIRequestError, requestClaudeSuggestions } from "../src/lib/server/claude.ts";

const firstId = "550e8400-e29b-41d4-a716-446655440000";
const secondId = "550e8400-e29b-41d4-a716-446655440001";

function documentWithConfirmedData() {
  const document = newDocument();
  document.content.targetRole = "Produktdesigner";
  document.content.occupationCategory = "Design";
  document.content.jobPosting = "Søker designer med produktforståelse.";
  document.content.personalDetails = {
    fullName: "Syntetisk Kandidat",
    email: "private@example.test",
    photo: "blob:private-photo",
  };
  document.content.profile = "Designer med erfaring fra prototyper.";
  document.content.experience = [
    { id: firstId, role: "Designer", employer: "Eksempel AS", description: "Forbedret en prototype." },
    { id: secondId, role: "Utvikler", employer: "Annet AS" },
  ];
  document.content.skills = [
    { id: secondId, name: "Figma", level: "God" },
    { id: firstId, name: "Prototyping" },
  ];
  return document;
}

test("AI request contains only confirmed, relevant fields and omits incomplete experience", () => {
  const document = documentWithConfirmedData();
  const input = createAISuggestionsInput(document, { section: "experience", index: 0 });

  assert.deepEqual(input.experience, [{ index: 0, role: "Designer", description: "Forbedret en prototype." }]);
  assert.deepEqual(input.skills, ["Figma", "Prototyping"]);
  assert.equal(input.occupationCategory, "Design");
  assert.equal(input.focus.index, 0);
  assert.equal(JSON.stringify(input).includes("private@example.test"), false);
  assert.equal(JSON.stringify(input).includes("private-photo"), false);
  assert.equal(JSON.stringify(input).includes("Eksempel AS"), false);

  const sparseDocument = documentWithConfirmedData();
  sparseDocument.content.experience = [
    { id: firstId, role: "Designer", employer: "Eksempel AS" },
    { id: secondId, role: "Utvikler", employer: "Annet AS", description: "Bygget en prototype." },
  ];
  const sparseInput = createAISuggestionsInput(sparseDocument, { section: "experience", index: 1 });
  assert.deepEqual(sparseInput.experience, [{ index: 1, role: "Utvikler", description: "Bygget en prototype." }]);
  assert.equal(sparseInput.focus.index, 1);
  sparseDocument.content.experience = [
    ...Array.from({ length: 8 }, () => ({ id: firstId, role: "Designer", employer: "Eksempel AS" })),
    { id: secondId, role: "Utvikler", employer: "Annet AS", description: "Bygget en prototype." },
  ];
  assert.equal(AISuggestionsInputSchema.safeParse(
    createAISuggestionsInput(sparseDocument, { section: "experience", index: 8 }),
  ).success, true);
});

test("regeneration retains applied values and omitted sections independently of drafts", () => {
  const profile = {
    section: "profile", text: "Original", reason: "Relevant.", questions: [], evidence: ["Original"],
    draft: "Applied", generatedText: "Original", status: "pending", appliedText: "Applied",
  };
  const skills = {
    section: "skills", text: "Figma", reason: "Relevant.", questions: [], evidence: ["Figma"],
    draft: "Figma", generatedText: "Figma", status: "pending", appliedText: "Figma",
  };
  const regenerated = { ...profile, text: "New draft" };
  const focused = mergeAIProposals([profile, skills], [regenerated], true);
  assert.equal(focused[0].draft, "New draft");
  assert.equal(focused[0].appliedText, "Applied");
  assert.deepEqual(focused[1], skills);
  const all = mergeAIProposals([profile, skills], [regenerated], false);
  assert.equal(all[0].draft, "New draft");
  assert.equal(all[0].appliedText, "Applied");
  assert.deepEqual(all[1], skills);
});

test("experience drafts cannot exceed the next request limit", () => {
  const original = documentWithConfirmedData();
  const suggestion = {
    section: "experience", index: 0, text: "x".repeat(800),
    reason: "Relevant.", questions: [], evidence: ["Forbedret en prototype."],
  };
  const updated = applyAISuggestion(original, original, suggestion);
  assert.ok(updated);
  assert.equal(AISuggestionsInputSchema.safeParse(createAISuggestionsInput(updated)).success, true);
  assert.equal(applyAISuggestion(original, original, { ...suggestion, text: "x".repeat(801) }), undefined);
  assert.equal(applyAISuggestion(original, original, { ...suggestion, text: " " }), undefined);
});

test("synthetic suggestions keep missing outcomes as questions and reject invented skill facts", async () => {
  const input = createAISuggestionsInput(documentWithConfirmedData());
  const faithfulOutput = {
    suggestions: [
      {
        section: "experience",
        index: 0,
        text: "Forbedret en prototype.",
        reason: "Beskrivelsen er konkret og kan beholdes.",
        questions: ["Hvilken effekt hadde forbedringen?"],
        evidence: ["Forbedret en prototype."],
      },
      {
        section: "tips",
        text: "Legg til målbar effekt hvis du kjenner den.",
        reason: "Resultat mangler i de oppgitte faktaene.",
        questions: ["Hvor mange brukere fikk nytte av prototypen?"],
        evidence: [],
      },
    ],
  };
  const result = await requestClaudeSuggestions(input, {
    apiKey: "test-key",
    model: "test-model",
    fetchImpl: async () => new Response(JSON.stringify({
      content: [{ type: "text", text: JSON.stringify(faithfulOutput) }],
    })),
  });
  assert.deepEqual(result, faithfulOutput);
  assert.deepEqual(result.suggestions[1].questions, ["Hvor mange brukere fikk nytte av prototypen?"]);

  await assert.rejects(
    requestClaudeSuggestions({
      ...input,
      focus: { section: "skills" },
    }, {
      apiKey: "test-key",
      model: "test-model",
      fetchImpl: async () => new Response(JSON.stringify({
        content: [{
          type: "text",
          text: JSON.stringify({
            suggestions: [{
              section: "skills",
              text: "Figma\nPython",
              reason: "Relevant.",
              questions: [],
              evidence: ["Figma"],
            }],
          }),
        }],
      })),
    }),
    (error) => error instanceof AIRequestError && error.kind === "invalid_model_response",
  );
});

test("editing, accepting, and undoing preserve original CV entries and reject unconfirmed skills", () => {
  const original = documentWithConfirmedData();
  const profileSuggestion = {
    section: "profile",
    text: "Designer med erfaring fra prototyper og dokumenterte resultater.",
    reason: "Forslag.",
    questions: ["Hvilke resultater oppnådde du?"],
    evidence: ["Designer med erfaring fra prototyper."],
  };
  const appliedProfile = applyAISuggestion(original, original, profileSuggestion);
  assert.equal(appliedProfile.content.profile, profileSuggestion.text);
  assert.equal(
    restoreAISuggestion(appliedProfile, original, profileSuggestion).content.profile,
    original.content.profile,
  );

  const skillsSuggestion = {
    section: "skills",
    text: "Prototyping\nFigma",
    reason: "Prioritering.",
    questions: [],
    evidence: ["Figma", "Prototyping"],
  };
  const appliedSkills = applyAISuggestion(original, original, skillsSuggestion);
  assert.deepEqual(appliedSkills.content.skills.map(({ name }) => name), ["Prototyping", "Figma"]);
  assert.deepEqual(appliedSkills.content.skills.map(({ id }) => id), [firstId, secondId]);
  assert.deepEqual(
    restoreAISuggestion(appliedSkills, original, skillsSuggestion).content.skills,
    original.content.skills,
  );
  assert.equal(
    applyAISuggestion(original, original, { ...skillsSuggestion, text: "Python" }),
    undefined,
  );
});
