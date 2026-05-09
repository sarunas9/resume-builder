"use client"

import { useState, useEffect, useCallback } from "react"
import Sidebar from "@/components/sidebar"
import CoverLetterSidebar from "@/components/cover-letter-sidebar"
import Editor from "@/components/editor"
import CoverLetterEditor from "@/components/cover-letter-editor"
import ExportSettings from "@/components/export-settings"
import AIAssistant from "@/components/ai-assistant"
import CoverLetterAssistant from "@/components/cover-letter-assistant"
import ResumePreview from "@/components/resume-preview"
import CoverLetterPreview from "@/components/cover-letter-preview"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import type { Resume, ProposedEdit, CoverLetter } from "@/lib/types"
import { DEFAULT_SETTINGS } from "@/lib/types"

export default function Home() {
  const [viewMode, setViewMode] = useState<"resume" | "cover-letter">("resume")
  const [resumes, setResumes] = useState<Resume[]>([])
  const [activeId, setActiveId] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [exportOpen, setExportOpen] = useState(false)
  const [exportType, setExportType] = useState<"resume" | "cover-letter">("resume")

  // Cover letters state
  const [coverLetters, setCoverLetters] = useState<CoverLetter[]>([])
  const [activeCoverLetterId, setActiveCoverLetterId] = useState<string | null>(null)

  const activeResume = resumes.find((r) => r.id === activeId) || null
  const activeCoverLetter = coverLetters.find((l) => l.id === activeCoverLetterId) || null

  // Fetch resumes
  const fetchResumes = useCallback(async () => {
    try {
      const resp = await fetch("/api/resumes")
      const data = await resp.json()
      setResumes(data)
      if (data.length > 0 && !activeId) {
        setActiveId(data[0].id)
      }
    } catch (e) {
      console.error("Failed to fetch resumes", e)
    }
    setLoading(false)
  }, [activeId])

  // Fetch cover letters
  const fetchCoverLetters = useCallback(async () => {
    try {
      const resp = await fetch("/api/cover-letters")
      const text = await resp.text()
      if (!text) {
        setCoverLetters([])
        return
      }
      const parsed = JSON.parse(text)
      const data = Array.isArray(parsed) ? parsed : (Array.isArray(parsed.letters) ? parsed.letters : [])
      setCoverLetters(data)
      if (data.length > 0 && !activeCoverLetterId) {
        setActiveCoverLetterId(data[0].id)
      }
    } catch (e) {
      console.error("Failed to fetch cover letters", e)
      setCoverLetters([])
    }
  }, [activeCoverLetterId])

  useEffect(() => {
    fetchResumes()
    fetchCoverLetters()
  }, [fetchResumes, fetchCoverLetters])

  // Resume handlers
  const handleCreate = async (title: string, sourceId?: string) => {
    const resp = await fetch("/api/resumes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title, sourceId }),
    })
    const data = await resp.json()
    setResumes((prev) => [data, ...prev])
    setActiveId(data.id)
  }

  const handleDuplicate = async (id: string, title: string) => {
    const resp = await fetch(`/api/resumes/${id}/duplicate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title }),
    })
    const data = await resp.json()
    setResumes((prev) => [data, ...prev])
    setActiveId(data.id)
  }

  const handleRename = async (id: string, title: string) => {
    await fetch(`/api/resumes/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title }),
    })
    setResumes((prev) => prev.map((r) => (r.id === id ? { ...r, title } : r)))
  }

  const handleDelete = async (id: string) => {
    await fetch(`/api/resumes/${id}`, { method: "DELETE" })
    setResumes((prev) => prev.filter((r) => r.id !== id))
    if (activeId === id) {
      setActiveId(resumes.find((r) => r.id !== id)?.id || null)
    }
  }

  const handleSetReference = async (id: string, isReference: boolean) => {
    await fetch(`/api/resumes/${id}/reference`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isReference }),
    })
    setResumes((prev) => prev.map((r) => (r.id === id ? { ...r, isReference } : r)))
  }

  const handleUpdate = async (data: Partial<Resume>) => {
    if (!activeId) return
    setResumes((prev) => prev.map((r) => (r.id === activeId ? { ...r, ...data } : r)))
    fetch(`/api/resumes/${activeId}/data`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    })
  }

  const handleRewriteBullet = async (section: string, bulletIndex: number, text: string, instruction: string): Promise<string> => {
    if (!activeResume) return text
    const resp = await fetch("/api/ai/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        messages: [{ role: "user", content: instruction || `Rewrite this bullet point for a resume: "${text}"` }],
        system: `You are a resume writing assistant. Rewrite the following bullet point to be more impactful and professional. Return ONLY the rewritten text, nothing else. Current resume context: ${JSON.stringify(activeResume, null, 2)}`,
      }),
    })
    const data = await resp.json()
    return data.text || text
  }

  const applyBulletEdit = (bullets: string[], edit: ProposedEdit): string[] => {
    if (edit.bulletIndex !== undefined) {
      const next = [...bullets]
      next[edit.bulletIndex] = edit.proposed
      return next
    }
    return edit.proposed.split("\n").map((s: string) => s.replace(/^[-•*]\s*/, "").trim()).filter(Boolean)
  }

  const toBulletArray = (value: unknown): string[] => {
    if (Array.isArray(value)) return value.filter(Boolean).map((v) => String(v))
    if (typeof value === "string") {
      return value
        .split("\n")
        .map((s) => s.replace(/^[-•*]\s*/, "").trim())
        .filter(Boolean)
    }
    return []
  }

  const parseItem = (edit: ProposedEdit): Record<string, unknown> | null => {
    if (edit.item && typeof edit.item === "object") return edit.item
    try {
      const parsed = JSON.parse(edit.proposed)
      if (parsed && typeof parsed === "object") return parsed as Record<string, unknown>
    } catch {}
    return null
  }

  const handleApplyEdit = async (edit: ProposedEdit) => {
    if (!activeResume) return
    const update: Record<string, unknown> = {}

    if (edit.action === "add_item") {
      const item = parseItem(edit)
      if (!item) return

      if (edit.section === "experience") {
        const next = [...(activeResume.experience || [])]
        next.push({
          id: crypto.randomUUID(),
          company: String(item.company || ""),
          role: String(item.role || ""),
          startDate: String(item.startDate || ""),
          endDate: String(item.endDate || ""),
          bullets: toBulletArray(item.bullets),
        })
        update.experience = next
      } else if (edit.section === "education") {
        const next = [...(activeResume.education || [])]
        next.push({
          id: crypto.randomUUID(),
          school: String(item.school || ""),
          degree: String(item.degree || ""),
          field: String(item.field || ""),
          coursework: String(item.coursework || item.description || ""),
          startDate: String(item.startDate || ""),
          endDate: String(item.endDate || ""),
          gpa: String(item.gpa || ""),
        })
        update.education = next
      } else if (edit.section === "projects") {
        const next = [...(activeResume.projects || [])]
        next.push({
          id: crypto.randomUUID(),
          name: String(item.name || ""),
          url: String(item.url || ""),
          description: String(item.description || ""),
          bullets: toBulletArray(item.bullets),
        })
        update.projects = next
      }

      await handleUpdate(update)
      return
    }

    if (edit.action === "add_bullet") {
      const bullet = String(edit.proposed || "").trim()
      if (!bullet) return

      if (edit.section === "experience") {
        const exp = [...(activeResume.experience || [])]
        const idx = typeof edit.index === "number" && edit.index >= 0 && edit.index < exp.length ? edit.index : exp.length - 1
        if (idx < 0) return
        const entry = { ...exp[idx] }
        entry.bullets = [...toBulletArray(entry.bullets), bullet]
        exp[idx] = entry
        update.experience = exp
      } else if (edit.section === "projects") {
        const proj = [...(activeResume.projects || [])]
        const idx = typeof edit.index === "number" && edit.index >= 0 && edit.index < proj.length ? edit.index : proj.length - 1
        if (idx < 0) return
        const entry = { ...proj[idx] }
        entry.bullets = [...toBulletArray(entry.bullets), bullet]
        proj[idx] = entry
        update.projects = proj
      }

      await handleUpdate(update)
      return
    }

    if (edit.section === "summary") {
      update.summary = edit.proposed
    } else if (edit.section === "skills") {
      const text = String(edit.proposed || "").trim()
      update.skills = text.includes("\n")
        ? text.split("\n").map((s: string) => s.trim()).filter(Boolean)
        : text.split(",").map((s: string) => s.trim()).filter(Boolean)
    } else if (edit.section === "experience" && typeof edit.index === "number" && edit.index >= 0) {
      const exp = [...(activeResume.experience || [])]
      if (edit.index >= exp.length) return
      const entry = { ...exp[edit.index] }
      if (edit.field === "bullets") {
        entry.bullets = applyBulletEdit(entry.bullets || [], edit)
      } else if (edit.field) {
        ;(entry as Record<string, unknown>)[edit.field] = edit.proposed
      }
      exp[edit.index] = entry
      update.experience = exp
    } else if (edit.section === "education" && typeof edit.index === "number" && edit.index >= 0) {
      const edu = [...(activeResume.education || [])]
      if (edit.index >= edu.length) return
      const entry = { ...edu[edit.index] }
      if (edit.field) {
        ;(entry as Record<string, unknown>)[edit.field] = edit.proposed
      }
      edu[edit.index] = entry
      update.education = edu
    } else if (edit.section === "projects" && typeof edit.index === "number" && edit.index >= 0) {
      const proj = [...(activeResume.projects || [])]
      if (edit.index >= proj.length) return
      const entry = { ...proj[edit.index] }
      if (edit.field === "bullets") {
        entry.bullets = applyBulletEdit(entry.bullets || [], edit)
      } else if (edit.field) {
        ;(entry as Record<string, unknown>)[edit.field] = edit.proposed
      }
      proj[edit.index] = entry
      update.projects = proj
    }
    await handleUpdate(update)
  }

  // Cover letter handlers
  const handleCoverLetterCreate = async (title: string) => {
    try {
      const resp = await fetch("/api/cover-letters", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title }),
      })
      if (!resp.ok) {
        const errText = await resp.text()
        let detail = "Could not create cover letter"
        try {
          const parsed = JSON.parse(errText)
          if (parsed?.error) detail = String(parsed.error)
        } catch {
          if (errText?.trim()) detail = errText.trim()
        }
        throw new Error(detail)
      }
      const data = await resp.json()
      setCoverLetters((prev) => [data, ...prev])
      setActiveCoverLetterId(data.id)
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Could not create cover letter"
      console.error("Failed to create cover letter", msg)
      alert(msg)
    }
  }

  const handleCoverLetterDuplicate = async (id: string, title: string) => {
    const resp = await fetch(`/api/cover-letters/${id}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ duplicate: true, title }),
    })
    const data = await resp.json()
    setCoverLetters((prev) => [data, ...prev])
    setActiveCoverLetterId(data.id)
  }

  const handleCoverLetterRename = async (id: string, title: string) => {
    await fetch(`/api/cover-letters/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title }),
    })
    setCoverLetters((prev) => prev.map((l) => (l.id === id ? { ...l, title } : l)))
  }

  const handleCoverLetterDelete = async (id: string) => {
    await fetch(`/api/cover-letters/${id}`, { method: "DELETE" })
    setCoverLetters((prev) => prev.filter((l) => l.id !== id))
    if (activeCoverLetterId === id) {
      setActiveCoverLetterId(coverLetters.find((l) => l.id !== id)?.id || null)
    }
  }

  const handleCoverLetterUpdate = async (data: Partial<CoverLetter>) => {
    if (!activeCoverLetterId) return
    setCoverLetters((prev) => prev.map((l) => (l.id === activeCoverLetterId ? { ...l, ...data } : l)))
    await fetch(`/api/cover-letters/${activeCoverLetterId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    })
  }

  const references = resumes.filter((r) => r.isReference)

  if (loading) {
    return <div className="h-screen flex items-center justify-center text-sm text-muted-foreground">Loading...</div>
  }

  return (
    <div className="h-screen flex flex-col">
      <div className="flex items-center justify-between px-4 py-1.5 border-b border-border bg-sidebar">
        <div className="flex items-center gap-4">
          <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Resume Builder</span>
          <div className="flex gap-0.5 bg-muted rounded-md p-0.5">
            <button
              className={`text-[10px] px-2.5 py-1 rounded-sm font-medium ${viewMode === "resume" ? "bg-background shadow-sm" : "text-muted-foreground hover:text-foreground"}`}
              onClick={() => setViewMode("resume")}
            >
              CVs
            </button>
            <button
              className={`text-[10px] px-2.5 py-1 rounded-sm font-medium ${viewMode === "cover-letter" ? "bg-background shadow-sm" : "text-muted-foreground hover:text-foreground"}`}
              onClick={() => setViewMode("cover-letter")}
            >
              Cover Letters
            </button>
          </div>
        </div>
        {viewMode === "resume" && activeResume && (
          <div className="flex items-center gap-2">
            <label className="flex items-center gap-1 cursor-pointer">
              <input
                type="checkbox"
                checked={activeResume.isReference}
                onChange={(e) => handleSetReference(activeResume.id, e.target.checked)}
                className="h-3 w-3"
              />
              <span className="text-[10px] text-muted-foreground">Reference CV</span>
            </label>
            <Button size="sm" className="h-7 text-xs" onClick={() => setExportOpen(true)}>
              Export PDF
            </Button>
          </div>
        )}
        {viewMode === "cover-letter" && activeCoverLetter && (
          <Button size="sm" className="h-7 text-xs" onClick={() => setExportOpen(true)}>
            Export PDF
          </Button>
        )}
      </div>
      <div className="flex flex-1 overflow-hidden">
        {viewMode === "resume" ? (
          <Sidebar
            resumes={resumes}
            activeId={activeId}
            onSelect={setActiveId}
            onCreate={handleCreate}
            onDuplicate={handleDuplicate}
            onRename={handleRename}
            onDelete={handleDelete}
          />
        ) : (
          <CoverLetterSidebar
            letters={coverLetters}
            activeId={activeCoverLetterId}
            onSelect={setActiveCoverLetterId}
            onCreate={handleCoverLetterCreate}
            onDuplicate={handleCoverLetterDuplicate}
            onRename={handleCoverLetterRename}
            onDelete={handleCoverLetterDelete}
          />
        )}
        <div className="flex-1 flex flex-col overflow-hidden">
          <div className="flex-1 overflow-hidden flex">
            {viewMode === "resume" ? (
              activeResume ? (
                <Editor
                  resume={activeResume}
                  onUpdate={handleUpdate}
                  onRewriteBullet={handleRewriteBullet}
                />
              ) : (
                <div className="flex-1 flex items-center justify-center text-sm text-muted-foreground">
                  Select or create a CV to start editing
                </div>
              )
            ) : (
              activeCoverLetter ? (
                <CoverLetterEditor
                  letter={activeCoverLetter}
                  onChange={handleCoverLetterUpdate}
                />
              ) : (
                <div className="flex-1 flex items-center justify-center text-sm text-muted-foreground">
                  Select or create a cover letter to start editing
                </div>
              )
            )}
          </div>
        </div>
        {viewMode === "resume" ? (
          <AIAssistant
            resume={activeResume}
            references={references}
            onApplyEdit={handleApplyEdit}
            enableCoverTab={false}
          />
        ) : (
          <CoverLetterAssistant
            letter={activeCoverLetter}
            resumes={resumes}
            onUpdate={handleCoverLetterUpdate}
          />
        )}
      </div>

      {viewMode === "resume" && activeResume && (
        <Dialog open={exportOpen} onOpenChange={setExportOpen}>
          <DialogContent className="max-w-xl overflow-hidden p-0">
            <DialogHeader className="px-6 pt-6 pb-2 border-b border-border">
              <DialogTitle>Export PDF</DialogTitle>
            </DialogHeader>
            <div className="p-4 overflow-y-auto max-h-[75vh]">
              <div className="mb-4 flex gap-2">
                <Button
                  type="button"
                  variant={exportType === "resume" ? "default" : "outline"}
                  size="sm"
                  className="h-7 text-xs"
                  onClick={() => setExportType("resume")}
                >
                  Resume
                </Button>
                <Button
                  type="button"
                  variant={exportType === "cover-letter" ? "default" : "outline"}
                  size="sm"
                  className="h-7 text-xs"
                  onClick={() => setExportType("cover-letter")}
                >
                  Cover Letter
                </Button>
              </div>
              <ExportSettings
                settings={activeResume.settings}
                onChange={(settings) => handleUpdate({ settings })}
                printContainerId={exportType === "resume" ? "print-area" : "print-cover-letter"}
              />
            </div>
          </DialogContent>
        </Dialog>
      )}

      {viewMode === "cover-letter" && activeCoverLetter && (
        <Dialog open={exportOpen} onOpenChange={setExportOpen}>
          <DialogContent className="max-w-xl overflow-hidden p-0">
            <DialogHeader className="px-6 pt-6 pb-2 border-b border-border">
              <DialogTitle>Export Cover Letter</DialogTitle>
            </DialogHeader>
            <div className="p-4 overflow-y-auto max-h-[75vh]">
              <ExportSettings
                settings={activeResume?.settings || DEFAULT_SETTINGS}
                onChange={async () => {}}
                printContainerId="print-cover-letter"
              />
            </div>
          </DialogContent>
        </Dialog>
      )}

      {activeResume && (
        <div className="print-host" aria-hidden="true">
          <ResumePreview resume={activeResume} containerId="print-area" />
        </div>
      )}

      {activeCoverLetter && (
        <div className="print-host" aria-hidden="true">
          <CoverLetterPreview
            content={activeCoverLetter.content}
            name={activeResume?.name || ""}
            settings={activeResume?.settings}
            containerId="print-cover-letter"
          />
        </div>
      )}
    </div>
  )
}
