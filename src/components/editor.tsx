"use client"

import { useState, useCallback, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { ChevronDown, ChevronRight, Plus, X, GripVertical, Sparkles, Trash2, ArrowUp, ArrowDown } from "lucide-react"
import type { Resume, Experience, Education, Project } from "@/lib/types"

const uid = () => {
  try {
    return crypto.randomUUID()
  } catch {
    return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`
  }
}

type EditorProps = {
  resume: Resume
  onUpdate: (data: Partial<Resume>) => Promise<void>
  onRewriteBullet: (section: string, bulletIndex: number, text: string, instruction: string) => Promise<string>
}

function CollapsibleSection({ title, defaultOpen = true, children }: { title: string; defaultOpen?: boolean; children: React.ReactNode }) {
  const [open, setOpen] = useState(defaultOpen)
  return (
    <div className="mb-4">
      <button
        onClick={() => setOpen(!open)}
        className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground py-1 hover:text-foreground w-full"
      >
        {open ? <ChevronDown className="h-3 w-3" /> : <ChevronRight className="h-3 w-3" />}
        {title}
      </button>
      {open && <div className="space-y-2 pl-4">{children}</div>}
    </div>
  )
}

function BulletEditor({ bullets, onChange, onRewrite }: { bullets: string[]; onChange: (bullets: string[]) => void; onRewrite: (index: number, text: string, instruction: string) => Promise<string> }) {
  const safe = Array.isArray(bullets) ? bullets : []
  const [rewritingIdx, setRewritingIdx] = useState<number | null>(null)

  const addBullet = () => onChange([...safe, ""])
  const removeBullet = (i: number) => onChange(safe.filter((_, idx) => idx !== i))
  const updateBullet = (i: number, v: string) => {
    const next = [...safe]
    next[i] = v
    onChange(next)
  }

  const handleRewrite = async (i: number) => {
    setRewritingIdx(i)
    const result = await onRewrite(i, safe[i] || "", "")
    if (result) {
      updateBullet(i, result)
    }
    setRewritingIdx(null)
  }

  return (
    <div className="space-y-1">
      {safe.map((b, i) => (
        <div key={i} className="flex items-start gap-1 group">
          <span className="text-muted-foreground mt-1.5 text-xs">•</span>
          <Textarea
            value={b}
            onChange={(e) => updateBullet(i, e.target.value)}
            className="min-h-[28px] h-auto text-xs py-1 px-1.5 flex-1 resize-none"
            rows={1}
          />
          <div className="flex gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity mt-0.5">
            <Button variant="ghost" size="icon" className="h-5 w-5" onClick={() => handleRewrite(i)} disabled={rewritingIdx === i}>
              <Sparkles className="h-3 w-3" />
            </Button>
            <Button variant="ghost" size="icon" className="h-5 w-5 hover:text-destructive" onClick={() => removeBullet(i)}>
              <X className="h-3 w-3" />
            </Button>
          </div>
        </div>
      ))}
      <Button variant="ghost" size="sm" className="h-6 text-xs gap-1" onClick={addBullet}>
        <Plus className="h-3 w-3" /> Add bullet
      </Button>
    </div>
  )
}

function ExperienceCard({ exp, index, onChange, onRemove, onRewriteBullet, onMoveUp, onMoveDown, canMoveUp, canMoveDown }: {
  exp: Experience; index: number; onChange: (e: Experience) => void; onRemove: () => void; onRewriteBullet: (section: string, bulletIndex: number, text: string, instruction: string) => Promise<string>; onMoveUp: () => void; onMoveDown: () => void; canMoveUp: boolean; canMoveDown: boolean
}) {
  void index
  const handleRewrite = useCallback(async (bulletIndex: number, text: string, instruction: string) => {
    return onRewriteBullet("experience", bulletIndex, text, instruction)
  }, [onRewriteBullet])

  return (
    <div className="border border-border rounded-md p-3 space-y-2">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1">
          <GripVertical className="h-3.5 w-3.5 text-muted-foreground" />
          <Button variant="ghost" size="icon" className="h-5 w-5" onClick={onMoveUp} disabled={!canMoveUp}>
            <ArrowUp className="h-3 w-3" />
          </Button>
          <Button variant="ghost" size="icon" className="h-5 w-5" onClick={onMoveDown} disabled={!canMoveDown}>
            <ArrowDown className="h-3 w-3" />
          </Button>
        </div>
        <Button variant="ghost" size="icon" className="h-5 w-5 hover:text-destructive" onClick={onRemove}>
          <Trash2 className="h-3 w-3" />
        </Button>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <Input placeholder="Company" value={exp.company} onChange={(e) => onChange({ ...exp, company: e.target.value })} className="h-7 text-xs" />
        <Input placeholder="Role" value={exp.role} onChange={(e) => onChange({ ...exp, role: e.target.value })} className="h-7 text-xs" />
        <Input placeholder="Start date" value={exp.startDate} onChange={(e) => onChange({ ...exp, startDate: e.target.value })} className="h-7 text-xs" />
        <Input placeholder="End date" value={exp.endDate} onChange={(e) => onChange({ ...exp, endDate: e.target.value })} className="h-7 text-xs" />
      </div>
      <BulletEditor bullets={exp.bullets} onChange={(bullets) => onChange({ ...exp, bullets })} onRewrite={handleRewrite} />
    </div>
  )
}

function EducationCard({ edu, onChange, onRemove, onMoveUp, onMoveDown, canMoveUp, canMoveDown }: {
  edu: Education; onChange: (e: Education) => void; onRemove: () => void; onMoveUp: () => void; onMoveDown: () => void; canMoveUp: boolean; canMoveDown: boolean
}) {
  return (
    <div className="border border-border rounded-md p-3 space-y-2">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1">
          <GripVertical className="h-3.5 w-3.5 text-muted-foreground" />
          <Button variant="ghost" size="icon" className="h-5 w-5" onClick={onMoveUp} disabled={!canMoveUp}>
            <ArrowUp className="h-3 w-3" />
          </Button>
          <Button variant="ghost" size="icon" className="h-5 w-5" onClick={onMoveDown} disabled={!canMoveDown}>
            <ArrowDown className="h-3 w-3" />
          </Button>
        </div>
        <Button variant="ghost" size="icon" className="h-5 w-5 hover:text-destructive" onClick={onRemove}>
          <Trash2 className="h-3 w-3" />
        </Button>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <Input placeholder="School" value={edu.school} onChange={(e) => onChange({ ...edu, school: e.target.value })} className="h-7 text-xs" />
        <Input placeholder="Degree" value={edu.degree} onChange={(e) => onChange({ ...edu, degree: e.target.value })} className="h-7 text-xs" />
        <Input placeholder="Field of study" value={edu.field} onChange={(e) => onChange({ ...edu, field: e.target.value })} className="h-7 text-xs" />
        <Input placeholder="GPA" value={edu.gpa || ""} onChange={(e) => onChange({ ...edu, gpa: e.target.value })} className="h-7 text-xs" />
        <Input placeholder="Start date" value={edu.startDate} onChange={(e) => onChange({ ...edu, startDate: e.target.value })} className="h-7 text-xs" />
        <Input placeholder="End date" value={edu.endDate} onChange={(e) => onChange({ ...edu, endDate: e.target.value })} className="h-7 text-xs" />
      </div>
      <Textarea
        placeholder="Short description / coursework"
        value={edu.coursework || ""}
        onChange={(e) => onChange({ ...edu, coursework: e.target.value })}
        className="min-h-[44px] text-xs py-1"
        rows={2}
      />
    </div>
  )
}

function ProjectCard({ proj, onChange, onRemove, onRewriteBullet }: {
  proj: Project; onChange: (p: Project) => void; onRemove: () => void; onRewriteBullet: (section: string, bulletIndex: number, text: string, instruction: string) => Promise<string>
}) {
  const handleRewrite = useCallback(async (bulletIndex: number, text: string, instruction: string) => {
    return onRewriteBullet("projects", bulletIndex, text, instruction)
  }, [onRewriteBullet])

  return (
    <div className="border border-border rounded-md p-3 space-y-2">
      <div className="flex items-center justify-between">
        <GripVertical className="h-3.5 w-3.5 text-muted-foreground cursor-grab" />
        <Button variant="ghost" size="icon" className="h-5 w-5 hover:text-destructive" onClick={onRemove}>
          <Trash2 className="h-3 w-3" />
        </Button>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <Input placeholder="Project name" value={proj.name} onChange={(e) => onChange({ ...proj, name: e.target.value })} className="h-7 text-xs" />
        <Input placeholder="URL (optional)" value={proj.url || ""} onChange={(e) => onChange({ ...proj, url: e.target.value })} className="h-7 text-xs" />
      </div>
      <Textarea placeholder="Description" value={proj.description} onChange={(e) => onChange({ ...proj, description: e.target.value })} className="min-h-[40px] h-auto text-xs py-1" rows={2} />
      <BulletEditor bullets={proj.bullets} onChange={(bullets) => onChange({ ...proj, bullets })} onRewrite={handleRewrite} />
    </div>
  )
}

export default function Editor({ resume, onUpdate, onRewriteBullet }: EditorProps) {
  const [skillsCategories, setSkillsCategories] = useState<{ id: string; name: string; items: string }[]>([])
  const [dirty, setDirty] = useState(false)

  useEffect(() => {
    const next: { id: string; name: string; items: string }[] = []
    const plainSkills: string[] = []
    for (const raw of resume.skills || []) {
      const line = String(raw || "").trim()
      if (!line) continue
      const colon = line.indexOf(":")
      if (colon > 0) {
        const name = line.slice(0, colon).trim()
        const items = line.slice(colon + 1).trim()
        next.push({ id: uid(), name, items })
      } else {
        plainSkills.push(line)
      }
    }
    if (plainSkills.length > 0) {
      next.unshift({ id: uid(), name: "", items: plainSkills.join(", ") })
    }
    if (next.length === 0) {
      next.push({ id: uid(), name: "", items: "" })
    }
    setSkillsCategories(next)
  }, [resume.id, resume.skills])

  const update = async (data: Partial<Resume>) => {
    setDirty(true)
    await onUpdate(data)
    setDirty(false)
  }

  const handleSkillsBlur = async () => {
    const skills = skillsCategories
      .flatMap((c) => {
        const items = c.items
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean)
        if (items.length === 0) return []
        if (c.name.trim()) return [`${c.name.trim()}: ${items.join(", ")}`]
        return items
      })
    await update({ skills })
  }

  const moveItem = <T,>(items: T[], from: number, to: number): T[] => {
    if (to < 0 || to >= items.length || from < 0 || from >= items.length) return items
    const next = [...items]
    const [picked] = next.splice(from, 1)
    next.splice(to, 0, picked)
    return next
  }

  if (!resume) {
    return (
      <div className="flex-1 flex items-center justify-center text-sm text-muted-foreground">
        Select or create a CV to start editing
      </div>
    )
  }

  return (
    <div className="h-full overflow-y-auto p-4 max-w-2xl mx-auto w-full">
      <div className="flex items-center justify-between mb-4">
        <Input
          value={resume.title}
          onChange={(e) => update({ title: e.target.value })}
          className="text-lg font-semibold h-8 border-none px-0 shadow-none focus-visible:ring-0"
          placeholder="CV version title"
        />
        {dirty && <span className="text-[10px] text-muted-foreground">Saving...</span>}
      </div>

      <CollapsibleSection title="Name">
        <Input
          value={resume.name || ""}
          onChange={(e) => update({ name: e.target.value })}
          className="h-7 text-xs"
          placeholder="Your full name"
        />
      </CollapsibleSection>

      <CollapsibleSection title="Summary">
        <Textarea
          value={resume.summary}
          onChange={(e) => update({ summary: e.target.value })}
          className="min-h-[60px] text-xs"
          placeholder="Professional summary..."
        />
      </CollapsibleSection>

      <CollapsibleSection title="Contact">
        <div className="grid grid-cols-2 gap-2">
          <Input
            placeholder="Email"
            value={resume.contact?.email || ""}
            onChange={(e) => update({ contact: { ...(resume.contact || { email: "", phone: "", linkedin: "", website: "" }), email: e.target.value } })}
            className="h-7 text-xs"
          />
          <Input
            placeholder="Phone"
            value={resume.contact?.phone || ""}
            onChange={(e) => update({ contact: { ...(resume.contact || { email: "", phone: "", linkedin: "", website: "" }), phone: e.target.value } })}
            className="h-7 text-xs"
          />
          <Input
            placeholder="LinkedIn URL"
            value={resume.contact?.linkedin || ""}
            onChange={(e) => update({ contact: { ...(resume.contact || { email: "", phone: "", linkedin: "", website: "" }), linkedin: e.target.value } })}
            className="h-7 text-xs"
          />
          <Input
            placeholder="Website URL"
            value={resume.contact?.website || ""}
            onChange={(e) => update({ contact: { ...(resume.contact || { email: "", phone: "", linkedin: "", website: "" }), website: e.target.value } })}
            className="h-7 text-xs"
          />
        </div>
      </CollapsibleSection>

      <CollapsibleSection title="Skills">
        <div className="space-y-2">
          {skillsCategories.map((cat, i) => (
            <div key={cat.id} className="border border-border rounded-md p-2 space-y-2">
              <div className="flex gap-2 items-center">
                <Input
                  value={cat.name}
                  onChange={(e) => {
                    const next = [...skillsCategories]
                    next[i] = { ...cat, name: e.target.value }
                    setSkillsCategories(next)
                  }}
                  onBlur={handleSkillsBlur}
                  className="h-7 text-xs"
                  placeholder="Category (e.g. Product Design)"
                />
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7 hover:text-destructive"
                  onClick={() => {
                    const next = skillsCategories.filter((_, idx) => idx !== i)
                    setSkillsCategories(next.length ? next : [{ id: uid(), name: "", items: "" }])
                    setTimeout(() => {
                      void handleSkillsBlur()
                    }, 0)
                  }}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>
              <Textarea
                value={cat.items}
                onChange={(e) => {
                  const next = [...skillsCategories]
                  next[i] = { ...cat, items: e.target.value }
                  setSkillsCategories(next)
                }}
                onBlur={handleSkillsBlur}
                className="min-h-[52px] text-xs"
                placeholder="Comma-separated skills (e.g. UX/UI, User Research, Prototyping)"
                rows={2}
              />
            </div>
          ))}
          <Button
            variant="outline"
            size="sm"
            className="h-7 text-xs gap-1"
            onClick={() => setSkillsCategories((prev) => [...prev, { id: uid(), name: "", items: "" }])}
          >
            <Plus className="h-3 w-3" /> Add category
          </Button>
        </div>
      </CollapsibleSection>

      <CollapsibleSection title="Experience">
        {(resume.experience || []).filter(Boolean).map((exp, i) => (
          <ExperienceCard
            key={`${exp.id || "exp"}-${i}`}
            exp={exp}
            index={i}
            onChange={(e) => {
              const all = resume.experience || []
              const idx = all.findIndex((x) => x && x.id === exp.id)
              if (idx === -1) return
              const next = [...all]
              next[idx] = e
              update({ experience: next })
            }}
            onRemove={() => {
              const all = resume.experience || []
              update({ experience: all.filter((x) => x && x.id !== exp.id) })
            }}
            onRewriteBullet={onRewriteBullet}
            onMoveUp={() => {
              const all = resume.experience || []
              update({ experience: moveItem(all, i, i - 1) })
            }}
            onMoveDown={() => {
              const all = resume.experience || []
              update({ experience: moveItem(all, i, i + 1) })
            }}
            canMoveUp={i > 0}
            canMoveDown={i < (resume.experience || []).length - 1}
          />
        ))}
        <div>
          <Button
            variant="outline"
            size="sm"
            className="h-7 text-xs gap-1"
            onClick={() => update({
              experience: [...(resume.experience || []), { id: uid(), company: "", role: "", startDate: "", endDate: "", bullets: [""] }]
            })}
          >
            <Plus className="h-3 w-3" /> Add experience
          </Button>
        </div>
      </CollapsibleSection>

      <CollapsibleSection title="Education">
        {(resume.education || []).filter(Boolean).map((edu, i) => (
          <EducationCard
            key={`${edu.id || "edu"}-${i}`}
            edu={edu}
            onChange={(e) => {
              const all = resume.education || []
              const idx = all.findIndex((x) => x && x.id === edu.id)
              if (idx === -1) return
              const next = [...all]
              next[idx] = e
              update({ education: next })
            }}
            onRemove={() => {
              const all = resume.education || []
              update({ education: all.filter((x) => x && x.id !== edu.id) })
            }}
            onMoveUp={() => {
              const all = resume.education || []
              update({ education: moveItem(all, i, i - 1) })
            }}
            onMoveDown={() => {
              const all = resume.education || []
              update({ education: moveItem(all, i, i + 1) })
            }}
            canMoveUp={i > 0}
            canMoveDown={i < (resume.education || []).length - 1}
          />
        ))}
        <div>
          <Button
            variant="outline"
            size="sm"
            className="h-7 text-xs gap-1"
            onClick={() => update({
              education: [...(resume.education || []), { id: uid(), school: "", degree: "", field: "", coursework: "", startDate: "", endDate: "", gpa: "" }]
            })}
          >
            <Plus className="h-3 w-3" /> Add education
          </Button>
        </div>
      </CollapsibleSection>

      <CollapsibleSection title="Projects">
        {(resume.projects || []).filter(Boolean).map((proj, i) => (
          <ProjectCard
            key={`${proj.id || "proj"}-${i}`}
            proj={proj}
            onChange={(e) => {
              const all = resume.projects || []
              const idx = all.findIndex((x) => x && x.id === proj.id)
              if (idx === -1) return
              const next = [...all]
              next[idx] = e
              update({ projects: next })
            }}
            onRemove={() => {
              const all = resume.projects || []
              update({ projects: all.filter((x) => x && x.id !== proj.id) })
            }}
            onRewriteBullet={onRewriteBullet}
          />
        ))}
        <div>
          <Button
            variant="outline"
            size="sm"
            className="h-7 text-xs gap-1"
            onClick={() => update({
              projects: [...(resume.projects || []), { id: uid(), name: "", url: "", description: "", bullets: [""] }]
            })}
          >
            <Plus className="h-3 w-3" /> Add project
          </Button>
        </div>
      </CollapsibleSection>
    </div>
  )
}
