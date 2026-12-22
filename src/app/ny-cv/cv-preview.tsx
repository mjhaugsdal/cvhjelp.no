import Image from "next/image";
import { type CVDocument } from "@/lib/cv-document";
import { getClassicCvSections } from "@/lib/classic-cv";
import { isCvTemplateId } from "@/lib/cv-templates";

export function CvPreview({ document }: { document: CVDocument }) {
  const { content } = document;
  const personal = content.personalDetails;
  const sections = getClassicCvSections(document);
  const templateId = isCvTemplateId(document.presentation.templateId)
    ? document.presentation.templateId
    : "classic";
  const contact = [personal?.email, personal?.phone, personal?.location]
    .map((value) => value?.trim())
    .filter(Boolean)
    .join(" · ");

  return (
    <aside className="cv-preview" aria-label="Forhåndsvisning av CV">
      <article className={`cv-preview-document cv-template-${templateId}`}>
        <header className="cv-preview-header">
          <div className="cv-preview-heading">
            {personal?.fullName?.trim() && <h2>{personal.fullName.trim()}</h2>}
            {content.targetRole?.trim() && <p>{content.targetRole.trim()}</p>}
            {contact && <p>{contact}</p>}
          </div>
          {templateId === "modern" && personal?.photo && (
            <Image
              className="cv-preview-photo"
              src={personal.photo}
              alt={personal.fullName?.trim() ? `Profilbilde av ${personal.fullName.trim()}` : "Profilbilde"}
              width={96}
              height={96}
              unoptimized
            />
          )}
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
