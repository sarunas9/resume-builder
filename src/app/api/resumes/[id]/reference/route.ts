import { NextResponse } from "next/server"
import { setReference } from "@/lib/actions"

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const { isReference } = await request.json()
  await setReference(id, isReference)
  return NextResponse.json({ success: true })
}
