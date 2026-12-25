import { type CVDocument } from "./cv-document";

export const cvTemplates = [
  { id: "classic", name: "Klassisk", description: "Nøktern og tydelig, med én kolonne." },
  { id: "modern", name: "Moderne", description: "Et luftig uttrykk med plass til profilbilde." },
  { id: "academic", name: "Akademisk/offentlig", description: "Et formelt uttrykk for utdanning og offentlig sektor." },
] as const;

export type CvTemplateId = (typeof cvTemplates)[number]["id"];

export function isCvTemplateId(templateId: string): templateId is CvTemplateId {
  return cvTemplates.some((template) => template.id === templateId);
}

export function getTemplateRecommendation(document: CVDocument): {
  templateId: CvTemplateId;
  reason: string;
} {
  const content = document.content;
  const roleAndCategory = `${content.targetRole ?? ""} ${content.occupationCategory ?? ""}`.toLocaleLowerCase("nb");

  if (/akadem|offentlig|forsk|universitet|skole|lærer|lærar|utdanning/.test(roleAndCategory)
    || content.education.length > content.experience.length) {
    return {
      templateId: "academic",
      reason: "Passer godt når utdanning, forskning eller offentlig sektor står sentralt.",
    };
  }

  if (/teknisk|fagarbeid|bygg|industri|håndverk|handverk|ingeniør|ingenior|elektrik|rørleg|mekanik|sveiser|snekker|\bit\b/.test(roleAndCategory)
    || content.personalDetails?.photo
    || content.skills.length >= 4) {
    return {
      templateId: "modern",
      reason: "Passer godt for tekniske fag og CV-er med mange ferdigheter.",
    };
  }

  return {
    templateId: "classic",
    reason: "Et allsidig og ryddig valg for de fleste CV-er.",
  };
}
