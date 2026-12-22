"use client";

import Link from "next/link";
import { pdfDemoDocument } from "../../lib/pdf-demo";

export default function PdfDemoPage() {
  const { content } = pdfDemoDocument;
  const personalDetails = content.personalDetails;

  return (
    <main className="pdf-demo-shell">
      <div className="pdf-demo-toolbar">
        <Link className="back-link focus-ring" href="/">
          ← Til forsiden
        </Link>
        <button
          className="pdf-demo-button focus-ring"
          onClick={() => window.print()}
          type="button"
        >
          Skriv ut / lagre som PDF
        </button>
        <p>
          Velg «Lagre som PDF» som skriver i dialogen som åpnes. Dette er
          syntetiske testdata.
        </p>
      </div>

      <article className="pdf-demo-document">
        <header className="pdf-demo-header">
          <h1>{personalDetails?.fullName}</h1>
          <p>
            {content.targetRole} · {personalDetails?.location}
          </p>
          <p>
            {personalDetails?.email} · {personalDetails?.phone}
          </p>
        </header>

        {content.profile && (
          <section className="pdf-demo-section">
            <h2>Profil</h2>
            <p>{content.profile}</p>
          </section>
        )}

        {content.experience.length > 0 && (
          <section className="pdf-demo-section">
            <h2>Arbeidserfaring</h2>
            {content.experience.map((experience) => (
              <article className="pdf-demo-entry" key={experience.id}>
                <h3>{experience.role}</h3>
                <p className="pdf-demo-meta">
                  {experience.employer} · {experience.location} ·{" "}
                  {experience.startDate}–{experience.endDate}
                </p>
                {experience.description && <p>{experience.description}</p>}
              </article>
            ))}
          </section>
        )}

        {content.education.length > 0 && (
          <section className="pdf-demo-section">
            <h2>Utdanning</h2>
            {content.education.map((education) => (
              <article className="pdf-demo-entry" key={education.id}>
                <h3>{education.qualification}</h3>
                <p className="pdf-demo-meta">
                  {education.institution} · {education.startDate}–
                  {education.endDate}
                </p>
              </article>
            ))}
          </section>
        )}

        {content.skills.length > 0 && (
          <section className="pdf-demo-section">
            <h2>Ferdigheter</h2>
            <p>{content.skills.map((skill) => skill.name).join(" · ")}</p>
          </section>
        )}

        {content.languages.length > 0 && (
          <section className="pdf-demo-section">
            <h2>Språk</h2>
            <p>
              {content.languages
                .map((language) => `${language.name} (${language.proficiency})`)
                .join(" · ")}
            </p>
          </section>
        )}
      </article>
    </main>
  );
}
