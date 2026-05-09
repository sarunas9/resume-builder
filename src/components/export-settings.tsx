"use client"

import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Separator } from "@/components/ui/separator"
import { Button } from "@/components/ui/button"
import { Printer } from "lucide-react"
import type { ResumeSettings } from "@/lib/types"

type ExportSettingsProps = {
  settings: ResumeSettings
  onChange: (settings: ResumeSettings) => Promise<void>
  printContainerId?: string
}

const FONTS = [
  { value: "Inter, system-ui, sans-serif", label: "Inter" },
  { value: "Arial, Helvetica, sans-serif", label: "Arial" },
  { value: "Georgia, serif", label: "Georgia" },
  { value: "'Times New Roman', serif", label: "Times New Roman" },
  { value: "'Helvetica Neue', Helvetica, sans-serif", label: "Helvetica Neue" },
  { value: "system-ui, sans-serif", label: "System UI" },
]

export default function ExportSettings({ settings, onChange, printContainerId = "print-area" }: ExportSettingsProps) {
  const update = (key: keyof ResumeSettings, value: number | string) => {
    onChange({ ...settings, [key]: value })
  }

  const handlePrint = () => {
    const styleId = "print-resume-styles"
    let styleEl = document.getElementById(styleId) as HTMLStyleElement
    if (!styleEl) {
      styleEl = document.createElement("style")
      styleEl.id = styleId
      document.head.appendChild(styleEl)
    }
    styleEl.textContent = `
      @media print {
        body * { visibility: hidden; }
        #${printContainerId}, #${printContainerId} * { visibility: visible; }
        #${printContainerId} { position: absolute; left: 0; top: 0; width: 210mm; }
        @page { size: A4; margin: 0; }
      }
    `
    const cleanup = () => {
      styleEl.remove()
      window.removeEventListener("afterprint", cleanup)
    }

    window.addEventListener("afterprint", cleanup)
    window.print()
    setTimeout(cleanup, 1000)
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Export Settings</span>
        <Button variant="outline" size="sm" className="h-7 text-xs gap-1" onClick={handlePrint}>
          <Printer className="h-3 w-3" /> Export PDF
        </Button>
      </div>

      <Separator />

      <div className="space-y-3">
        <div className="space-y-1.5">
          <Label className="text-xs text-muted-foreground">Font</Label>
          <Select value={settings.fontFamily} onValueChange={(v) => v && update("fontFamily", v)}>
            <SelectTrigger className="h-7 text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {FONTS.map((f) => (
                <SelectItem key={f.value} value={f.value} className="text-xs">{f.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div className="space-y-1.5">
            <Label className="text-xs text-muted-foreground">Heading size (px)</Label>
            <Input type="number" value={settings.headingSize} onChange={(e) => update("headingSize", Number(e.target.value))} className="h-7 text-xs" min={10} max={32} />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs text-muted-foreground">Body size (px)</Label>
            <Input type="number" value={settings.bodySize} onChange={(e) => update("bodySize", Number(e.target.value))} className="h-7 text-xs" min={8} max={18} />
          </div>
        </div>

        <div className="space-y-1.5">
          <Label className="text-xs text-muted-foreground">Line height</Label>
          <Input type="number" value={settings.lineHeight} onChange={(e) => update("lineHeight", Number(e.target.value))} className="h-7 text-xs" min={1} max={3} step={0.1} />
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div className="space-y-1.5">
            <Label className="text-xs text-muted-foreground">Paragraph spacing</Label>
            <Input type="number" value={settings.paragraphSpacing} onChange={(e) => update("paragraphSpacing", Number(e.target.value))} className="h-7 text-xs" min={0} max={24} />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs text-muted-foreground">Section spacing</Label>
            <Input type="number" value={settings.sectionSpacing} onChange={(e) => update("sectionSpacing", Number(e.target.value))} className="h-7 text-xs" min={0} max={48} />
          </div>
        </div>

        <div className="space-y-1.5">
          <Label className="text-xs text-muted-foreground">Item spacing (jobs/schools/projects)</Label>
          <Input type="number" value={settings.itemSpacing ?? 10} onChange={(e) => update("itemSpacing", Number(e.target.value))} className="h-7 text-xs" min={0} max={48} />
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div className="space-y-1.5">
            <Label className="text-xs text-muted-foreground">Top/Bottom margin (px)</Label>
            <Input type="number" value={settings.pageMargin} onChange={(e) => update("pageMargin", Number(e.target.value))} className="h-7 text-xs" min={0} max={120} />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs text-muted-foreground">Max width (px)</Label>
            <Input type="number" value={settings.maxWidth} onChange={(e) => update("maxWidth", Number(e.target.value))} className="h-7 text-xs" min={400} max={900} />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div className="space-y-1.5">
            <Label className="text-xs text-muted-foreground">Left margin (px)</Label>
            <Input type="number" value={settings.pageMarginLeft ?? settings.pageMargin} onChange={(e) => update("pageMarginLeft", Number(e.target.value))} className="h-7 text-xs" min={0} max={120} />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs text-muted-foreground">Right margin (px)</Label>
            <Input type="number" value={settings.pageMarginRight ?? settings.pageMargin} onChange={(e) => update("pageMarginRight", Number(e.target.value))} className="h-7 text-xs" min={0} max={120} />
          </div>
        </div>
      </div>
    </div>
  )
}
