"use client"

import { Textarea } from "@/components/ui/textarea"
import { Input } from "@/components/ui/input"
import type { CoverLetter } from "@/lib/types"

type CoverLetterEditorProps = {
  letter: CoverLetter
  onChange: (data: Partial<CoverLetter>) => Promise<void>
}

export default function CoverLetterEditor({ letter, onChange }: CoverLetterEditorProps) {
  return (
    <div className="h-full overflow-y-auto p-4 max-w-2xl mx-auto w-full">
      <div className="flex items-center justify-between mb-4">
        <Input
          value={letter.title}
          onChange={(e) => onChange({ title: e.target.value })}
          className="text-lg font-semibold h-8 border-none px-0 shadow-none focus-visible:ring-0"
          placeholder="Cover letter title"
        />
      </div>

      <div className="space-y-4">
        <div className="space-y-1.5">
          <label className="text-xs font-medium text-muted-foreground">Job Title</label>
          <Input
            value={letter.jobTitle}
            onChange={(e) => onChange({ jobTitle: e.target.value })}
            placeholder="e.g. Senior Product Designer"
            className="h-7 text-xs"
          />
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-medium text-muted-foreground">Job Description</label>
          <Textarea
            value={letter.jobDescription}
            onChange={(e) => onChange({ jobDescription: e.target.value })}
            placeholder="Paste job description here..."
            className="min-h-[100px] text-xs"
            rows={5}
          />
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-medium text-muted-foreground">Cover Letter</label>
          <Textarea
            value={letter.content}
            onChange={(e) => onChange({ content: e.target.value })}
            placeholder="Your cover letter will appear here. You can edit it freely."
            className="min-h-[300px] text-xs"
            rows={15}
          />
        </div>
      </div>
    </div>
  )
}
