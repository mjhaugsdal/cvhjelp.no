import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { test } from "node:test";
import { deflateRawSync } from "node:zlib";
import {
  DocumentExtractionError,
  extractDocumentText,
  MAX_DOCUMENT_BYTES,
} from "../src/lib/server/document-extraction.ts";
import { createDocumentExtractionHandler } from "../src/lib/server/document-extraction-handler.ts";

const DOCX_MIME =
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document";

function createPdf(text) {
  const stream = Buffer.concat([
    Buffer.from("BT /F1 12 Tf 72 720 Td (", "ascii"),
    Buffer.from(text.replaceAll("\\", "\\\\").replaceAll("(", "\\(").replaceAll(")", "\\)"), "latin1"),
    Buffer.from(") Tj ET", "ascii"),
  ]);
  const objects = [
    Buffer.from("1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n"),
    Buffer.from("2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n"),
    Buffer.from("3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>\nendobj\n"),
    Buffer.from("4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>\nendobj\n"),
    Buffer.concat([
      Buffer.from(`5 0 obj\n<< /Length ${stream.length} >>\nstream\n`),
      stream,
      Buffer.from("\nendstream\nendobj\n"),
    ]),
  ];
  const header = Buffer.from("%PDF-1.4\n%\xE2\xE3\xCF\xD3\n", "latin1");
  const offsets = [];
  let length = header.length;
  for (const object of objects) {
    offsets.push(length);
    length += object.length;
  }
  const xrefOffset = length;
  const xref = Buffer.from(
    `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n${offsets.map((offset) => `${String(offset).padStart(10, "0")} 00000 n \n`).join("")}trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`,
  );
  return Buffer.concat([header, ...objects, xref]);
}

function crc32(data) {
  let crc = 0xffffffff;
  for (const byte of data) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit += 1) {
      crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
    }
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function createDocx(text, { declaredDocumentSize, extraEntries = [], deflate = false } = {}) {
  const entries = [
    {
      name: "[Content_Types].xml",
      data: Buffer.from(
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>',
      ),
    },
    {
      name: "word/document.xml",
      data: Buffer.from(
        `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body><w:p><w:r><w:t>${text}</w:t></w:r></w:p><w:sectPr/></w:body></w:document>`,
      ),
    },
    ...extraEntries,
  ];
  const localParts = [];
  const centralParts = [];
  let offset = 0;
  for (const { name, data, declaredSize } of entries) {
    const nameBytes = Buffer.from(name);
    const checksum = crc32(data);
    const compressed = deflate ? deflateRawSync(data) : data;
    const localHeader = Buffer.alloc(30);
    localHeader.writeUInt32LE(0x04034b50, 0);
    localHeader.writeUInt16LE(20, 4);
    localHeader.writeUInt32LE(checksum, 14);
    localHeader.writeUInt16LE(deflate ? 8 : 0, 8);
    localHeader.writeUInt32LE(compressed.length, 18);
    localHeader.writeUInt32LE(data.length, 22);
    localHeader.writeUInt16LE(nameBytes.length, 26);
    localParts.push(localHeader, nameBytes, compressed);

    const centralHeader = Buffer.alloc(46);
    centralHeader.writeUInt32LE(0x02014b50, 0);
    centralHeader.writeUInt16LE(20, 4);
    centralHeader.writeUInt16LE(20, 6);
    centralHeader.writeUInt16LE(deflate ? 8 : 0, 10);
    centralHeader.writeUInt32LE(checksum, 16);
    centralHeader.writeUInt32LE(compressed.length, 20);
    centralHeader.writeUInt32LE(
      name === "word/document.xml" ? declaredDocumentSize ?? data.length : declaredSize ?? data.length,
      24,
    );
    centralHeader.writeUInt16LE(nameBytes.length, 28);
    centralHeader.writeUInt32LE(offset, 42);
    centralParts.push(centralHeader, nameBytes);
    offset += localHeader.length + nameBytes.length + compressed.length;
  }
  const centralDirectory = Buffer.concat(centralParts);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(entries.length, 8);
  end.writeUInt16LE(entries.length, 10);
  end.writeUInt32LE(centralDirectory.length, 12);
  end.writeUInt32LE(offset, 16);
  return Buffer.concat([...localParts, centralDirectory, end]);
}

function asFile(bytes, name, type) {
  return new File([bytes], name, { type });
}

function formRequest(file) {
  const formData = new FormData();
  formData.append("file", file);
  return new Request("https://example.test/api/documents/extract", {
    method: "POST",
    body: formData,
  });
}

test("extracts Norwegian text from representative PDF and DOCX documents", async () => {
  const pdf = await extractDocumentText(
    asFile(createPdf("CV for søker: erfaring med utvikling og samarbeid."), "cv.pdf", "application/pdf"),
  );
  assert.equal(pdf.pageCount, 1);
  assert.match(pdf.text, /søker/);
  assert.match(pdf.text, /utvikling/);

  const docx = await extractDocumentText(
    asFile(createDocx("CV for søker: erfaring med utvikling og samarbeid."), "cv.docx", DOCX_MIME),
  );
  assert.match(docx.text, /søker/);
  assert.match(docx.text, /utvikling/);
  assert.equal("pageCount" in docx, false);
});

