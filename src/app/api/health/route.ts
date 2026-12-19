import { NextResponse } from "next/server";
import { getDefaultAgentModel, isFalConfigured } from "@/lib/fal-client";
import type { HealthStatus } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const payload: HealthStatus = {
    falConfigured: isFalConfigured(),
    defaultAgentModel: getDefaultAgentModel() ?? null,
    demoAvailable: true,
  };
  return NextResponse.json(payload);
}
