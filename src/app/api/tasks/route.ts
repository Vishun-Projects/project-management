import { NextResponse } from "next/server";
import { getTasks } from "@/app/actions";

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const projectId = searchParams.get("projectId") || undefined;

  const summary = searchParams.get("summary") === "true";
  
  try {
    const tasks = await getTasks(projectId, summary);
    return NextResponse.json(tasks);
  } catch (error) {
    return NextResponse.json({ error: "Failed to fetch tasks" }, { status: 500 });
  }
}
