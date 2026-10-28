import { connection } from "next/server";
import { aiEnabled } from "@/lib/ai";

export async function GET() {
  await connection(); // read the env var per request, not at build time
  return Response.json({ enabled: aiEnabled() });
}
