import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import type { z } from "zod";
import { TailorError } from "./errors";
import { TailorResultSchema, type TailorResult } from "./schema";

// One retry and a 50-second limit per try keep a stuck request inside the routes' 120 seconds
const client = new Anthropic({ timeout: 50_000, maxRetries: 1 }); // reads ANTHROPIC_API_KEY (or an `ant auth login` profile)

export const MODEL = "claude-opus-5-5";

const SYSTEM_PROMPT = `You are an expert technical recruiter and resume coach.
You compare a candidate's resume with a job description and help them tailor the resume for that job.

Rules:
- Never invent experience, employers, degrees, metrics or skills the resume does not support. Rewrites may rephrase, reorder, sharpen and surface relevant detail, but must stay truthful. If a bullet would benefit from a number the resume doesn't give, use a placeholder like "[X%]" so the candidate fills in the real value.
- Score the ORIGINAL resume, not your rewrite. 85+ means a strong fit, 60-84 a reasonable fit with gaps, below 60 a weak fit.
- Pick the 3-6 bullets whose rewrite would most improve the fit. Use strong action verbs and mirror the job's wording where it is honest to do so.
- Keep tips practical and specific (a course, a project idea, how to phrase adjacent experience).
- Write in clear, plain English.`;

/** Sends one request and returns the reply in the shape of `schema`, or throws a `TailorError` that is safe to show. */
export async function askClaude<Schema extends z.ZodType>(
  schema: Schema,
  system: string | Anthropic.Beta.BetaTextBlockParam[],
  content: string,
): Promise<z.infer<Schema>> {
  const response = await client.beta.messages.parse({
    model: MODEL,
    max_tokens: 16000,
    // On a safety-classifier refusal, the API retries on Anthropic's recommended fallback model.
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    output_config: { effort: "medium", format: betaZodOutputFormat(schema) },
    system,
    messages: [{ role: "user", content }],
  });

  if (response.stop_reason === "refusal") {
    throw new TailorError("The model declined this request. Try removing unusual content and retry.", 422);
  }
  if (response.stop_reason === "max_tokens") {
    throw new TailorError("The response was cut off. Try a shorter resume or job description.", 502);
  }
  if (!response.parsed_output) {
    throw new TailorError("Could not parse the model's response. Please try again.", 502);
  }
  const { input_tokens, cache_read_input_tokens, cache_creation_input_tokens, output_tokens } = response.usage;
  console.log(
    `Claude: ${input_tokens} new, ${cache_creation_input_tokens ?? 0} cache-written, ${cache_read_input_tokens ?? 0} cache-read input tokens, ${output_tokens} output tokens`,
  );
  return response.parsed_output;
}

export async function tailorResume(resume: string, jobDescription: string): Promise<TailorResult> {
  const result = await askClaude(
    TailorResultSchema,
    SYSTEM_PROMPT,
    `<resume>\n${resume}\n</resume>\n\n<job_description>\n${jobDescription}\n</job_description>\n\nAnalyse the fit and tailor the resume for this job.`,
  );
  return { ...result, matchScore: Math.max(0, Math.min(100, Math.round(result.matchScore))) };
}
