import { NextResponse } from "next/server"
import { duplicateResume } from "@/lib/actions"

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const { title } = await request.json()
  const resume = await duplicateResume(id, title)
  return NextResponse.json(resume)
}
