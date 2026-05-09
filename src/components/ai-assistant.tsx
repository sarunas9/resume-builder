"use client"

import { useState, useRef, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Sparkles, Send, Check, X } from "lucide-react"
import type { Resume, ProposedEdit } from "@/lib/types"

const MODELS = [
  { value: "gpt-4o-mini", label: "GPT-4o Mini" },
  { value: "gpt-4o", label: "GPT-4o" },
  { value: "gpt-4.1-mini", label: "GPT-4.1 Mini" },
  { value: "gpt-4.1-nano", label: "GPT-4.1 Nano" },
  { value: "o4-mini", label: "o4-mini" },
  { value: "o3-mini", label: "o3-mini" },
  { value: "gpt-5.4-mini", label: "GPT-5.4 Mini" },
  { value: "gpt-5.4", label: "GPT-5.4" },
]

type Message = {
  role: "user" | "assistant"
  content: string
  edits?: ProposedEdit[]
}

type AIAssistantProps = {
  resume: Resume | null
  references: Resume[]
  onApplyEdit: (edit: ProposedEdit) => Promise<void>
  coverLetter?: string
  onCoverLetterChange?: (value: string) => void
  coverJobTitle?: string
  coverJobDescription?: string
  enableCoverTab?: boolean
}

export default function AIAssistant({ resume, references, onApplyEdit, coverLetter = "", onCoverLetterChange, coverJobTitle, coverJobDescription, enableCoverTab = false }: AIAssistantProps) {
  const [model, setModel] = useState("gpt-4o-mini")
  const [messages, setMessages] = useState<Message[]>([])
  const [input, setInput] = useState("")
  const [loading, setLoading] = useState(false)
  const [pendingEdits, setPendingEdits] = useState<ProposedEdit[]>([])
  const bottomRef = useRef<HTMLDivElement>(null)
  const [activeTab, setActiveTab] = useState<"chat" | "job" | "cover">("chat")
  const [jobTitle, setJobTitle] = useState("")
  const [jobDesc, setJobDesc] = useState("")
  const [atsResult, setAtsResult] = useState<string>("")

  const parseAiJson = (text: string): { edits?: ProposedEdit[]; message?: string } => {
    const cleaned = String(text || "").trim()

    const attempts = [
      cleaned,
      cleaned.replace(/^```json\s*/i, "").replace(/```$/i, "").trim(),
      cleaned.replace(/^```\s*/i, "").replace(/```$/i, "").trim(),
    ]

    const firstBrace = cleaned.indexOf("{")
    const lastBrace = cleaned.lastIndexOf("}")
    if (firstBrace !== -1 && lastBrace !== -1 && lastBrace > firstBrace) {
      attempts.push(cleaned.slice(firstBrace, lastBrace + 1))
    }

    for (const candidate of attempts) {
      if (!candidate) continue
      try {
        return JSON.parse(candidate)
      } catch {}
    }

    return { edits: [], message: text }
  }

  const normalizeEdits = (raw: unknown): ProposedEdit[] => {
    if (!Array.isArray(raw)) return []
    return raw
      .flatMap((e) => {
        if (!e || typeof e !== "object") return []
        const rec = e as Record<string, unknown>
        const indexValue = rec.index
        const bulletIndexValue = rec.bulletIndex
        const index =
          typeof indexValue === "number"
            ? indexValue
            : typeof indexValue === "string" && indexValue.trim() !== "" && !Number.isNaN(Number(indexValue))
              ? Number(indexValue)
              : undefined
        const bulletIndex =
          typeof bulletIndexValue === "number"
            ? bulletIndexValue
            : typeof bulletIndexValue === "string" && bulletIndexValue.trim() !== "" && !Number.isNaN(Number(bulletIndexValue))
              ? Number(bulletIndexValue)
              : undefined

        const normalized: ProposedEdit = {
          action: (rec.action as ProposedEdit["action"]) || "update_field",
          section: String(rec.section || "").toLowerCase(),
          field: rec.field ? String(rec.field) : undefined,
          original: String(rec.original || ""),
          proposed: String(rec.proposed || ""),
          index,
          bulletIndex,
          item: rec.item && typeof rec.item === "object" ? (rec.item as Record<string, unknown>) : undefined,
        }
        return normalized.section ? [normalized] : []
      })
  }

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" })
  }, [messages, pendingEdits])

  const sendMessage = async () => {
    if (!input.trim() || !resume) return
    const userMsg: Message = { role: "user", content: input }
    setMessages((prev) => [...prev, userMsg])
    setInput("")
    setLoading(true)
    setPendingEdits([])

    try {
      const refContext = references.length > 0
        ? `\n\nReference CVs for context:\n${references.map((r) => JSON.stringify({ title: r.title, summary: r.summary, skills: r.skills, experience: r.experience }, null, 2)).join("\n\n")}`
        : ""

      const systemPrompt = `You are a resume/CV editing assistant. The user will ask you to make targeted edits to their resume.

Current resume data:
${JSON.stringify(resume, null, 2)}
${refContext}

IMPORTANT: Respond with a JSON object containing the edits. Format:
{
  "edits": [
    {
      "action": "update_field" | "add_item" | "add_bullet",
      "section": "summary" | "skills" | "experience" | "education" | "projects",
      "field": "summary" | "company" | "role" | "bullets" | "school" | "degree" | "field" | "coursework" | "name" | "description" | "skills",
      "index": null | number (for array items like experience entries),
      "original": "the original text",
      "proposed": "the proposed replacement text",
      "item": { "for add_item only": "structured object" }
    }
  ],
  "message": "Brief explanation of what was changed and why"
}

Rules:
- Do NOT auto-apply edits. Return them as proposed edits.
- Keep edits surgical and targeted.
- If user asks to REWRITE existing content, use action="update_field" and include correct index/field.
- If user asks to ADD a new work experience/project/education entry, use action="add_item" and put full structured object in item.
- If user asks to ADD a bullet to existing entry, use action="add_bullet" with section + index + proposed bullet text.
- Never replace the entire experience/projects arrays when user asked to add something.
- For bullets in update_field, include bulletIndex when replacing an existing bullet.`

      const resp = await fetch("/api/ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: [...messages, userMsg], system: systemPrompt, model }),
      })

      if (!resp.ok) throw new Error("AI request failed")

      const data = await resp.json()
      const parsed = parseAiJson(data.text)
      const edits = normalizeEdits(parsed.edits)

      const assistantMsg: Message = { role: "assistant", content: parsed.message || "", edits }
      setMessages((prev) => [...prev, assistantMsg])
      setPendingEdits(edits)
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : "Failed to get AI response"
      setMessages((prev) => [...prev, { role: "assistant", content: `Error: ${msg}` }])
    }
    setLoading(false)
  }

  const handleAccept = async (edit: ProposedEdit) => {
    await onApplyEdit(edit)
    setPendingEdits((prev) => prev.filter((e) => e !== edit))
  }

  const handleReject = (edit: ProposedEdit) => {
    setPendingEdits((prev) => prev.filter((e) => e !== edit))
  }

  const handleAcceptAll = async () => {
    for (const edit of pendingEdits) {
      await onApplyEdit(edit)
    }
    setPendingEdits([])
  }

  const handleRejectAll = () => {
    setPendingEdits([])
  }

  const handleAtsCheck = async () => {
    if (!jobDesc.trim() || !resume) return
    setLoading(true)
    setAtsResult("")
    try {
      const resp = await fetch("/api/ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: [{ role: "user", content: `Job Title: ${jobTitle}\n\nJob Description:\n${jobDesc}` }],
          model,
          system: `You are an ATS (Applicant Tracking System) resume checker. Compare the job description against this resume:

${JSON.stringify(resume, null, 2)}

Respond in this exact format:
Missing keywords:
- keyword1
- keyword2

Suggestions:
- suggestion1
- suggestion2`,
        }),
      })
      const data = await resp.json()
      setAtsResult(data.text)
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : "Failed to check"
      setAtsResult(`Error: ${msg}`)
    }
    setLoading(false)
  }

  const handleGenerateCoverLetter = async () => {
    const jd = coverJobDescription || jobDesc
    const jt = coverJobTitle || jobTitle
    if (!jd.trim() || !resume) return
    setLoading(true)
    try {
      const resp = await fetch("/api/ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: [{ role: "user", content: `Job Title: ${jt}\n\nJob Description:\n${jd}` }],
          model,
          system: `You are an expert cover letter writer. Write a concise, professional cover letter tailored to this job and resume.

Resume data:
${JSON.stringify(resume, null, 2)}

Requirements:
- Keep it to 3-5 short paragraphs.
- Use specific achievements and skills from the resume.
- Match language from the job description naturally.
- Return only the final cover letter text, no JSON, no markdown fences.`,
        }),
      })
      const data = await resp.json()
      onCoverLetterChange?.(String(data.text || ""))
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : "Failed to generate cover letter"
      onCoverLetterChange?.(`Error: ${msg}`)
    }
    setLoading(false)
  }

  const handleEditCoverLetter = async () => {
    if (!input.trim() || !coverLetter.trim() || !resume) return
    setLoading(true)
    try {
      const resp = await fetch("/api/ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: [{ role: "user", content: input }],
          model,
          system: `You are an expert cover letter editor. Edit this cover letter based on the user's request.

Current cover letter:
${coverLetter}

Resume data:
${JSON.stringify(resume, null, 2)}

Return ONLY the revised cover letter text. No JSON, no markdown fences, no explanation.`,
        }),
      })
      const data = await resp.json()
      onCoverLetterChange?.(String(data.text || ""))
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : "Failed to edit cover letter"
      setMessages((prev) => [...prev, { role: "assistant", content: `Error: ${msg}` }])
    }
    setLoading(false)
  }

  return (
    <div className="w-72 border-l border-border bg-sidebar flex flex-col h-full min-h-0 overflow-hidden">
      <div className="px-3 py-2 border-b border-border space-y-1.5">
        <div className="flex items-center gap-1.5">
          <Sparkles className="h-3.5 w-3.5" />
          <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">AI Assistant</span>
        </div>
        <Select value={model} onValueChange={(v) => v && setModel(v)}>
          <SelectTrigger className="h-6 text-[10px]">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {MODELS.map((m) => (
              <SelectItem key={m.value} value={m.value} className="text-[10px]">{m.label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="flex border-b border-border">
        <button
          className={`flex-1 text-[10px] py-1.5 font-medium uppercase tracking-wider ${activeTab === "chat" ? "text-foreground border-b-2 border-foreground" : "text-muted-foreground"}`}
          onClick={() => setActiveTab("chat")}
        >
          Chat
        </button>
        <button
          className={`flex-1 text-[10px] py-1.5 font-medium uppercase tracking-wider ${activeTab === "job" ? "text-foreground border-b-2 border-foreground" : "text-muted-foreground"}`}
          onClick={() => setActiveTab("job")}
        >
          Job Match
        </button>
        {enableCoverTab && (
          <button
            className={`flex-1 text-[10px] py-1.5 font-medium uppercase tracking-wider ${activeTab === "cover" ? "text-foreground border-b-2 border-foreground" : "text-muted-foreground"}`}
            onClick={() => setActiveTab("cover")}
          >
            Cover Letter
          </button>
        )}
      </div>

      {activeTab === "job" ? (
        <div className="flex-1 min-h-0 flex flex-col p-3 space-y-3 overflow-y-auto">
          <div className="space-y-1.5">
            <label className="text-[10px] text-muted-foreground uppercase tracking-wider font-semibold">Job Title</label>
            <input
              value={jobTitle}
              onChange={(e) => setJobTitle(e.target.value)}
              placeholder="e.g. Senior Product Designer"
              className="w-full h-7 text-xs px-2 border border-border rounded bg-background"
            />
          </div>
          <div className="space-y-1.5 flex-1">
            <label className="text-[10px] text-muted-foreground uppercase tracking-wider font-semibold">Job Description</label>
            <textarea
              value={jobDesc}
              onChange={(e) => setJobDesc(e.target.value)}
              placeholder="Paste job description here..."
              className="w-full flex-1 text-xs p-2 border border-border rounded bg-background resize-none min-h-[120px] overflow-y-auto [field-sizing:fixed]"
              rows={8}
            />
          </div>
          <Button size="sm" className="h-7 text-xs gap-1" onClick={handleAtsCheck} disabled={loading || !jobDesc.trim()}>
            <Sparkles className="h-3 w-3" /> Check Match
          </Button>
          {atsResult && (
            <div className="text-xs whitespace-pre-wrap text-muted-foreground bg-background border border-border rounded p-2 max-h-[300px] overflow-y-auto">
              {atsResult}
            </div>
          )}
        </div>
      ) : activeTab === "cover" && enableCoverTab ? (
        <div className="flex-1 min-h-0 flex flex-col p-3 space-y-3 overflow-y-auto">
          <div className="space-y-1.5">
            <label className="text-[10px] text-muted-foreground uppercase tracking-wider font-semibold">Ask AI to Edit</label>
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="e.g. Make it more formal, add a paragraph about my leadership experience..."
              className="w-full text-xs p-2 border border-border rounded bg-background resize-none min-h-[80px] overflow-y-auto [field-sizing:fixed]"
              rows={3}
            />
          </div>
          <div className="flex gap-2">
            <Button size="sm" className="h-7 text-xs gap-1 flex-1" onClick={handleEditCoverLetter} disabled={loading || !input.trim() || !coverLetter.trim()}>
              <Sparkles className="h-3 w-3" /> Edit
            </Button>
            <Button size="sm" className="h-7 text-xs gap-1 flex-1" onClick={handleGenerateCoverLetter} disabled={loading || !resume}>
              <Sparkles className="h-3 w-3" /> Generate
            </Button>
          </div>
          <div className="space-y-1.5 flex-1 min-h-[180px]">
            <label className="text-[10px] text-muted-foreground uppercase tracking-wider font-semibold">Preview</label>
            <div className="text-xs whitespace-pre-wrap text-muted-foreground bg-background border border-border rounded p-2 max-h-[300px] overflow-y-auto min-h-[120px]">
              {coverLetter || "Enter job details in the editor and click Generate to create a cover letter."}
            </div>
          </div>
        </div>
      ) : (
        <>
          <div className="flex-1 min-h-0 overflow-y-auto p-3 space-y-3">
            {messages.length === 0 && !pendingEdits.length && (
              <div className="text-xs text-muted-foreground text-center">
                Ask AI to rewrite sections, improve bullets, or tailor your CV.
              </div>
            )}
            {messages.map((m, i) => (
              <div key={i} className={`text-xs ${m.role === "user" ? "text-foreground font-medium" : "text-muted-foreground"}`}>
                <div className="whitespace-pre-wrap">{m.content}</div>
              </div>
            ))}
            {loading && <div className="text-xs text-muted-foreground animate-pulse">Thinking...</div>}
            <div ref={bottomRef} />
          </div>

          {pendingEdits.length > 0 && (
            <div className="border-t border-border p-3 space-y-2 max-h-[300px] overflow-y-auto">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                  Proposed edits ({pendingEdits.length})
                </span>
                <div className="flex gap-1">
                  <Button variant="ghost" size="icon" className="h-5 w-5" onClick={handleAcceptAll}>
                    <Check className="h-3 w-3 text-green-500" />
                  </Button>
                  <Button variant="ghost" size="icon" className="h-5 w-5" onClick={handleRejectAll}>
                    <X className="h-3 w-3 text-destructive" />
                  </Button>
                </div>
              </div>
              {pendingEdits.map((edit, i) => (
                <div key={i} className="border border-border rounded p-2 space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-medium uppercase text-muted-foreground">{edit.section}</span>
                    <div className="flex gap-1">
                      <Button variant="ghost" size="icon" className="h-4 w-4" onClick={() => handleAccept(edit)}>
                        <Check className="h-2.5 w-2.5 text-green-500" />
                      </Button>
                      <Button variant="ghost" size="icon" className="h-4 w-4" onClick={() => handleReject(edit)}>
                        <X className="h-2.5 w-2.5 text-destructive" />
                      </Button>
                    </div>
                  </div>
                  <div className="text-[10px] line-through text-destructive/70">{String(edit.original ?? "").slice(0, 100)}</div>
                  <div className="text-[10px] text-green-600">{String(edit.proposed ?? "").slice(0, 100)}</div>
                </div>
              ))}
            </div>
          )}

          <div className="border-t border-border p-3">
            <div className="flex gap-1">
              <Textarea
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault()
                    sendMessage()
                  }
                }}
                placeholder="e.g. Make summary more concise..."
                className="min-h-[32px] max-h-36 text-xs py-1.5 resize-none flex-1 overflow-y-auto [field-sizing:fixed]"
                rows={2}
              />
              <Button variant="default" size="icon" className="h-8 w-8 shrink-0" onClick={sendMessage} disabled={loading || !resume}>
                <Send className="h-3.5 w-3.5" />
              </Button>
            </div>
          </div>
        </>
      )}
    </div>
  )
}
