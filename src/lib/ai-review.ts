import { type CVDocument } from "./cv-document";
import {
  type AISuggestionsInput,
  type AISuggestionsOutput,
} from "./ai-contracts";

export type AISuggestion = AISuggestionsOutput["suggestions"][number];

export type AIProposal = AISuggestion & {
  draft: string;
  generatedText: string;
  status: "pending" | "kept";
  appliedText?: string;
};

export function proposalKey(suggestion: AISuggestion) {
  return `${suggestion.section}:${suggestion.index ?? ""}`;
}

export function mergeAIProposals(
  current: AIProposal[],
  suggestions: AISuggestion[],
  focused: boolean,
): AIProposal[] {
  const updated = suggestions.map((suggestion) => {
    const previous = current.find((item) => proposalKey(item) === proposalKey(suggestion));
    return {
      ...suggestion,
      draft: suggestion.text,
      generatedText: suggestion.text,
      status: "pending" as const,
      appliedText: previous?.appliedText,
    };
  });
  const keys = new Set(updated.map(proposalKey));
  return focused
    ? current.map((item) => updated.find((proposal) => proposalKey(proposal) === proposalKey(item)) ?? item)
    : [...updated, ...current.filter((item) => item.appliedText !== undefined && !keys.has(proposalKey(item)))];
}

const optionalText = (value: string | undefined) => value?.trim() || undefined;

export function createAISuggestionsInput(
  document: CVDocument,
  focus?: AISuggestionsInput["focus"],
  task: AISuggestionsInput["task"] = "rewrite",
): AISuggestionsInput {
  const { content } = document;
  return {
    task,
    targetRole: optionalText(content.targetRole),
    occupationCategory: optionalText(content.occupationCategory),
    profile: optionalText(content.profile),
    experience: content.experience.flatMap(({ role, description }, index) => {
      const cleanRole = optionalText(role);
      const cleanDescription = optionalText(description);
      return cleanRole && cleanDescription
        ? [{ index, role: cleanRole, description: cleanDescription }]
        : [];
    }),
    skills: content.skills.map(({ name }) => name.trim()).filter(Boolean),
    jobPosting: optionalText(content.jobPosting),
    ...(focus ? { focus } : {}),
  };
}

export function applyAISuggestion(
  document: CVDocument,
  original: CVDocument,
  suggestion: AISuggestion,
): CVDocument | undefined {
  if (suggestion.section === "tips") return undefined;
  const content = document.content;

  if (suggestion.section === "profile") {
    return { ...document, content: { ...content, profile: suggestion.text } };
  }

  if (suggestion.section === "experience") {
    const index = suggestion.index;
    if (index === undefined || !content.experience[index] || !suggestion.text.trim() || suggestion.text.trim().length > 800) return undefined;
    return {
      ...document,
      content: {
        ...content,
        experience: content.experience.map((entry, entryIndex) =>
          entryIndex === index ? { ...entry, description: suggestion.text } : entry,
        ),
      },
    };
  }

  const originalSkills = original.content.skills;
  const skillsByName = new Map(
    originalSkills.map((skill) => [skill.name.trim().toLocaleLowerCase(), skill]),
  );
  const selectedSkills = suggestion.text
    .split(/\r?\n/)
    .map((name) => name.trim())
    .filter(Boolean);
  const normalizedNames = selectedSkills.map((name) => name.toLocaleLowerCase());
  if (
    !selectedSkills.length
    || normalizedNames.some((name) => !skillsByName.has(name))
    || new Set(normalizedNames).size !== normalizedNames.length
  ) {
    return undefined;
  }

  return {
    ...document,
    content: {
      ...content,
      skills: normalizedNames.map((name) => skillsByName.get(name)!),
    },
  };
}

export function restoreAISuggestion(
  document: CVDocument,
  original: CVDocument,
  suggestion: AISuggestion,
): CVDocument {
  const content = document.content;
  if (suggestion.section === "profile") {
    return {
      ...document,
      content: { ...content, profile: original.content.profile },
    };
  }
  if (suggestion.section === "experience" && suggestion.index !== undefined) {
    return {
      ...document,
      content: {
        ...content,
        experience: content.experience.map((entry, index) =>
          index === suggestion.index
            ? { ...entry, description: original.content.experience[index]?.description }
            : entry,
        ),
      },
    };
  }
  if (suggestion.section === "skills") {
    return {
      ...document,
      content: { ...content, skills: original.content.skills },
    };
  }
  return document;
}
