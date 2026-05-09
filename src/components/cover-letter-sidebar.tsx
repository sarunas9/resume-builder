"use client"

import { useState } from "react"
import { FileText, Plus, Copy, Pencil, Trash2, Check, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"
import type { CoverLetter } from "@/lib/types"

type CoverLetterSidebarProps = {
  letters: CoverLetter[]
  activeId: string | null
  onSelect: (id: string) => void
  onCreate: (title: string) => Promise<void>
  onDuplicate: (id: string, title: string) => Promise<void>
  onRename: (id: string, title: string) => Promise<void>
  onDelete: (id: string) => Promise<void>
}

export default function CoverLetterSidebar({ letters, activeId, onSelect, onCreate, onDuplicate, onRename, onDelete }: CoverLetterSidebarProps) {
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editValue, setEditValue] = useState("")
  const [creating, setCreating] = useState(false)
  const [newTitle, setNewTitle] = useState("")

  const handleStartRename = (l: CoverLetter) => {
    setEditingId(l.id)
    setEditValue(l.title)
  }

  const handleRename = async (id: string) => {
    if (editValue.trim()) {
      await onRename(id, editValue.trim())
    }
    setEditingId(null)
  }

  const handleCreate = async () => {
    if (newTitle.trim()) {
      await onCreate(newTitle.trim())
      setNewTitle("")
      setCreating(false)
    }
  }

  const handleDuplicate = async (id: string) => {
    const source = letters.find((l) => l.id === id)
    if (source) {
      await onDuplicate(id, `${source.title} (Copy)`)
    }
  }

  return (
    <div className="w-56 border-r border-border bg-sidebar flex flex-col h-full select-none">
      <div className="flex items-center justify-between px-3 py-2 border-b border-border">
        <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          Cover Letters
        </span>
        <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => setCreating(true)}>
          <Plus className="h-3.5 w-3.5" />
        </Button>
      </div>

      {creating && (
        <div className="p-2 border-b border-border space-y-1">
          <Input
            autoFocus
            placeholder="Cover letter name..."
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleCreate()}
            className="h-7 text-xs"
          />
          <div className="flex gap-1">
            <Button variant="ghost" size="sm" className="h-6 text-[10px] px-2" onClick={handleCreate}>
              <Check className="h-3 w-3" />
            </Button>
            <Button variant="ghost" size="sm" className="h-6 text-[10px] px-2" onClick={() => { setCreating(false); setNewTitle("") }}>
              <X className="h-3 w-3" />
            </Button>
          </div>
        </div>
      )}

      <div className="flex-1 overflow-y-auto">
        {letters.length === 0 && !creating && (
          <div className="p-3 text-xs text-muted-foreground text-center">No cover letters yet. Create one.</div>
        )}
        {letters.map((l) => (
          <div
            key={l.id}
            className={cn(
              "flex items-center gap-1.5 px-3 py-1.5 text-sm cursor-pointer group hover:bg-accent/50",
              activeId === l.id && "bg-accent text-accent-foreground"
            )}
            onClick={() => onSelect(l.id)}
          >
            <FileText className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
            {editingId === l.id ? (
              <Input
                autoFocus
                value={editValue}
                onChange={(e) => setEditValue(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") handleRename(l.id)
                  if (e.key === "Escape") setEditingId(null)
                }}
                onBlur={() => handleRename(l.id)}
                className="h-6 text-xs flex-1 min-w-0"
                onClick={(e) => e.stopPropagation()}
              />
            ) : (
              <span className="flex-1 truncate text-xs">{l.title}</span>
            )}
            <div className="hidden group-hover:flex items-center gap-0.5">
              <Button variant="ghost" size="icon" className="h-5 w-5" onClick={(e) => { e.stopPropagation(); handleStartRename(l) }}>
                <Pencil className="h-3 w-3" />
              </Button>
              <Button variant="ghost" size="icon" className="h-5 w-5" onClick={(e) => { e.stopPropagation(); handleDuplicate(l.id) }}>
                <Copy className="h-3 w-3" />
              </Button>
              <Button variant="ghost" size="icon" className="h-5 w-5 hover:text-destructive" onClick={(e) => { e.stopPropagation(); onDelete(l.id) }}>
                <Trash2 className="h-3 w-3" />
              </Button>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
