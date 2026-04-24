import { getLiveStats } from "@/src/app/actions/stats";
import { NextResponse } from "next/server";

export async function GET() {
  try {
    const data = await getLiveStats();
    return NextResponse.json(data);
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to fetch live stats" },
      { status: 500 }
    );
  }
}