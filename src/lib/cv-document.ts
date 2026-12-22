import { z } from "zod";

const stableIdSchema = z.uuid();

const experienceSchema = z.object({
  id: stableIdSchema,
  employer: z.string().trim().min(1),
  role: z.string().trim().min(1),
  location: z.string().trim().min(1).optional(),
  startDate: z.string().trim().min(1).optional(),
  endDate: z.string().trim().min(1).optional(),
  description: z.string().trim().min(1).optional(),
});

const educationSchema = z.object({
  id: stableIdSchema,
  institution: z.string().trim().min(1),
  qualification: z.string().trim().min(1),
  startDate: z.string().trim().min(1).optional(),
  endDate: z.string().trim().min(1).optional(),
  description: z.string().trim().min(1).optional(),
});

const skillSchema = z.object({
  id: stableIdSchema,
  name: z.string().trim().min(1),
  level: z.string().trim().min(1).optional(),
});

const languageSkillSchema = z.object({
  id: stableIdSchema,
  name: z.string().trim().min(1),
  proficiency: z.string().trim().min(1).optional(),
});

const certificateSchema = z.object({
  id: stableIdSchema,
  name: z.string().trim().min(1),
  issuer: z.string().trim().min(1).optional(),
  date: z.string().trim().min(1).optional(),
});

const courseSchema = z.object({
  id: stableIdSchema,
  name: z.string().trim().min(1),
  provider: z.string().trim().min(1).optional(),
  date: z.string().trim().min(1).optional(),
});

export const CVDocumentSchema = z.object({
  version: z.literal(1),
  content: z.object({
    language: z.string().trim().min(2).max(35),
    targetRole: z.string().trim().min(1).optional(),
    jobPosting: z.string().trim().min(1).optional(),
    occupationCategory: z.string().trim().min(1).optional(),
    personalDetails: z
      .object({
        fullName: z.string().trim().min(1).optional(),
        email: z.email().optional(),
        phone: z.string().trim().min(1).optional(),
        location: z.string().trim().min(1).optional(),
        photo: z.string().trim().min(1).optional(),
      })
      .optional(),
    profile: z.string().trim().min(1).optional(),
    experience: z.array(experienceSchema).default([]),
    education: z.array(educationSchema).default([]),
    skills: z.array(skillSchema).default([]),
    languages: z.array(languageSkillSchema).default([]),
    certificates: z.array(certificateSchema).default([]),
    courses: z.array(courseSchema).default([]),
  }),
  presentation: z.object({
    templateId: z.string().trim().min(1),
  }),
});

export type CVDocument = z.infer<typeof CVDocumentSchema>;
