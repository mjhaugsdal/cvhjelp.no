import { z } from "zod";

const directIdentifier = /(?:[\w.+-]+@[\w-]+(?:\.[\w-]+)+|(?:https?:\/\/|www\.)[^\s]+|(?:[a-z0-9-]+\.)+[a-z]{2,}(?:\/[^\s]*)?|(?<!\w)(?!(?:19|20)\d{2}\s*[-–]\s*(?:19|20)\d{2}(?!\d))(?:\+\d{1,3}[\s.-]?)?(?:\d[\s().-]?){7,14}\d(?!\w))/i;
const identifierFreeText = z.string().refine((value) => !directIdentifier.test(value));

const experienceInputSchema = z
  .object({
    role: z.string().trim().min(1).max(120).pipe(identifierFreeText),
    description: z.string().trim().min(1).max(800).pipe(identifierFreeText),
  })
  .strict();

export const AISuggestionsInputSchema = z
  .object({
    task: z.enum(["review", "rewrite"]),
    targetRole: z.string().trim().min(1).max(120).pipe(identifierFreeText).optional(),
    profile: z.string().trim().min(1).max(2000).pipe(identifierFreeText).optional(),
    experience: z.array(experienceInputSchema).max(8).default([]),
    skills: z.array(z.string().trim().min(1).max(80).pipe(identifierFreeText)).max(20).default([]),
    jobPosting: z.string().trim().min(1).max(6000).pipe(identifierFreeText).optional(),
  })
  .strict();

export const AISuggestionsOutputSchema = z
  .object({
    suggestions: z
      .array(
        z
          .object({
            section: z.enum(["profile", "experience", "skills"]),
            text: z.string().trim().min(1).max(1000),
            reason: z.string().trim().min(1).max(400),
            questions: z.array(z.string().trim().min(1).max(300)).max(3),
          })
          .strict(),
      )
      .max(8),
  })
  .strict();

export type AISuggestionsInput = z.infer<typeof AISuggestionsInputSchema>;
export type AISuggestionsOutput = z.infer<typeof AISuggestionsOutputSchema>;
