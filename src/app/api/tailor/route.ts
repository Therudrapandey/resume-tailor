import { NextResponse } from "next/server";
import { errorResponse, rejectForeignRequest } from "@/lib/http";
import { TailorRequestSchema } from "@/lib/schema";
import { tailorResume } from "@/lib/tailor";

export const maxDuration = 120; // seconds; the analysis can take a while

export async function POST(req: Request) {
  const rejected = rejectForeignRequest(req);
  if (rejected) return rejected;

  const input = TailorRequestSchema.safeParse(await req.json().catch(() => null));
  if (!input.success) {
    return NextResponse.json({ error: input.error.issues[0]?.message ?? "Invalid input." }, { status: 400 });
  }

  try {
    return NextResponse.json(await tailorResume(input.data.resume, input.data.jobDescription));
  } catch (err) {
    return errorResponse(err);
  }
}
