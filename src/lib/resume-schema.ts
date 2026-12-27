import { z } from "zod";

const text = z.string().trim().min(1).max(2_000);

/** The candidate's real facts. The tailored resume may only use what is in here. */
export const ProfileSchema = z
  .object({
    name: text,
    contact: z.array(text).max(8),
    summary: text,
    skills: z.array(z.object({ group: text, items: z.array(text).min(1).max(40) })).max(15),
    experience: z
      .array(
        z.object({
          company: text,
          title: text,
          dates: text,
          facts: z.array(z.object({ id: text, text })).min(1).max(15),
        }),
      )
      .min(1)
      .max(10),
    education: z.array(text).max(6),
    achievements: z.array(text).max(10),
  })
  .refine(
    ({ experience }) => {
      const ids = experience.flatMap((role) => role.facts.map((fact) => fact.id));
      return new Set(ids).size === ids.length;
    },
    { message: "Every fact needs its own id." },
  );

export const ResumeRequestSchema = z.object({
  profile: ProfileSchema,
  job: z.object({
    title: text,
    company: text,
    description: z.string().trim().min(100, "Job description looks too short (min 100 characters).").max(30_000),
  }),
});

/** What Claude returns. It is checked against the profile before anything is used. */
export const ResumeDraftSchema = z.object({
  matchScore: z.number().int().describe("How well the candidate's real facts fit the job, 0-100."),
  missing: z.array(z.string()).describe("Short names of skills the job requires that the facts do not show."),
  summary: z.string().describe("Professional summary for this job, 2-3 sentences, at most 70 words."),
  skills: z.array(z.string()).describe("Skills copied exactly from the candidate's list, most relevant to the job first."),
  bullets: z
    .array(z.object({ factId: z.string(), text: z.string() }))
    .describe("Resume bullets, most relevant to the job first. Each one rewords exactly one fact."),
});

export type Profile = z.infer<typeof ProfileSchema>;
export type Job = z.infer<typeof ResumeRequestSchema>["job"];
export type ResumeDraft = z.infer<typeof ResumeDraftSchema>;

export type Resume = Omit<Profile, "experience"> & {
  experience: { company: string; title: string; dates: string; bullets: string[] }[];
};
