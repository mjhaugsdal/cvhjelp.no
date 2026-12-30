import assert from "node:assert/strict";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { test } from "node:test";
import improveCvModule from "../src/app/forbedre-cv/page.tsx";
import { AISuggestionsReview } from "../src/app/ny-cv/ai-suggestions-review.tsx";
import { newDocument } from "../src/lib/guided-cv.ts";

const ImproveCvPage = improveCvModule.default ?? improveCvModule;

test("Pages builds explain unavailable server features instead of offering actions", () => {
  process.env.NEXT_PUBLIC_GITHUB_PAGES = "true";
  const upload = renderToStaticMarkup(React.createElement(ImproveCvPage));
  const ai = renderToStaticMarkup(React.createElement(AISuggestionsReview, {
    document: newDocument(), onChange: () => {},
  }));
  assert.match(upload, /Opplasting av CV er ikke tilgjengelig på GitHub Pages/);
  assert.doesNotMatch(upload, /type="file"/);
  assert.match(ai, /AI-forslag er ikke tilgjengelig på GitHub Pages/);
  assert.doesNotMatch(ai, /<button/);
});

test("server builds retain upload and AI actions", () => {
  delete process.env.NEXT_PUBLIC_GITHUB_PAGES;
  const upload = renderToStaticMarkup(React.createElement(ImproveCvPage));
  const ai = renderToStaticMarkup(React.createElement(AISuggestionsReview, {
    document: newDocument(), onChange: () => {},
  }));
  assert.match(upload, /type="file"/);
  assert.match(ai, /Lag AI-forslag/);
});
