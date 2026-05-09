import { NextResponse } from "next/server"
import { deleteCoverLetter, renameCoverLetter, updateCoverLetterData, duplicateCoverLetter } from "@/lib/actions"

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const body = await request.json()
  if (body.title) {
    await renameCoverLetter(id, body.title)
  }
  if (body.content !== undefined || body.jobTitle !== undefined || body.jobDescription !== undefined || body.resumeId !== undefined) {
    await updateCoverLetterData(id, body)
  }
  return NextResponse.json({ success: true })
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  await deleteCoverLetter(id)
  return NextResponse.json({ success: true })
}

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const body = await request.json()
  if (body.duplicate) {
    const letter = await duplicateCoverLetter(id, body.title)
    return NextResponse.json(letter)
  }
  return NextResponse.json({ success: true })
}