test("rejects spoofed MIME types, filenames, and file signatures", async () => {
  for (const file of [
    asFile(createPdf("Tekst"), "cv.docx", "application/pdf"),
    asFile(createPdf("Tekst"), "cv.pdf", DOCX_MIME),
    asFile(Buffer.from("not a PDF"), "cv.pdf", "application/pdf"),
    asFile(Buffer.from("not a DOCX"), "cv.docx", DOCX_MIME),
  ]) {
    await assert.rejects(
      extractDocumentText(file),
      (error) => error instanceof DocumentExtractionError && error.status === 415,
    );
  }
});

test("rejects oversized uploads before reading the file", async () => {
  const file = {
    name: "large.pdf",
    type: "application/pdf",
    size: MAX_DOCUMENT_BYTES + 1,
    arrayBuffer: async () => {
      throw new Error("should not read oversized file");
    },
  };
  await assert.rejects(
    extractDocumentText(file),
    (error) => error instanceof DocumentExtractionError && error.status === 413,
  );
});

test("reports scanned PDFs and rejects PDF page and text limits while cleaning up the parser", async () => {
  for (const scenario of [
    { pageCount: 1, text: " \n ", status: 422, expected: /skannet/ },
    { pageCount: 51, text: "unread", status: 413, expected: /for mange sider/ },
    { pageCount: 1, text: "x".repeat(100_001), status: 413, expected: /for mye tekst/ },
  ]) {
    let data;
    let destroyed = false;
    let textRead = false;
    const parser = {
      getInfo: async () => ({ total: scenario.pageCount }),
      getText: async () => {
        textRead = true;
        return { text: scenario.text };
      },
      destroy: async () => {
        destroyed = true;
      },
    };

    await assert.rejects(
      extractDocumentText(
        asFile(createPdf("synthetic"), "cv.pdf", "application/pdf"),
        {
          createPdfParser: (bytes) => {
            data = bytes;
            return parser;
          },
          extractDocxText: async () => "",
        },
      ),
      (error) =>
        error instanceof DocumentExtractionError &&
        error.status === scenario.status &&
        scenario.expected.test(error.message),
    );
    assert.equal(destroyed, true);
    assert.equal(textRead, scenario.pageCount !== 51);
    assert.ok(data.every((byte) => byte === 0));
  }
});

test("rejects a real textless PDF as scanned", async () => {
  const response = await createDocumentExtractionHandler()(
    formRequest(asFile(createPdf(""), "cv.pdf", "application/pdf")),
  );
  assert.equal(response.status, 422);
  assert.match((await response.json()).error, /skannet/);
});

test("rejects DOCX archives with excessive expanded document content", async () => {
  let parserCalled = false;
  await assert.rejects(
    extractDocumentText(
      asFile(
        createDocx("synthetic", { declaredDocumentSize: 8 * 1024 * 1024 + 1 }),
        "cv.docx",
        DOCX_MIME,
      ),
      {
        createPdfParser: () => {
          parserCalled = true;
          throw new Error("unexpected PDF parser");
        },
        extractDocxText: async () => {
          parserCalled = true;
          return "synthetic";
        },
      },
    ),
    (error) => error instanceof DocumentExtractionError && error.status === 413,
  );
  assert.equal(parserCalled, false);
});

test("rejects understated DOCX entry and aggregate expanded sizes before extraction", async () => {
  const scenarios = [
    createDocx("x".repeat(8 * 1024 * 1024), { declaredDocumentSize: 1, deflate: true }),
    createDocx("synthetic", {
      deflate: true,
      extraEntries: [
        { name: "word/media/one", data: Buffer.alloc(7 * 1024 * 1024) },
        { name: "word/media/two", data: Buffer.alloc(7 * 1024 * 1024) },
        { name: "word/media/three", data: Buffer.alloc(7 * 1024 * 1024), declaredSize: 1 },
      ],
    }),
  ];
  for (const archive of scenarios) {
    let parserCalled = false;
    await assert.rejects(
      extractDocumentText(asFile(archive, "cv.docx", DOCX_MIME), {
        createPdfParser: () => { throw new Error("unexpected PDF parser"); },
        extractDocxText: async () => {
          parserCalled = true;
          return "synthetic";
        },
      }),
      (error) => error instanceof DocumentExtractionError && error.status === 413,
    );
    assert.equal(parserCalled, false);
  }
});

test("accepts a compressed non-document entry larger than the document limit", async () => {
  const archive = createDocx("synthetic", {
    deflate: true,
    extraEntries: [{ name: "word/media/image", data: Buffer.alloc(9 * 1024 * 1024) }],
  });
  const result = await extractDocumentText(asFile(archive, "cv.docx", DOCX_MIME), {
    createPdfParser: () => { throw new Error("unexpected PDF parser"); },
    extractDocxText: async () => "synthetic",
  });
  assert.equal(result.text, "synthetic");
});

