import { type CVDocument } from "@/lib/cv-document";
import { getClassicCvSections } from "@/lib/classic-cv";

export function CvPreview({ document }: { document: CVDocument }) {
  const { content } = document;
  const personal = content.personalDetails;
  const sections = getClassicCvSections(document);
  const contact = [personal?.email, personal?.phone, personal?.location]
    .map((value) => value?.trim())
    .filter(Boolean)
    .join(" · ");

  return (
    <aside className="cv-preview" aria-label="Forhåndsvisning av CV">
      <article className="cv-preview-document">
        <header className="cv-preview-header">
          {personal?.fullName?.trim() && <h2>{personal.fullName.trim()}</h2>}
          {content.targetRole?.trim() && <p>{content.targetRole.trim()}</p>}
          {contact && <p>{contact}</p>}
        </header>
        {sections.map((section) => (
          <section className="cv-preview-section" key={section.title}>
            <h3>{section.title}</h3>
            {section.entries.map((entry, index) => (
              <div className="cv-preview-entry" key={`${section.title}-${index}`}>
                {entry.heading && <h4>{entry.heading}</h4>}
                {entry.meta && <p className="cv-preview-meta">{entry.meta}</p>}
                {entry.body && <p className="cv-preview-body">{entry.body}</p>}
              </div>
            ))}
          </section>
        ))}
      </article>
    </aside>
  );
}
