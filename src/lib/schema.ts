import { z } from "zod";

/** Shape of the analysis Claude returns. Shared by the API route and the UI. */
export const TailorResultSchema = z.object({
  matchScore: z
    .number()
    .int()
    .describe("How well the ORIGINAL resume fits the job, 0-100."),
  verdict: z
    .string()
    .describe("One or two sentences summarising the fit, written to the candidate."),
  matchedSkills: z
    .array(z.string())
    .describe("Skills/keywords from the job description that the resume already shows."),
  missingSkills: z
    .array(
      z.object({
        skill: z.string(),
        importance: z.enum(["required", "nice-to-have"]),
        tip: z
          .string()
          .describe("How the candidate could honestly close or address this gap."),
      }),
    )
    .describe("Skills the job asks for that the resume does not show."),
  tailoredSummary: z
    .string()
    .describe("A rewritten 2-4 sentence professional summary aimed at this job."),
  rewrittenBullets: z
    .array(
      z.object({
        original: z.string(),
        improved: z.string(),
        why: z.string().describe("Short reason the new version is stronger for this job."),
      }),
    )
    .describe("The most impactful resume bullets, rewritten for this job."),
  atsKeywords: z
    .array(z.string())
    .describe("Exact keywords to include so applicant tracking systems pick the resume up."),
});

export type TailorResult = z.infer<typeof TailorResultSchema>;

export const TailorRequestSchema = z.object({
  resume: z.string().trim().min(100, "Resume looks too short (min 100 characters).").max(30_000),
  jobDescription: z
    .string()
    .trim()
    .min(100, "Job description looks too short (min 100 characters).")
    .max(30_000),
});
