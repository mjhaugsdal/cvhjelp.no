import assert from "node:assert/strict";
import { access, readFile } from "node:fs/promises";
import { test } from "node:test";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import homeModule from "../src/app/page.tsx";

const Home = homeModule.default ?? homeModule;

const entryOptions = JSON.parse(
  await readFile(new URL("../src/app/entry-options.json", import.meta.url), "utf8"),
);

test("homepage brand links display the current name accessibly", () => {
  const html = renderToStaticMarkup(React.createElement(Home));
  assert.equal((html.match(/aria-label="CVsmart\.no – til forsiden"/g) ?? []).length, 2);
  assert.equal((html.match(/>cvsmart\.no<\/span>/g) ?? []).length, 2);
});

test("the two homepage choices have distinct, implemented destinations", async () => {
  assert.deepEqual(
    entryOptions.map(({ label }) => label),
    ["Lag ny CV", "Forbedre CV-en jeg allerede har"],
  );

  const destinations = entryOptions.map(({ href }) => href);
  assert.deepEqual(destinations, ["/ny-cv", "/forbedre-cv"]);
  assert.equal(new Set(destinations).size, destinations.length);

  await Promise.all(
    destinations.map((href) =>
      access(new URL(`../src/app${href}/page.tsx`, import.meta.url)),
    ),
  );
  await access(new URL("../src/app/pdf-demo/page.tsx", import.meta.url));
});
