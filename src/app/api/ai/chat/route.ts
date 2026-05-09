import { NextResponse } from "next/server"

type ChatMessage = {
  role: "user" | "assistant" | "system"
  content: string
}

export async function POST(request: Request) {
  try {
    const { messages, system, model } = await request.json()

    const apiKey = process.env.OPENAI_API_KEY
    if (!apiKey) {
      return NextResponse.json({ text: "OpenAI API key not configured. Set OPENAI_API_KEY in .env.local" }, { status: 200 })
    }

    const body: Record<string, unknown> = {
      model: model || "gpt-4o-mini",
      messages: [
        ...(system ? [{ role: "system" as const, content: system }] : []),
        ...messages.map((m: ChatMessage) => ({ role: m.role, content: m.content })),
      ],
      max_tokens: 2000,
      temperature: 0.7,
    }

    const resp = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify(body),
    })

    if (!resp.ok) {
      const err = await resp.text()
      console.error("OpenAI API error:", err)
      let detail = `AI service error: ${resp.status}`
      try {
        const parsed = JSON.parse(err)
        detail = `AI error: ${parsed.error?.message || resp.status}`
      } catch {}
      return NextResponse.json({ text: detail }, { status: 200 })
    }

    const data = await resp.json()
    return NextResponse.json({ text: data.choices[0].message.content })
  } catch (e: unknown) {
    console.error("AI chat error:", e)
    const msg = e instanceof Error ? e.message : "Unknown error"
    return NextResponse.json({ text: `Error: ${msg}` }, { status: 200 })
  }
}
