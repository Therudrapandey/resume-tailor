import { NextResponse } from "next/server";
import { describeError } from "./errors";

const fail = (error: string, status: number) => NextResponse.json({ error }, { status });

/**
 * Rejects requests sent by other websites. Every call spends API credits, and without this any page
 * open in the same browser could post to a locally running server.
 */
export function rejectForeignRequest(req: Request): NextResponse | null {
  if (!req.headers.get("content-type")?.startsWith("application/json")) {
    return fail("Send the request as application/json.", 415);
  }
  const origin = req.headers.get("origin");
  if (origin && (!URL.canParse(origin) || new URL(origin).host !== req.headers.get("host"))) {
    return fail("Requests from other sites are not allowed.", 403);
  }
  return null;
}

export function errorResponse(err: unknown): NextResponse {
  const { error, status } = describeError(err);
  return fail(error, status);
}
