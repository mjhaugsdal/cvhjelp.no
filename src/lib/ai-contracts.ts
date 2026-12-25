import { z } from "zod";

const experienceInputSchema = z
  .object({
    role: z.string().trim().min(1).max(120),
    description: z.string().trim().min(1).max(800),
  })
  .strict();

export const AISuggestionsInputSchema = z
  .object({
    task: z.enum(["review", "rewrite"]),
    targetRole: z.string().trim().min(1).max(120).optional(),
    profile: z.string().trim().min(1).max(2000).optional(),
    experience: z.array(experienceInputSchema).max(8).default([]),
    skills: z.array(z.string().trim().min(1).max(80)).max(20).default([]),
    jobPosting: z.string().trim().min(1).max(6000).optional(),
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
