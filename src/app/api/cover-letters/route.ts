import { NextResponse } from "next/server"
import { getCoverLetters, createCoverLetter } from "@/lib/actions"

export async function GET() {
  try {
    const letters = await getCoverLetters()
    return NextResponse.json(letters)
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : "Failed to fetch cover letters"
    return NextResponse.json({ error: msg, letters: [] }, { status: 500 })
  }
}

export async function POST(request: Request) {
  try {
    const { title } = await request.json()
    const letter = await createCoverLetter(title)
    return NextResponse.json(letter)
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : "Failed to create cover letter"
    const lower = msg.toLowerCase()
    if (lower.includes("p2021") || lower.includes("no such table") || lower.includes("coverletter")) {
      return NextResponse.json(
        {
          error: "Cover letter table is missing in your local DB. Run: npx prisma db push, then restart dev server.",
        },
        { status: 500 }
      )
    }
    return NextResponse.json({ error: msg }, { status: 500 })
  }
}
