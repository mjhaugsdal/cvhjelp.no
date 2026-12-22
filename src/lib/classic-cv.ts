import { type CVDocument } from "./cv-document";
import { prepareDocument } from "./guided-cv";

export type ClassicCvEntry = {
  heading?: string;
  meta?: string;
  body?: string;
};

export type ClassicCvSection = {
  title: string;
  entries: ClassicCvEntry[];
};

const joinPresent = (...values: (string | undefined)[]) =>
  values.map((value) => value?.trim()).filter(Boolean).join(" · ");

export function getClassicCvSections(document: CVDocument): ClassicCvSection[] {
  const content = prepareDocument(document).content;
  const dateRange = (start?: string, end?: string) =>
    start || end ? `${start ?? ""}${start && end ? "–" : ""}${end ?? ""}` : undefined;
  const sections: ClassicCvSection[] = [];

  if (content.profile) {
    sections.push({ title: "Profil", entries: [{ body: content.profile }] });
  }
  if (content.experience.length) {
    sections.push({
      title: "Arbeidserfaring",
      entries: content.experience.map((entry) => ({
        heading: entry.role.trim(),
        meta: joinPresent(entry.employer, entry.location, dateRange(entry.startDate, entry.endDate)),
        body: entry.description,
      })),
    });
  }
  if (content.education.length) {
    sections.push({
      title: "Utdanning",
      entries: content.education.map((entry) => ({
        heading: entry.qualification.trim(),
        meta: joinPresent(entry.institution, dateRange(entry.startDate, entry.endDate)),
        body: entry.description,
      })),
    });
  }
  if (content.skills.length) {
    sections.push({
      title: "Ferdigheter",
      entries: [{ body: content.skills.map((skill) => joinPresent(skill.name, skill.level)).filter(Boolean).join(" · ") }],
    });
  }
  if (content.languages.length) {
    sections.push({
      title: "Språk",
      entries: [{ body: content.languages.map((language) => joinPresent(language.name, language.proficiency)).filter(Boolean).join(" · ") }],
    });
  }
  if (content.certificates.length) {
    sections.push({
      title: "Sertifikater",
      entries: content.certificates.map((certificate) => ({
        heading: certificate.name.trim(),
        meta: joinPresent(certificate.issuer, certificate.date),
      })),
    });
  }
  if (content.courses.length) {
    sections.push({
      title: "Kurs",
      entries: content.courses.map((course) => ({
        heading: course.name.trim(),
        meta: joinPresent(course.provider, course.date),
      })),
    });
  }

  return sections
    .map((section) => ({
      ...section,
      entries: section.entries.filter((entry) => entry.heading || entry.meta || entry.body),
    }))
    .filter((section) => section.entries.length > 0);
}
