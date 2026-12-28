import mammoth from "mammoth";
import { PDFParse } from "pdf-parse";

export const MAX_DOCUMENT_BYTES = 10 * 1024 * 1024;
export const MAX_PDF_PAGES = 50;
export const MAX_EXTRACTED_CHARACTERS = 100_000;

const MAX_DOCX_UNCOMPRESSED_BYTES = 20 * 1024 * 1024;
const MAX_DOCX_DOCUMENT_BYTES = 8 * 1024 * 1024;
const DOCX_MIME_TYPE =
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document";

export class DocumentExtractionError extends Error {
  constructor(
    readonly status: 400 | 413 | 415 | 422,
    message: string,
  ) {
    super(message);
  }
}

type PdfParser = {
  getInfo: () => Promise<{ total: number }>;
  getText: () => Promise<{ text: string }>;
  destroy: () => Promise<void>;
};

type ExtractionDependencies = {
  createPdfParser: (data: Uint8Array) => PdfParser;
  extractDocxText: (buffer: Buffer) => Promise<string>;
};

const defaultDependencies: ExtractionDependencies = {
  createPdfParser: (data) => new PDFParse({ data: data.slice() }),
  extractDocxText: async (buffer) => (await mammoth.extractRawText({ buffer })).value,
};

function documentType(file: File, data: Uint8Array): "pdf" | "docx" {
  const mimeType = file.type.split(";")[0].trim().toLowerCase();
  const filename = file.name.toLowerCase();

  if (
    mimeType === "application/pdf" &&
    filename.endsWith(".pdf") &&
    data[0] === 0x25 &&
    data[1] === 0x50 &&
    data[2] === 0x44 &&
    data[3] === 0x46 &&
    data[4] === 0x2d
  ) {
    return "pdf";
  }

  if (
    mimeType === DOCX_MIME_TYPE &&
    filename.endsWith(".docx") &&
    data[0] === 0x50 &&
    data[1] === 0x4b &&
    data[2] === 0x03 &&
    data[3] === 0x04
  ) {
    return "docx";
  }

  throw new DocumentExtractionError(415, "Last opp en gyldig PDF- eller DOCX-fil.");
}

function validateDocxArchive(data: Uint8Array): void {
  const view = new DataView(data.buffer, data.byteOffset, data.byteLength);
  const minEndOffset = Math.max(0, data.length - 65_557);
  let endOffset = -1;

  for (let offset = data.length - 22; offset >= minEndOffset; offset -= 1) {
    if (view.getUint32(offset, true) === 0x06054b50) {
      endOffset = offset;
      break;
    }
  }
  if (endOffset < 0 || endOffset + 22 + view.getUint16(endOffset + 20, true) !== data.length) {
    throw new Error("Invalid DOCX archive");
  }

  const entryCount = view.getUint16(endOffset + 10, true);
  const directorySize = view.getUint32(endOffset + 12, true);
  const directoryOffset = view.getUint32(endOffset + 16, true);
  if (
    entryCount === 0xffff ||
    directoryOffset + directorySize > endOffset ||
    directoryOffset + directorySize < directoryOffset
  ) {
    throw new Error("Invalid DOCX directory");
  }

  let offset = directoryOffset;
  let totalUncompressedBytes = 0;
  let foundDocument = false;
  for (let index = 0; index < entryCount; index += 1) {
    if (offset + 46 > directoryOffset + directorySize || view.getUint32(offset, true) !== 0x02014b50) {
      throw new Error("Invalid DOCX entry");
    }

    const uncompressedSize = view.getUint32(offset + 24, true);
    const nameLength = view.getUint16(offset + 28, true);
    const extraLength = view.getUint16(offset + 30, true);
    const commentLength = view.getUint16(offset + 32, true);
    const nextOffset = offset + 46 + nameLength + extraLength + commentLength;
    if (nextOffset > directoryOffset + directorySize) throw new Error("Invalid DOCX entry");

    const name = new TextDecoder().decode(data.subarray(offset + 46, offset + 46 + nameLength));
    totalUncompressedBytes += uncompressedSize;
    if (
      uncompressedSize === 0xffffffff ||
      totalUncompressedBytes > MAX_DOCX_UNCOMPRESSED_BYTES
    ) {
      throw new DocumentExtractionError(413, "DOCX-filen inneholder for mye pakket innhold.");
    }
    if (name === "word/document.xml") {
      if (uncompressedSize > MAX_DOCX_DOCUMENT_BYTES) {
        throw new DocumentExtractionError(413, "DOCX-filen inneholder for mye pakket innhold.");
      }
      foundDocument = true;
    }
    offset = nextOffset;
  }
  if (!foundDocument) throw new Error("Missing DOCX document");
}

export async function extractDocumentText(
  file: File,
  dependencies: ExtractionDependencies = defaultDependencies,
): Promise<{ text: string; pageCount?: number }> {
  if (file.size > MAX_DOCUMENT_BYTES) {
    throw new DocumentExtractionError(413, "Filen er for stor. Maksimal filstørrelse er 10 MB.");
  }

  const data = new Uint8Array(await file.arrayBuffer());
  let parser: PdfParser | undefined;

  try {
    const type = documentType(file, data);
    let text: string;
    let pageCount: number | undefined;

    if (type === "pdf") {
      parser = dependencies.createPdfParser(data);
      pageCount = (await parser.getInfo()).total;
      if (pageCount > MAX_PDF_PAGES) {
        throw new DocumentExtractionError(413, "PDF-en har for mange sider. Maksgrensen er 50 sider.");
      }
      text = (await parser.getText()).text;
      if (!text.trim()) {
        throw new DocumentExtractionError(
          422,
          "PDF-en ser ut til å være skannet og mangler tekstlag. OCR støttes ikke.",
        );
      }
    } else {
      validateDocxArchive(data);
      text = await dependencies.extractDocxText(Buffer.from(data.buffer, data.byteOffset, data.byteLength));
      if (!text.trim()) {
        throw new DocumentExtractionError(422, "Dokumentet inneholder ikke lesbar tekst.");
      }
    }

    if (text.length > MAX_EXTRACTED_CHARACTERS) {
      throw new DocumentExtractionError(
        413,
        "Dokumentet inneholder for mye tekst. Maksgrensen er 100 000 tegn.",
      );
    }

    return { text: text.trim(), ...(pageCount === undefined ? {} : { pageCount }) };
  } catch (error) {
    if (error instanceof DocumentExtractionError) throw error;
    throw new DocumentExtractionError(400, "Filen kunne ikke leses. Kontroller at dokumentet er gyldig.");
  } finally {
    await parser?.destroy().catch(() => undefined);
    data.fill(0);
  }
}
