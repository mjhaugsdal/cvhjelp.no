import { createDocumentExtractionHandler } from "@/lib/server/document-extraction-handler";

export const runtime = "nodejs";
export const POST = createDocumentExtractionHandler();
