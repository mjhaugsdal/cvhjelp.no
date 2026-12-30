import { newDocument } from "./guided-cv";

type Section = "profile" | "experience" | "education" | "skills";

const headings: Record<string, Section> = {
  profil: "profile",
  "om meg": "profile",
  sammendrag: "profile",
  arbeidserfaring: "experience",
  erfaring: "experience",
  utdanning: "education",
  ferdigheter: "skills",
  kompetanse: "skills",
};

const unsupportedHeadings = new Set([
  "språk", "språkkunnskaper",
  "sertifikat", "sertifikater", "sertifiseringer",
  "kurs",
  "referanse", "referanser",
  "kontakt", "kontaktinformasjon", "kontaktopplysninger", "personalia", "personopplysninger",
]);

export function normalizeImportedCv(text: string) {
  const sections: Record<Section, string[]> = {
    profile: [], experience: [], education: [], skills: [],
  };
  let section: Section | undefined;
  for (const line of text.replace(/\r\n?/g, "\n").split("\n")) {
    const key = line.trim().replace(/:$/, "").toLocaleLowerCase();
    const heading = Object.hasOwn(headings, key) ? headings[key] : undefined;
    if (heading) {
      section = heading;
    } else if (unsupportedHeadings.has(key)) {
      section = undefined;
    } else if (section) {
      sections[section].push(line);
    }
  }

  const document = newDocument();
  document.content.profile = sections.profile.join("\n").trim() || undefined;
  const experience = sections.experience.join("\n").trim();
  if (experience) {
    document.content.experience = [{
      id: crypto.randomUUID(), role: "", employer: "", description: experience,
    }];
  }
  const education = sections.education.join("\n").trim();
  if (education) {
    document.content.education = [{
      id: crypto.randomUUID(), qualification: "", institution: "", description: education,
    }];
  }
  document.content.skills = sections.skills
    .map((line) => line.replace(/^\s*[•*]\s*/, "").trim())
    .filter(Boolean)
    .slice(0, 20)
    .map((name) => ({ id: crypto.randomUUID(), name }));
  return document;
}
