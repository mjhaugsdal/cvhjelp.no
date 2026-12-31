import { createInflateRaw } from "node:zlib";
import mammoth from "mammoth";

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
  createPdfParser: (data: Uint8Array) => PdfParser | Promise<PdfParser>;
  extractDocxText: (buffer: Buffer) => Promise<string>;
};

const defaultDependencies: ExtractionDependencies = {
  createPdfParser: async (data) => {
    const { PDFParse } = await import("pdf-parse");
    const parser = new PDFParse({ data: data.slice() });
    return {
      getInfo: () => parser.getInfo(),
      getText: () => parser.getText({ pageJoiner: "" }),
      destroy: () => parser.destroy(),
    };
  },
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

async function validateDocxArchive(data: Uint8Array): Promise<void> {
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
    directoryOffset + directorySize !== endOffset ||
    view.getUint16(endOffset + 4, true) !== 0 ||
    view.getUint16(endOffset + 6, true) !== 0 ||
    view.getUint16(endOffset + 8, true) !== entryCount ||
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
    const compressedSize = view.getUint32(offset + 20, true);
    const method = view.getUint16(offset + 10, true);
    const nameLength = view.getUint16(offset + 28, true);
    const extraLength = view.getUint16(offset + 30, true);
    const commentLength = view.getUint16(offset + 32, true);
    const nextOffset = offset + 46 + nameLength + extraLength + commentLength;
    if (nextOffset > directoryOffset + directorySize) throw new Error("Invalid DOCX entry");

    const localOffset = view.getUint32(offset + 42, true);
    if (
      compressedSize === 0xffffffff ||
      localOffset === 0xffffffff ||
      localOffset + 30 > directoryOffset ||
      view.getUint32(localOffset, true) !== 0x04034b50 ||
      (view.getUint16(offset + 8, true) & 1) !== 0 ||
      (method !== 0 && method !== 8)
    ) {
      throw new Error("Invalid DOCX entry");
    }
    const localNameLength = view.getUint16(localOffset + 26, true);
    const localExtraLength = view.getUint16(localOffset + 28, true);
    const contentOffset = localOffset + 30 + localNameLength + localExtraLength;
    if (contentOffset + compressedSize > directoryOffset) throw new Error("Invalid DOCX entry");

    const nameBytes = data.subarray(offset + 46, offset + 46 + nameLength);
    const localNameBytes = data.subarray(localOffset + 30, localOffset + 30 + localNameLength);
    if (nameBytes.length !== localNameBytes.length || nameBytes.some((byte, i) => byte !== localNameBytes[i])) {
      throw new Error("Invalid DOCX entry");
    }
    const name = new TextDecoder().decode(nameBytes);
    let hasUnicodePath = false;
    for (let extraOffset = offset + 46 + nameLength; extraOffset + 4 <= nextOffset - commentLength;) {
      const fieldLength = view.getUint16(extraOffset + 2, true);
      if (extraOffset + 4 + fieldLength > nextOffset - commentLength) throw new Error("Invalid DOCX entry");
      if (view.getUint16(extraOffset, true) === 0x7075) hasUnicodePath = true;
      extraOffset += 4 + fieldLength;
    }
    const pathParts: string[] = [];
    for (const [index, part] of name.split("/").entries()) {
      if (part === "..") pathParts.pop();
      else if (part !== "." && (part !== "" || index === 0)) pathParts.push(part);
    }
    const entryLimit = pathParts.join("/") === "word/document.xml" || hasUnicodePath
      ? MAX_DOCX_DOCUMENT_BYTES
      : MAX_DOCX_UNCOMPRESSED_BYTES;
    if (
      uncompressedSize === 0xffffffff ||
      uncompressedSize > entryLimit ||
      totalUncompressedBytes + uncompressedSize > MAX_DOCX_UNCOMPRESSED_BYTES
    ) {
      throw new DocumentExtractionError(413, "DOCX-filen inneholder for mye pakket innhold.");
    }
    let actualSize = 0;
    const compressed = data.subarray(contentOffset, contentOffset + compressedSize);
    if (method === 0) {
      actualSize = compressed.length;
      if (actualSize > entryLimit || totalUncompressedBytes + actualSize > MAX_DOCX_UNCOMPRESSED_BYTES) {
        throw new DocumentExtractionError(413, "DOCX-filen inneholder for mye pakket innhold.");
      }
    } else {
      const inflater = createInflateRaw();
      inflater.end(compressed);
      for await (const chunk of inflater) {
        actualSize += chunk.length;
        if (actualSize > entryLimit || totalUncompressedBytes + actualSize > MAX_DOCX_UNCOMPRESSED_BYTES) {
          throw new DocumentExtractionError(413, "DOCX-filen inneholder for mye pakket innhold.");
        }
      }
    }
    if (actualSize !== uncompressedSize) throw new Error("Invalid DOCX entry size");
    totalUncompressedBytes += actualSize;
    if (name === "word/document.xml") foundDocument = true;
    offset = nextOffset;
  }
  if (!foundDocument || offset !== endOffset) throw new Error("Invalid DOCX directory");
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
      parser = await dependencies.createPdfParser(data);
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
      await validateDocxArchive(data);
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
