import mongoose from "mongoose";
import { ConfigError, connectDB } from "./db";

export class HttpError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

/** Wraps a route handler: connects to MongoDB and turns thrown errors into JSON responses. */
export function handler<A extends unknown[]>(fn: (...args: A) => Promise<Response>) {
  return async (...args: A): Promise<Response> => {
    try {
      await connectDB();
      return await fn(...args);
    } catch (err) {
      if (err instanceof HttpError) return Response.json({ error: err.message }, { status: err.status });
      if (err instanceof ConfigError) return Response.json({ error: err.message, setup: true }, { status: 503 });
      if (err instanceof mongoose.Error.ValidationError) return Response.json({ error: err.message }, { status: 400 });
      console.error(err);
      const message = err instanceof Error ? err.message : "Unexpected error";
      return Response.json({ error: message }, { status: 500 });
    }
  };
}

export function objectId(id: string): mongoose.Types.ObjectId {
  if (!mongoose.isValidObjectId(id)) throw new HttpError(404, "Not found");
  return new mongoose.Types.ObjectId(id);
}

export async function readJson<T = Record<string, unknown>>(req: Request): Promise<T> {
  try {
    return (await req.json()) as T;
  } catch {
    throw new HttpError(400, "Invalid JSON body");
  }
}
