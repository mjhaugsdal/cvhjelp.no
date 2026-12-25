import assert from "node:assert/strict";
import { test } from "node:test";
import {
  AISuggestionsInputSchema,
  AISuggestionsOutputSchema,
} from "../src/lib/ai-contracts.ts";
import {
  AIRequestError,
  requestClaudeSuggestions,
} from "../src/lib/server/claude.ts";
import { createAISuggestionsHandler } from "../src/app/api/ai/suggestions/route.ts";

const validInput = {
  task: "review",
  targetRole: "Designer",
  profile: "Utvikler produkter.",
  experience: [{ role: "Designer", description: "Forbedret en prototype." }],
  skills: ["Figma"],
  jobPosting: "Søker designer med produktforståelse.",
};

const validOutput = {
  suggestions: [
    {
      section: "profile",
      text: "Fremhev produktarbeidet.",
      reason: "Det er relevant for målrollen.",
      questions: ["Hvilken effekt hadde arbeidet?"],
    },
  ],
};

const providerResponse = (content) =>
  new Response(JSON.stringify({ content: [{ type: "text", text: content }] }), {
    status: 200,
  });

test("AI contracts accept bounded text and reject identifiers, photos, and oversized input", () => {
  assert.equal(AISuggestionsInputSchema.safeParse(validInput).success, true);
  assert.equal(
    AISuggestionsInputSchema.safeParse({
      ...validInput,
      fullName: "Synthetic Person",
    }).success,
    false,
  );
  assert.equal(
    AISuggestionsInputSchema.safeParse({
      ...validInput,
      photo: "data:image/png;base64,synthetic",
    }).success,
    false,
  );
  assert.equal(
    AISuggestionsInputSchema.safeParse({
      ...validInput,
      experience: Array(9).fill(validInput.experience[0]),
    }).success,
    false,
  );
  assert.equal(AISuggestionsOutputSchema.safeParse(validOutput).success, true);
  assert.equal(
    AISuggestionsOutputSchema.safeParse({
      suggestions: [{ ...validOutput.suggestions[0], unexpected: "value" }],
    }).success,
    false,
  );
});

test("Claude request sends only contracted fields and uses a bounded no-store request", async () => {
  let capturedUrl;
  let capturedOptions;
  const result = await requestClaudeSuggestions(validInput, {
    apiKey: "test-key",
    model: "test-model",
    fetchImpl: async (url, options) => {
      capturedUrl = url;
      capturedOptions = options;
      return providerResponse(JSON.stringify(validOutput));
    },
  });

  assert.deepEqual(result, validOutput);
  assert.equal(capturedUrl, "https://api.anthropic.com/v1/messages");
  assert.equal(capturedOptions.cache, "no-store");
  assert.equal(capturedOptions.headers["x-api-key"], "test-key");
  const sentRequest = JSON.parse(capturedOptions.body);
  assert.equal(sentRequest.model, "test-model");
  assert.equal(sentRequest.max_tokens, 1200);
  assert.equal(
    JSON.parse(sentRequest.messages[0].content).targetRole,
    validInput.targetRole,
  );
  assert.equal(capturedOptions.body.includes("test-key"), false);
});

test("Claude integration distinguishes timeout, provider, and invalid model responses", async () => {
  await assert.rejects(
    requestClaudeSuggestions(validInput, {
      apiKey: "test-key",
      model: "test-model",
      timeoutMs: 1,
      fetchImpl: (_url, { signal }) =>
        new Promise((_, reject) => {
          signal.addEventListener("abort", () => reject(new Error("aborted")));
        }),
    }),
    (error) => error instanceof AIRequestError && error.kind === "timeout",
  );

  await assert.rejects(
    requestClaudeSuggestions(validInput, {
      apiKey: "test-key",
      model: "test-model",
      fetchImpl: async () => new Response("unavailable", { status: 503 }),
    }),
    (error) => error instanceof AIRequestError && error.kind === "provider",
  );

  await assert.rejects(
    requestClaudeSuggestions(validInput, {
      apiKey: "test-key",
      model: "test-model",
      fetchImpl: async () => providerResponse('{"suggestions":[{"wrong":true}]}'),
    }),
    (error) =>
      error instanceof AIRequestError &&
      error.kind === "invalid_model_response",
  );
});

test("route rejects invalid input and returns generic no-store errors", async () => {
  let providerCalled = false;
  const handler = createAISuggestionsHandler(async () => {
    providerCalled = true;
    throw new AIRequestError("invalid_model_response");
  });

  const invalidResponse = await handler(
    new Request("https://example.test/api/ai/suggestions", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ ...validInput, email: "private@example.test" }),
    }),
  );
  assert.equal(invalidResponse.status, 400);
  assert.equal(invalidResponse.headers.get("cache-control"), "no-store");
  assert.deepEqual(await invalidResponse.json(), { error: "Invalid request" });
  assert.equal(providerCalled, false);

  const modelErrorResponse = await handler(
    new Request("https://example.test/api/ai/suggestions", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(validInput),
    }),
  );
  assert.equal(modelErrorResponse.status, 502);
  assert.equal(modelErrorResponse.headers.get("cache-control"), "no-store");
  assert.deepEqual(await modelErrorResponse.json(), {
    error: "Invalid AI response",
  });
});

test("route keeps all AI failures distinct and rejects oversized request bodies", async () => {
  const expectedFailures = [
    ["validation", 400, "Invalid request"],
    ["invalid_model_response", 502, "Invalid AI response"],
    ["timeout", 504, "AI request timed out"],
    ["provider", 502, "AI service unavailable"],
    ["configuration", 503, "AI service unavailable"],
  ];

  for (const [kind, status, message] of expectedFailures) {
    const handler = createAISuggestionsHandler(async () => {
      throw new AIRequestError(kind);
    });
    const response = await handler(
      new Request("https://example.test/api/ai/suggestions", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(validInput),
      }),
    );
    assert.equal(response.status, status);
    assert.equal(response.headers.get("cache-control"), "no-store");
    assert.deepEqual(await response.json(), { error: message });
  }

  const oversizedHandler = createAISuggestionsHandler();
  const oversizedResponse = await oversizedHandler(
    new Request("https://example.test/api/ai/suggestions", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ data: "x".repeat(24_001) }),
    }),
  );
  assert.equal(oversizedResponse.status, 413);
  assert.equal(oversizedResponse.headers.get("cache-control"), "no-store");
});
