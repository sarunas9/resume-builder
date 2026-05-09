"use client"

import type { ResumeSettings } from "@/lib/types"
import { DEFAULT_SETTINGS } from "@/lib/types"

type CoverLetterPreviewProps = {
  content: string
  name?: string
  settings?: ResumeSettings
  containerId?: string
}

export default function CoverLetterPreview({ content, name, settings, containerId = "print-area" }: CoverLetterPreviewProps) {
  const s = settings || DEFAULT_SETTINGS
  const marginLeft = s.pageMarginLeft ?? s.pageMargin
  const marginRight = s.pageMarginRight ?? s.pageMargin
  const paragraphs = content
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)

  return (
    <div id={containerId}>
      <div
        style={{
          fontFamily: s.fontFamily,
          fontSize: `${s.bodySize}px`,
          lineHeight: s.lineHeight,
          maxWidth: `${s.maxWidth}px`,
          margin: "0 auto",
          padding: `${s.pageMargin}px ${marginRight}px ${s.pageMargin}px ${marginLeft}px`,
          color: "#000",
          background: "#fff",
        }}
      >
        <h1 style={{ fontSize: `${s.headingSize}px`, marginBottom: `${s.sectionSpacing}px`, fontWeight: 700 }}>
          {name || "Cover Letter"}
        </h1>
        {paragraphs.length > 0 ? (
          paragraphs.map((p, i) => (
            <p key={i} style={{ margin: `0 0 ${s.paragraphSpacing}px 0` }}>
              {p}
            </p>
          ))
        ) : (
          <p style={{ margin: 0, color: "#666" }}>Write your cover letter to export it.</p>
        )}
      </div>
    </div>
  )
}
