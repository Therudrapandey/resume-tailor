import Anthropic from "@anthropic-ai/sdk";

/** An error whose message is safe to show to the user. */
export class TailorError extends Error {
  constructor(
    message: string,
    public status = 500,
  ) {
    super(message);
  }
}

/** Turns anything thrown while tailoring into a readable message and a matching HTTP status. */
export function describeError(err: unknown): { error: string; status: number } {
  if (err instanceof TailorError) return { error: err.message, status: err.status };
  if (err instanceof Anthropic.APIError && /credit balance/i.test(err.message)) {
    return { error: "The Claude API account is out of credits.", status: 402 };
  }
  console.error(err);
  if (err instanceof Anthropic.AuthenticationError || err instanceof Anthropic.CredentialsError) {
    return { error: "The server isn't signed in to the Claude API. See the README.", status: 500 };
  }
  if (err instanceof Anthropic.RateLimitError) return { error: "Too many requests right now. Try again in a minute.", status: 429 };
  if (err instanceof Anthropic.APIConnectionError) return { error: "Couldn't reach the AI service in time. Please retry.", status: 504 };
  if (err instanceof Anthropic.APIError) return { error: "The AI service returned an error. Please retry.", status: 502 };
  return { error: "Something went wrong.", status: 500 };
}
