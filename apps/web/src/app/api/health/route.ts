import { NextResponse } from "next/server";

export async function GET() {
  return NextResponse.json({
    status: "ok",
    service: "@worksphere/web",
    timestamp: new Date().toISOString(),
  });
}
