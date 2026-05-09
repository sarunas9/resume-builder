import { NextResponse } from "next/server"
import { getResume, renameResume, deleteResume } from "@/lib/actions"

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const resume = await getResume(id)
  if (!resume) return NextResponse.json({ error: "Not found" }, { status: 404 })
  return NextResponse.json(resume)
}

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const body = await request.json()
  if (body.title) {
    await renameResume(id, body.title)
  }
  return NextResponse.json({ success: true })
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  await deleteResume(id)
  return NextResponse.json({ success: true })
}
