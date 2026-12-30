"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { CvEditor } from "../ny-cv/cv-editor";
import { normalizeImportedCv } from "@/lib/import-cv";
import { type CVDocument } from "@/lib/cv-document";

export default function ImproveCvPage() {
  const [file, setFile] = useState<File>();
  const [imported, setImported] = useState<{ source: string; document: CVDocument }>();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function extract(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!file || loading) return;
    setLoading(true);
    setError("");
    try {
      const body = new FormData();
      body.append("file", file);
      const response = await fetch("/api/documents/extract", { method: "POST", body, cache: "no-store" });
      const result = await response.json();
      if (!response.ok) {
        setError(typeof result.error === "string" ? result.error : "Filen kunne ikke leses.");
        return;
      }
      if (typeof result.text !== "string" || !result.text.trim()) throw new Error();
      setImported({ source: result.text, document: normalizeImportedCv(result.text) });
      setFile(undefined);
    } catch {
      setError("Filen kunne ikke leses. Prøv igjen.");
    } finally {
      setLoading(false);
    }
  }

  if (imported) return <CvEditor initialDocument={imported.document} source={imported.source} />;

  return (
    <main className="cv-shell">
      <Link className="back-link focus-ring" href="/">← Til forsiden</Link>
      <p className="eyebrow">Forbedre CV-en</p>
      <h1>Bruk CV-en som utgangspunkt</h1>
      {process.env.NEXT_PUBLIC_GITHUB_PAGES === "true" ? (
        <p>Opplasting av CV er ikke tilgjengelig på GitHub Pages fordi tekstuttrekk krever en server. Du kan fortsatt lage en ny CV.</p>
      ) : (
      <>
      <p>Last opp en PDF med tekst eller en DOCX-fil. Du får kontrollere og redigere uttrekket før du velger videre handling.</p>
      <p>Filen sendes til serveren for tekstuttrekk. Opplysninger sendes ikke til AI før du har kontrollert og bekreftet dem og selv ber om forslag.</p>
      <form className="cv-form" onSubmit={extract}>
        <div className="cv-field">
          <label htmlFor="cv-file">Velg CV (PDF eller DOCX)</label>
          <input id="cv-file" type="file" accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document" required onChange={(event) => setFile(event.target.files?.[0])} />
        </div>
        {error && <p className="cv-error" role="alert">{error}</p>}
        <button className="cv-primary" type="submit" disabled={!file || loading}>{loading ? "Leser filen…" : "Les og kontroller CV-en"}</button>
      </form>
      </>
      )}
    </main>
  );
}
