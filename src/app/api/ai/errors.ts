import Anthropic from "@anthropic-ai/sdk";
import { HttpError } from "@/lib/api";
import { aiEnabled } from "@/lib/ai";

export function requireAi() {
  if (!aiEnabled()) throw new HttpError(400, "AI features are off. Add ANTHROPIC_API_KEY to .env.local and restart the app.");
}

/** Turn Anthropic SDK errors into friendly HTTP errors. */
export function aiError(err: unknown): never {
  if (err instanceof Anthropic.AuthenticationError) throw new HttpError(502, "The Anthropic API key is invalid.");
  if (err instanceof Anthropic.PermissionDeniedError) throw new HttpError(502, "The Anthropic API key doesn't have access to this model.");
  if (err instanceof Anthropic.RateLimitError) throw new HttpError(429, "Claude is rate limited right now. Try again in a minute.");
  if (err instanceof Anthropic.BadRequestError) throw new HttpError(400, `Claude couldn't process this: ${err.message}`);
  if (err instanceof Anthropic.APIConnectionError) throw new HttpError(502, "Couldn't reach Claude. Check the internet connection.");
  if (err instanceof Anthropic.APIError) throw new HttpError(502, "Claude is temporarily unavailable. Try again shortly.");
  throw err;
}
