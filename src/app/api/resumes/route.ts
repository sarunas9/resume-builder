import { NextResponse } from "next/server"
import { createResume, getResumes } from "@/lib/actions"

export async function GET() {
  const resumes = await getResumes()
  return NextResponse.json(resumes)
}

export async function POST(request: Request) {
  const { title, sourceId } = await request.json()
  const resume = await createResume(title, sourceId)
  return NextResponse.json(resume)
}
