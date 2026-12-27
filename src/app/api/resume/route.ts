import { NextResponse } from "next/server";
import { buildResume } from "@/lib/build-resume";
import { errorResponse, rejectForeignRequest } from "@/lib/http";
import { renderResumePdf } from "@/lib/resume-pdf";
import { ResumeRequestSchema } from "@/lib/resume-schema";

export const maxDuration = 120;

/** Lets a client check that the server is up without spending credits. */
export async function GET() {
  return NextResponse.json({ service: "resume-tailor" });
}

/** Takes structured resume facts and a job, returns a tailored resume as data and as a base64 PDF. */
export async function POST(req: Request) {
  const rejected = rejectForeignRequest(req);
  if (rejected) return rejected;

  const input = ResumeRequestSchema.safeParse(await req.json().catch(() => null));
  if (!input.success) {
    const issue = input.error.issues[0];
    return NextResponse.json({ error: `${issue?.path.join(".") || "body"}: ${issue?.message}` }, { status: 400 });
  }

  try {
    const result = await buildResume(input.data.profile, input.data.job);
    const pdf = await renderResumePdf(result.resume);
    return NextResponse.json({ ...result, pdf: pdf.toString("base64") });
  } catch (err) {
    return errorResponse(err);
  }
}
