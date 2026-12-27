import Anthropic from "@anthropic-ai/sdk";
import { NextResponse } from "next/server";
import { TailorRequestSchema } from "@/lib/schema";
import { TailorError, tailorResume } from "@/lib/tailor";

export const maxDuration = 120; // seconds; the analysis can take a while

export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Request body must be JSON." }, { status: 400 });
  }

  const input = TailorRequestSchema.safeParse(body);
  if (!input.success) {
    return NextResponse.json({ error: input.error.issues[0]?.message ?? "Invalid input." }, { status: 400 });
  }

  try {
    const result = await tailorResume(input.data.resume, input.data.jobDescription);
    return NextResponse.json(result);
  } catch (err) {
    if (err instanceof TailorError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    if (err instanceof Anthropic.AuthenticationError || err instanceof Anthropic.CredentialsError) {
      console.error(err);
      return NextResponse.json(
        { error: "Server is missing a valid Anthropic API key. See the README." },
        { status: 500 },
      );
    }
    if (err instanceof Anthropic.RateLimitError) {
      return NextResponse.json({ error: "Too many requests right now. Try again in a minute." }, { status: 429 });
    }
    if (err instanceof Anthropic.APIError) {
      console.error(err);
      return NextResponse.json({ error: "The AI service returned an error. Please retry." }, { status: 502 });
    }
    console.error(err);
    return NextResponse.json({ error: "Something went wrong." }, { status: 500 });
  }
}
