import {
  DocumentExtractionError,
  extractDocumentText,
  MAX_DOCUMENT_BYTES,
} from "@/lib/server/document-extraction";

const MAX_MULTIPART_BYTES = MAX_DOCUMENT_BYTES + 64 * 1024;

class RequestTooLargeError extends Error {}

async function readLimitedBody(request: Request): Promise<Uint8Array> {
  const contentLength = Number(request.headers.get("content-length"));
  if (Number.isFinite(contentLength) && contentLength > MAX_MULTIPART_BYTES) {
    throw new RequestTooLargeError();
  }
  if (!request.body) throw new Error();

  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let totalBytes = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      totalBytes += value.byteLength;
      if (totalBytes > MAX_MULTIPART_BYTES) {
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
  return body;
}

function jsonResponse(body: unknown, status: number): Response {
  return Response.json(body, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
}

export function createDocumentExtractionHandler(
  extract: typeof extractDocumentText = extractDocumentText,
) {
  return async function POST(request: Request): Promise<Response> {
    if (!request.headers.get("content-type")?.toLowerCase().startsWith("multipart/form-data;")) {
      return jsonResponse({ error: "Send dokumentet som en fil." }, 400);
    }

    let body: Uint8Array;
    try {
      body = await readLimitedBody(request);
    } catch (error) {
      return jsonResponse(
        { error: error instanceof RequestTooLargeError ? "Filen er for stor." : "Ugyldig forespørsel." },
        error instanceof RequestTooLargeError ? 413 : 400,
      );
    }

    try {
      const formData = await new Request(request.url, {
        method: "POST",
        headers: request.headers,
        body: body.buffer as ArrayBuffer,
      }).formData();
      const entries = [...formData.entries()];
      if (entries.length !== 1 || entries[0][0] !== "file" || typeof entries[0][1] === "string") {
        return jsonResponse({ error: "Velg én PDF- eller DOCX-fil." }, 400);
      }

      const result = await extract(entries[0][1] as File);
      return jsonResponse(result, 200);
    } catch (error) {
      if (error instanceof DocumentExtractionError) {
        return jsonResponse({ error: error.message }, error.status);
      }
      return jsonResponse({ error: "Filen kunne ikke leses. Kontroller at dokumentet er gyldig." }, 400);
    } finally {
      body.fill(0);
    }
  };
}
