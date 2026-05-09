"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Sparkles } from "lucide-react"
import type { CoverLetter, Resume } from "@/lib/types"

type CoverLetterAssistantProps = {
  letter: CoverLetter | null
  resumes: Resume[]
  onUpdate: (data: Partial<CoverLetter>) => Promise<void>
}

export default function CoverLetterAssistant({ letter, resumes, onUpdate }: CoverLetterAssistantProps) {
  const [model, setModel] = useState("gpt-4o-mini")
  const [instruction, setInstruction] = useState("")
  const [loading, setLoading] = useState(false)

  const selectedResume = resumes.find((r) => r.id === letter?.resumeId) || null

  const handleGenerate = async () => {
    if (!letter || (!letter.jobDescription.trim() && !selectedResume)) return
    setLoading(true)
    try {
      const resp = await fetch("/api/ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: [
            {
              role: "user",
              content: `Job Title: ${letter.jobTitle}\n\nJob Description:\n${letter.jobDescription}`,
            },
          ],
          model,
          system: `You are an expert cover letter writer. Write a professional cover letter.

Use this resume context when provided:
${selectedResume ? JSON.stringify(selectedResume, null, 2) : "No resume selected. Use only job description."}

Requirements:
- 3-5 short paragraphs
- specific and concrete
- no markdown, no JSON
- return only the final cover letter text`,
        }),
      })
      if (!resp.ok) throw new Error("Failed to generate")
      const data = await resp.json()
      await onUpdate({ content: String(data.text || "") })
    } catch (e) {
      console.error(e)
    }
    setLoading(false)
  }

  const handleEdit = async () => {
    if (!letter || !letter.content.trim() || !instruction.trim()) return
    setLoading(true)
    try {
      const resp = await fetch("/api/ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: [{ role: "user", content: instruction }],
          model,
          system: `You are an expert cover letter editor. Edit the cover letter based on the instruction.

Current cover letter:
${letter.content}

Resume context:
${selectedResume ? JSON.stringify(selectedResume, null, 2) : "No resume selected"}

Return only the revised cover letter text.`,
        }),
      })
      if (!resp.ok) throw new Error("Failed to edit")
      const data = await resp.json()
      await onUpdate({ content: String(data.text || "") })
      setInstruction("")
    } catch (e) {
      console.error(e)
    }
    setLoading(false)
  }

  if (!letter) {
    return (
      <div className="w-72 border-l border-border bg-sidebar flex items-center justify-center text-xs text-muted-foreground p-4">
        Select or create a cover letter
      </div>
    )
  }

  return (
    <div className="w-72 border-l border-border bg-sidebar flex flex-col h-full min-h-0 overflow-hidden">
      <div className="px-3 py-2 border-b border-border space-y-1.5">
        <div className="flex items-center gap-1.5">
          <Sparkles className="h-3.5 w-3.5" />
          <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Cover Letter AI</span>
        </div>
        <Select value={model} onValueChange={(v) => v && setModel(v)}>
          <SelectTrigger className="h-6 text-[10px]">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="gpt-4o-mini" className="text-[10px]">GPT-4o Mini</SelectItem>
            <SelectItem value="gpt-4o" className="text-[10px]">GPT-4o</SelectItem>
            <SelectItem value="gpt-4.1-mini" className="text-[10px]">GPT-4.1 Mini</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="flex-1 min-h-0 overflow-y-auto p-3 space-y-3">
        <div className="space-y-1.5">
          <label className="text-[10px] text-muted-foreground uppercase tracking-wider font-semibold">Resume Context</label>
          <Select value={letter.resumeId || "none"} onValueChange={(v) => onUpdate({ resumeId: v === "none" ? null : v })}>
            <SelectTrigger className="h-7 text-xs">
              <SelectValue placeholder="Choose resume" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="none" className="text-xs">No resume</SelectItem>
              {resumes.map((r) => (
                <SelectItem key={r.id} value={r.id} className="text-xs">{r.title}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <Button size="sm" className="h-7 text-xs gap-1 w-full" onClick={handleGenerate} disabled={loading || (!letter.jobDescription.trim() && !selectedResume)}>
          <Sparkles className="h-3 w-3" /> Generate from Job + Resume
        </Button>

        <div className="space-y-1.5">
          <label className="text-[10px] text-muted-foreground uppercase tracking-wider font-semibold">Ask AI to Edit</label>
          <Textarea
            value={instruction}
            onChange={(e) => setInstruction(e.target.value)}
            placeholder="e.g. Make it more concise and formal"
            className="min-h-[84px] text-xs"
            rows={4}
          />
        </div>

        <Button size="sm" className="h-7 text-xs gap-1 w-full" onClick={handleEdit} disabled={loading || !instruction.trim() || !letter.content.trim()}>
          <Sparkles className="h-3 w-3" /> Edit Current Letter
        </Button>
      </div>
    </div>
  )
}
