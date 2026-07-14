import { NextResponse } from "next/server";
import { getConnectionsStatus } from "@/lib/connections-status";

export const runtime = "nodejs";

export async function GET() {
  return NextResponse.json(getConnectionsStatus());
}
