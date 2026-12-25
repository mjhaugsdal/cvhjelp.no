import { z } from "zod";

const directIdentifier = /(?:[\w.+-]+@[\w-]+(?:\.[\w-]+)+|(?:https?:\/\/|www\.)[^\s]+|(?:[a-z0-9-]+\.)+[a-z]{2,}(?:\/[^\s]*)?|(?<!\w)(?!(?:19|20)\d{2}\s*[-–]\s*(?:19|20)\d{2}(?!\d))(?:\+\d{1,3}[\s.-]?)?(?:\d[\s().-]?){7,14}\d(?!\w))/i;
const identifierFreeText = z.string().refine((value) => !directIdentifier.test(value));

const experienceInputSchema = z
  .object({
    index: z.number().int().min(0),
    role: z.string().trim().min(1).max(120).pipe(identifierFreeText),
    description: z.string().trim().min(1).max(800).pipe(identifierFreeText),
  })
  .strict();

export const AISuggestionsInputSchema = z
  .object({
    task: z.enum(["review", "rewrite"]),
    targetRole: z.string().trim().min(1).max(120).pipe(identifierFreeText).optional(),
    occupationCategory: z.string().trim().min(1).max(120).pipe(identifierFreeText).optional(),
    profile: z.string().trim().min(1).max(2000).pipe(identifierFreeText).optional(),
    experience: z.array(experienceInputSchema).max(8).default([]),
    skills: z.array(z.string().trim().min(1).max(80).pipe(identifierFreeText)).max(20).default([]),
    jobPosting: z.string().trim().min(1).max(6000).pipe(identifierFreeText).optional(),
    focus: z
      .object({
        section: z.enum(["profile", "experience", "skills", "tips"]),
        index: z.number().int().min(0).optional(),
      })
      .strict()
      .optional(),
  })
  .strict()
  .superRefine((input, context) => {
    if (input.focus?.section === "experience" && input.focus.index === undefined) {
      context.addIssue({
        code: "custom",
        path: ["focus", "index"],
        message: "An experience index is required.",
      });
    }
    if (input.focus?.section !== "experience" && input.focus?.index !== undefined) {
      context.addIssue({
        code: "custom",
        path: ["focus", "index"],
        message: "An index is only valid for an experience suggestion.",
      });
    }
    if (
      input.focus?.section === "experience"
      && !input.experience.some(({ index }) => index === input.focus?.index)
    ) {
      context.addIssue({
        code: "custom",
        path: ["focus", "index"],
        message: "The focused experience must be included in the input.",
      });
    }
    if (new Set(input.experience.map(({ index }) => index)).size !== input.experience.length) {
      context.addIssue({
        code: "custom",
        path: ["experience"],
        message: "Experience indexes must be unique.",
      });
    }
  });

export const AISuggestionsOutputSchema = z
  .object({
    suggestions: z
      .array(
        z
          .object({
            section: z.enum(["profile", "experience", "skills", "tips"]),
            index: z.number().int().min(0).optional(),
            text: z.string().trim().min(1).max(1000),
            reason: z.string().trim().min(1).max(400),
            questions: z.array(z.string().trim().min(1).max(300)).max(3),
            evidence: z.array(z.string().trim().min(1).max(400)).max(5),
          })
          .strict(),
      )
      .max(11)
      .superRefine((suggestions, context) => {
        const keys = new Set<string>();
        suggestions.forEach((suggestion, index) => {
          if (suggestion.section === "experience" && suggestion.index === undefined) {
            context.addIssue({
              code: "custom",
              path: [index, "index"],
              message: "An experience suggestion requires an index.",
            });
          }
          if (suggestion.section === "experience" && suggestion.text.length > 800) {
            context.addIssue({
              code: "custom",
              path: [index, "text"],
              message: "An experience suggestion cannot exceed 800 characters.",
            });
          }
          if (suggestion.section !== "experience" && suggestion.index !== undefined) {
            context.addIssue({
              code: "custom",
              path: [index, "index"],
              message: "An index is only valid for an experience suggestion.",
            });
          }
          if (suggestion.section !== "tips" && suggestion.evidence.length === 0) {
            context.addIssue({
              code: "custom",
              path: [index, "evidence"],
              message: "A CV text suggestion requires supporting evidence.",
            });
          }
          const key = `${suggestion.section}:${suggestion.index ?? ""}`;
          if (keys.has(key)) {
            context.addIssue({
              code: "custom",
              path: [index, "section"],
              message: "Suggestion sections must be unique.",
            });
          }
          keys.add(key);
        });
      }),
  })
  .strict();

export type AISuggestionsInput = z.infer<typeof AISuggestionsInputSchema>;
export type AISuggestionsOutput = z.infer<typeof AISuggestionsOutputSchema>;
