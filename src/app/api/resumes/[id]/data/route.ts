import { NextResponse } from "next/server"
import { updateResumeData } from "@/lib/actions"

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const body = await request.json()
  const resume = await updateResumeData(id, body)
  return NextResponse.json(resume)
}
