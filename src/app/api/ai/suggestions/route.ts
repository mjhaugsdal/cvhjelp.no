import { AISuggestionsInputSchema } from "@/lib/ai-contracts";
import { AIRequestError, requestClaudeSuggestions } from "@/lib/server/claude";

const MAX_BODY_BYTES = 24_000;

class RequestTooLargeError extends Error {}

async function readJsonBody(request: Request): Promise<unknown> {
  const contentLength = Number(request.headers.get("content-length"));
  if (Number.isFinite(contentLength) && contentLength > MAX_BODY_BYTES) {
    throw new RequestTooLargeError();
  }
  if (!request.body) {
    throw new Error();
  }

  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let totalBytes = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      totalBytes += value.byteLength;
      if (totalBytes > MAX_BODY_BYTES) {
        await reader.cancel();
        throw new RequestTooLargeError();
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }

  const body = new Uint8Array(totalBytes);
  let offset = 0;
  for (const chunk of chunks) {
    body.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return JSON.parse(new TextDecoder().decode(body));
}

function jsonResponse(body: unknown, status: number): Response {
  return Response.json(body, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
}

export function createAISuggestionsHandler(
  generate: typeof requestClaudeSuggestions = requestClaudeSuggestions,
) {
  return async function POST(request: Request): Promise<Response> {
    let body: unknown;
    try {
      body = await readJsonBody(request);
    } catch (error) {
      if (error instanceof RequestTooLargeError) {
        return jsonResponse({ error: "Request too large" }, 413);
      }
      return jsonResponse({ error: "Invalid request" }, 400);
    }

    const parsedInput = AISuggestionsInputSchema.safeParse(body);
    if (!parsedInput.success) {
      return jsonResponse({ error: "Invalid request" }, 400);
    }

    try {
      const suggestions = await generate(parsedInput.data);
      return jsonResponse(suggestions, 200);
    } catch (error) {
      if (!(error instanceof AIRequestError)) {
        return jsonResponse({ error: "AI service unavailable" }, 502);
      }
      switch (error.kind) {
        case "validation":
          return jsonResponse({ error: "Invalid request" }, 400);
        case "invalid_model_response":
          return jsonResponse({ error: "Invalid AI response" }, 502);
        case "timeout":
          return jsonResponse({ error: "AI request timed out" }, 504);
        case "configuration":
          return jsonResponse({ error: "AI service unavailable" }, 503);
        case "provider":
          return jsonResponse({ error: "AI service unavailable" }, 502);
      }
    }
  };
}

export const POST = createAISuggestionsHandler();
