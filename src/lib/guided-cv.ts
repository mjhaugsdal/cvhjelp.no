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

export type CVSummarySection = {
  title: string;
  step: number;
  fields: { label: string; value: string }[];
};

export function getSummarySections(document: CVDocument): CVSummarySection[] {
  const content = prepareDocument(document).content;
  const fields = (...items: [string, string | undefined][]) =>
    items.flatMap(([label, value]) => value?.trim() ? [{ label, value: value.trim() }] : []);

  return [
    {
      title: steps[0],
      step: 0,
      fields: fields(["Ønsket rolle", content.targetRole], ["Stillingsannonse", content.jobPosting]),
    },
    {
      title: steps[1],
      step: 1,
      fields: fields(
        ["Navn", content.personalDetails?.fullName],
        ["E-post", content.personalDetails?.email],
        ["Telefon", content.personalDetails?.phone],
        ["Bosted", content.personalDetails?.location],
        ["Bilde", content.personalDetails?.photo ? "Bilde valgt" : undefined],
      ),
    },
    {
      title: steps[2],
      step: 2,
      fields: content.experience.flatMap((entry, index) => fields(
        [`Stilling ${index + 1}`, entry.role],
        [`Arbeidsgiver ${index + 1}`, entry.employer],
        [`Sted ${index + 1}`, entry.location],
        [`Fra ${index + 1}`, entry.startDate],
        [`Til ${index + 1}`, entry.endDate],
        [`Arbeidsoppgaver og resultater ${index + 1}`, entry.description],
      )),
    },
    {
      title: steps[3],
      step: 3,
      fields: content.education.flatMap((entry, index) => fields(
        [`Utdanning eller grad ${index + 1}`, entry.qualification],
        [`Lærested ${index + 1}`, entry.institution],
        [`Fra ${index + 1}`, entry.startDate],
        [`Til ${index + 1}`, entry.endDate],
        [`Beskrivelse ${index + 1}`, entry.description],
      )),
    },
    {
      title: steps[4],
      step: 4,
      fields: [
        ...content.skills.flatMap((entry, index) => fields(
          [`Ferdighet ${index + 1}`, entry.name],
          [`Nivå på ferdighet ${index + 1}`, entry.level],
        )),
        ...content.languages.flatMap((entry, index) => fields(
          [`Språk ${index + 1}`, entry.name],
          [`Nivå på språk ${index + 1}`, entry.proficiency],
        )),
        ...content.certificates.flatMap((entry, index) => fields(
          [`Sertifikat ${index + 1}`, entry.name],
          [`Utsteder for sertifikat ${index + 1}`, entry.issuer],
          [`Dato for sertifikat ${index + 1}`, entry.date],
        )),
        ...content.courses.flatMap((entry, index) => fields(
          [`Kurs ${index + 1}`, entry.name],
          [`Arrangør for kurs ${index + 1}`, entry.provider],
          [`Dato for kurs ${index + 1}`, entry.date],
        )),
      ],
    },
    {
      title: steps[5],
      step: 5,
      fields: fields(["Om meg", content.profile]),
    },
  ];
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
