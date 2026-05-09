"use client"

import { useState } from "react"
import { FileText, Plus, Copy, Pencil, Trash2, Check, X, Bookmark } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"
import type { Resume } from "@/lib/types"

type SidebarProps = {
  resumes: Resume[]
  activeId: string | null
  onSelect: (id: string) => void
  onCreate: (title: string, sourceId?: string) => Promise<void>
  onDuplicate: (id: string, title: string) => Promise<void>
  onRename: (id: string, title: string) => Promise<void>
  onDelete: (id: string) => Promise<void>
}

export default function Sidebar({ resumes, activeId, onSelect, onCreate, onDuplicate, onRename, onDelete }: SidebarProps) {
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editValue, setEditValue] = useState("")
  const [creating, setCreating] = useState(false)
  const [newTitle, setNewTitle] = useState("")
  const [dupFor, setDupFor] = useState<string | null>(null)
  const [expanded, setExpanded] = useState(true)

  const handleStartRename = (r: Resume) => {
    setEditingId(r.id)
    setEditValue(r.title)
  }

  const handleRename = async (id: string) => {
    if (editValue.trim()) {
      await onRename(id, editValue.trim())
    }
    setEditingId(null)
  }

  const handleCreate = async () => {
    if (newTitle.trim()) {
      await onCreate(newTitle.trim(), dupFor || undefined)
      setNewTitle("")
      setCreating(false)
      setDupFor(null)
    }
  }

  const handleDuplicate = async (id: string) => {
    const source = resumes.find((r) => r.id === id)
    if (source) {
      await onDuplicate(id, `${source.title} (Copy)`)
    }
  }

  const sorted = [...resumes].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
  const groups = sorted.reduce<Record<string, Resume[]>>((acc, r) => {
    const d = new Date(r.createdAt)
    const key = `${d.getFullYear()} ${d.toLocaleString("en-US", { month: "long" })} ${d.getDate()}`
    if (!acc[key]) acc[key] = []
    acc[key].push(r)
    return acc
  }, {})

  return (
    <div className="w-56 border-r border-border bg-sidebar flex flex-col h-full select-none">
      <div className="flex items-center justify-between px-3 py-2 border-b border-border">
        <button
          onClick={() => setExpanded(!expanded)}
          className="text-xs font-semibold uppercase tracking-wider text-muted-foreground hover:text-foreground"
        >
          CVs
        </button>
        <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => setCreating(true)}>
          <Plus className="h-3.5 w-3.5" />
        </Button>
      </div>
      <div className="px-3 py-1 border-b border-border text-[10px] text-muted-foreground uppercase tracking-wider">
        Sorted by creation date
      </div>

      {creating && (
        <div className="p-2 border-b border-border space-y-1">
          <Input
            autoFocus
            placeholder="CV name..."
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleCreate()}
            className="h-7 text-xs"
          />
          <div className="flex gap-1">
            <Button variant="outline" size="sm" className="h-6 text-[10px] px-2 flex-1" onClick={() => setDupFor(null)}>
              Blank
            </Button>
            <Button variant="outline" size="sm" className="h-6 text-[10px] px-2 flex-1" onClick={() => setDupFor(activeId)}>
              From current
            </Button>
          </div>
          <div className="flex gap-1">
            <Button variant="ghost" size="sm" className="h-6 text-[10px] px-2" onClick={handleCreate}>
              <Check className="h-3 w-3" />
            </Button>
            <Button variant="ghost" size="sm" className="h-6 text-[10px] px-2" onClick={() => { setCreating(false); setNewTitle(""); setDupFor(null) }}>
              <X className="h-3 w-3" />
            </Button>
          </div>
        </div>
      )}

      <div className="flex-1 overflow-y-auto">
        {resumes.length === 0 && !creating && (
          <div className="p-3 text-xs text-muted-foreground text-center">No CVs yet. Create one.</div>
        )}
        {Object.entries(groups).map(([dateLabel, items]) => (
          <div key={dateLabel}>
            <div className="px-3 pt-2 pb-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              {dateLabel}
            </div>
            {items.map((r) => (
              <div key={r.id}>
                <div
                  className={cn(
                    "flex items-center gap-1.5 px-3 py-1.5 text-sm cursor-pointer group hover:bg-accent/50",
                    activeId === r.id && "bg-accent text-accent-foreground"
                  )}
                  onClick={() => onSelect(r.id)}
                >
                  <FileText className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                  {editingId === r.id ? (
                    <Input
                      autoFocus
                      value={editValue}
                      onChange={(e) => setEditValue(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") handleRename(r.id)
                        if (e.key === "Escape") setEditingId(null)
                      }}
                      onBlur={() => handleRename(r.id)}
                      className="h-6 text-xs flex-1 min-w-0"
                      onClick={(e) => e.stopPropagation()}
                    />
                  ) : (
                    <span className="flex-1 truncate text-xs">{r.title}</span>
                  )}
                  {r.isReference && <Bookmark className="h-3 w-3 fill-yellow-500 text-yellow-500" />}
                  <div className="hidden group-hover:flex items-center gap-0.5">
                    <Button variant="ghost" size="icon" className="h-5 w-5" onClick={(e) => { e.stopPropagation(); handleStartRename(r) }}>
                      <Pencil className="h-3 w-3" />
                    </Button>
                    <Button variant="ghost" size="icon" className="h-5 w-5" onClick={(e) => { e.stopPropagation(); handleDuplicate(r.id) }}>
                      <Copy className="h-3 w-3" />
                    </Button>
                    <Button variant="ghost" size="icon" className="h-5 w-5 hover:text-destructive" onClick={(e) => { e.stopPropagation(); onDelete(r.id) }}>
                      <Trash2 className="h-3 w-3" />
                    </Button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  )
}