test("rejects a DOCX with extra central-directory entries beyond its declared count", async () => {
  const archive = createDocx("synthetic");
  archive.writeUInt16LE(1, archive.length - 14);
  archive.writeUInt16LE(1, archive.length - 12);
  await assert.rejects(
    extractDocumentText(asFile(archive, "cv.docx", DOCX_MIME)),
    (error) => error instanceof DocumentExtractionError && error.status === 400,
  );
});

test("extraction errors are generic and parser cleanup still runs", async () => {
  let destroyed = false;
  let data;
  await assert.rejects(
    extractDocumentText(
      asFile(createPdf("synthetic"), "cv.pdf", "application/pdf"),
      {
        createPdfParser: (bytes) => {
          data = bytes;
          return {
            getInfo: async () => {
              throw new Error("sensitive parser detail");
            },
            getText: async () => ({ text: "" }),
            destroy: async () => {
              destroyed = true;
            },
          };
        },
        extractDocxText: async () => "",
      },
    ),
    (error) =>
      error instanceof DocumentExtractionError &&
      error.status === 400 &&
      !error.message.includes("sensitive parser detail"),
  );
  assert.equal(destroyed, true);
  assert.ok(data.every((byte) => byte === 0));
});

test("DOCX buffers are cleared after parser failures", async () => {
  let buffer;
  await assert.rejects(
    extractDocumentText(
      asFile(createDocx("synthetic"), "cv.docx", DOCX_MIME),
      {
        createPdfParser: () => {
          throw new Error("unexpected PDF parser");
        },
        extractDocxText: async (input) => {
          buffer = input;
          throw new Error("sensitive parser detail");
        },
      },
    ),
    (error) =>
      error instanceof DocumentExtractionError &&
      error.status === 400 &&
      !error.message.includes("sensitive parser detail"),
  );
  assert.ok(buffer.every((byte) => byte === 0));
});

test("extraction endpoint returns Norwegian text and never caches the response", async () => {
  const handler = createDocumentExtractionHandler();
  const response = await handler(
    formRequest(asFile(createDocx("Erfaring med norsk saksbehandling."), "cv.docx", DOCX_MIME)),
  );
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("cache-control"), "no-store");
  assert.match((await response.json()).text, /norsk saksbehandling/);
});

test("DOCX extraction works when the PDF parser cannot load", () => {
  const result = spawnSync(process.execPath, [
    "--import", "tsx", "--input-type=module", "-e",
    `
      import assert from "node:assert/strict";
      import { register } from "node:module";
      const signal = new Int32Array(new SharedArrayBuffer(4));
      register("data:text/javascript," + encodeURIComponent(\`
        let signal;
        export function initialize(data) { signal = data.signal; }
        export async function resolve(specifier, context, nextResolve) {
          if (specifier === "pdf-parse") {
            Atomics.store(signal, 0, 1);
            throw new Error("PDF parser unavailable");
          }
          return nextResolve(specifier, context);
        }
      \`), { parentURL: import.meta.url, data: { signal } });
      const { createDocumentExtractionHandler } = await import("./src/lib/server/document-extraction-handler.ts");
      const handler = createDocumentExtractionHandler();
      const upload = (bytes, name, type) => {
        const form = new FormData();
        form.append("file", new File([bytes], name, { type }));
        return new Request("https://example.test/api/documents/extract", { method: "POST", body: form });
      };
      const docx = await handler(upload(Buffer.from(process.argv[1], "base64"), "cv.docx", "${DOCX_MIME}"));
      assert.equal(docx.status, 200);
      assert.match((await docx.json()).text, /norsk saksbehandling/);
      const pdf = await handler(upload(Buffer.from("%PDF-1.0"), "cv.pdf", "application/pdf"));
      assert.equal(pdf.status, 400);
      assert.equal(Atomics.load(signal, 0), 1);
    `,
    createDocx("Erfaring med norsk saksbehandling.").toString("base64"),
  ], { cwd: new URL("..", import.meta.url), encoding: "utf8" });
  assert.equal(result.status, 0, result.stderr);
});

test("extraction endpoint rejects malformed and oversized requests without caching", async () => {
  const handler = createDocumentExtractionHandler();
  const invalidType = await handler(new Request("https://example.test/api/documents/extract", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: "{}",
  }));
  assert.equal(invalidType.status, 400);
  assert.equal(invalidType.headers.get("cache-control"), "no-store");

  const oversized = await handler(new Request("https://example.test/api/documents/extract", {
    method: "POST",
    headers: { "content-type": "multipart/form-data; boundary=large" },
    body: new Uint8Array(MAX_DOCUMENT_BYTES + 64 * 1024 + 1),
  }));
  assert.equal(oversized.status, 413);
  assert.equal(oversized.headers.get("cache-control"), "no-store");
});
