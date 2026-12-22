import { CVDocumentSchema, type CVDocument } from "./cv-document";

export const steps = [
  "Målrolle",
  "Personopplysninger",
  "Arbeidserfaring",
  "Utdanning",
  "Ferdigheter og tillegg",
  "Om meg",
] as const;

export function newDocument(): CVDocument {
  return {
    version: 1,
    content: {
      language: "nb",
      personalDetails: {},
      experience: [],
      education: [],
      skills: [],
      languages: [],
      certificates: [],
      courses: [],
    },
    presentation: { templateId: "classic" },
  };
}

const optional = (value: string | undefined) => value?.trim() || undefined;

export function prepareDocument(document: CVDocument): CVDocument {
  const c = document.content;
  const p = c.personalDetails;
  return {
    ...document,
    content: {
      ...c,
      targetRole: optional(c.targetRole),
      jobPosting: optional(c.jobPosting),
      occupationCategory: optional(c.occupationCategory),
      profile: optional(c.profile),
      personalDetails: p && {
        fullName: optional(p.fullName),
        email: optional(p.email),
        phone: optional(p.phone),
        location: optional(p.location),
        photo: optional(p.photo),
      },
      experience: c.experience.map((entry) => ({
        ...entry,
        location: optional(entry.location),
        startDate: optional(entry.startDate),
        endDate: optional(entry.endDate),
        description: optional(entry.description),
      })),
      education: c.education.map((entry) => ({
        ...entry,
        startDate: optional(entry.startDate),
        endDate: optional(entry.endDate),
        description: optional(entry.description),
      })),
      skills: c.skills.map((entry) => ({ ...entry, level: optional(entry.level) })),
      languages: c.languages.map((entry) => ({ ...entry, proficiency: optional(entry.proficiency) })),
      certificates: c.certificates.map((entry) => ({
        ...entry, issuer: optional(entry.issuer), date: optional(entry.date),
      })),
      courses: c.courses.map((entry) => ({
        ...entry, provider: optional(entry.provider), date: optional(entry.date),
      })),
    },
  };
}

const stepFields = [
  ["targetRole", "jobPosting"],
  ["personalDetails"],
  ["experience"],
  ["education"],
  ["skills", "languages", "certificates", "courses"],
  ["profile"],
] as const;

export function validateStep(document: CVDocument, step: number): Record<string, string> {
  const result = CVDocumentSchema.safeParse(prepareDocument(document));
  if (result.success) return {};

  const errors: Record<string, string> = {};
  for (const issue of result.error.issues) {
    if (issue.path[0] !== "content" || !stepFields[step]?.some((field) => field === issue.path[1])) continue;
    const path = issue.path.slice(1).join(".");
    errors[path] = issue.path.at(-1) === "email"
      ? "Skriv inn en gyldig e-postadresse."
      : "Dette feltet må fylles ut.";
  }
  return errors;
}
