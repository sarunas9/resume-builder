"use client"

import type { Resume } from "@/lib/types"

type ResumePreviewProps = {
  resume: Resume
  containerId?: string
}

export default function ResumePreview({ resume, containerId = "print-area" }: ResumePreviewProps) {
  const s = resume.settings
  const marginLeft = s.pageMarginLeft ?? s.pageMargin
  const marginRight = s.pageMarginRight ?? s.pageMargin
  const itemSpacing = s.itemSpacing ?? 10
  const experience = (resume.experience || []).filter(Boolean)
  const education = (resume.education || []).filter(Boolean)
  const projects = (resume.projects || []).filter(Boolean)
  const bulletArray = (value: unknown): string[] => {
    if (Array.isArray(value)) return value.filter(Boolean).map((v) => String(v))
    if (typeof value === "string") {
      return value
        .split("\n")
        .map((s) => s.replace(/^[-•*]\s*/, "").trim())
        .filter(Boolean)
    }
    return []
  }
  const skillCategories = (resume.skills || [])
    .map((raw) => {
      const line = String(raw || "").trim()
      if (!line) return null
      const colon = line.indexOf(":")
      if (colon > 0) {
        return {
          name: line.slice(0, colon).trim(),
          items: line.slice(colon + 1).trim(),
        }
      }
      return { name: "", items: line }
    })
    .filter(Boolean) as { name: string; items: string }[]
  const headingStyle = {
    fontSize: `${s.headingSize}px`,
    fontWeight: 700,
    fontFamily: s.fontFamily,
  } as React.CSSProperties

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
        <h1 style={headingStyle}>{resume.name || resume.title}</h1>

        {(resume.contact?.email || resume.contact?.phone || resume.contact?.linkedin || resume.contact?.website) && (
          <div style={{ marginTop: "4px", marginBottom: `${s.sectionSpacing * 0.7}px`, color: "#333" }}>
            {resume.contact?.email && <span>{resume.contact.email}</span>}
            {resume.contact?.phone && <span>{resume.contact?.email ? " | " : ""}{resume.contact.phone}</span>}
            {resume.contact?.linkedin && (
              <span>
                {(resume.contact?.email || resume.contact?.phone) ? " | " : ""}
                <a href={resume.contact.linkedin} target="_blank" rel="noreferrer" style={{ textDecoration: "underline" }}>LinkedIn</a>
              </span>
            )}
            {resume.contact?.website && (
              <span>
                {(resume.contact?.email || resume.contact?.phone || resume.contact?.linkedin) ? " | " : ""}
                <a href={resume.contact.website} target="_blank" rel="noreferrer" style={{ textDecoration: "underline" }}>Website</a>
              </span>
            )}
          </div>
        )}

        {resume.summary && (
          <div style={{ marginBottom: `${s.sectionSpacing}px` }}>
            <h2 style={{ ...headingStyle, fontSize: `${s.headingSize * 0.85}px`, marginBottom: `${s.paragraphSpacing}px`, borderBottom: "1px solid #111", paddingBottom: "2px" }}>Summary</h2>
            <p style={{ margin: 0 }}>{resume.summary}</p>
          </div>
        )}

        {resume.skills.length > 0 && (
          <div style={{ marginBottom: `${s.sectionSpacing}px` }}>
            <h2 style={{ ...headingStyle, fontSize: `${s.headingSize * 0.85}px`, marginBottom: `${s.paragraphSpacing}px`, borderBottom: "1px solid #111", paddingBottom: "2px" }}>Skills</h2>
            <div style={{ margin: 0 }}>
              {skillCategories.map((cat, i) => (
                <p key={i} style={{ margin: `0 0 ${Math.max(2, s.paragraphSpacing * 0.35)}px 0` }}>
                  {cat.name ? <><strong>{cat.name}:</strong> {cat.items}</> : cat.items}
                </p>
              ))}
            </div>
          </div>
        )}

        {experience.length > 0 && (
          <div style={{ marginBottom: `${s.sectionSpacing}px` }}>
            <h2 style={{ ...headingStyle, fontSize: `${s.headingSize * 0.85}px`, marginBottom: `${s.paragraphSpacing}px`, borderBottom: "1px solid #111", paddingBottom: "2px" }}>Experience</h2>
            {experience.map((exp, i) => (
              <div key={exp.id || i} style={{ marginBottom: `${itemSpacing}px`, breakInside: "avoid" }}>
                <div style={{ display: "flex", justifyContent: "space-between", gap: "12px", alignItems: "baseline" }}>
                  <div style={{ fontWeight: 600 }}>{exp.role}</div>
                  <div style={{ whiteSpace: "nowrap", textAlign: "right" }}>{exp.startDate} &ndash; {exp.endDate}</div>
                </div>
                <div style={{ color: "#555", fontSize: `${s.bodySize * 0.95}px`, fontStyle: "italic" }}>{exp.company}</div>
                {bulletArray(exp.bullets).length > 0 && (
                  <ul style={{ margin: `${s.paragraphSpacing * 0.5}px 0 0 0`, paddingLeft: "18px", listStyleType: "disc", listStylePosition: "outside" }}>
                    {bulletArray(exp.bullets).map((b, j) => (
                      <li key={j} style={{ marginBottom: "2px" }}>{b}</li>
                    ))}
                  </ul>
                )}
              </div>
            ))}
          </div>
        )}

        {education.length > 0 && (
          <div style={{ marginBottom: `${s.sectionSpacing}px` }}>
            <h2 style={{ ...headingStyle, fontSize: `${s.headingSize * 0.85}px`, marginBottom: `${s.paragraphSpacing}px`, borderBottom: "1px solid #111", paddingBottom: "2px" }}>Education</h2>
            {education.map((edu, i) => (
              <div key={edu.id || i} style={{ marginBottom: `${itemSpacing}px`, breakInside: "avoid" }}>
                <div style={{ display: "flex", justifyContent: "space-between", gap: "12px", alignItems: "baseline" }}>
                  <div style={{ fontWeight: 600 }}>{edu.degree} in {edu.field}</div>
                  <div style={{ whiteSpace: "nowrap", textAlign: "right" }}>{edu.startDate} &ndash; {edu.endDate}</div>
                </div>
                <div style={{ color: "#555", fontSize: `${s.bodySize * 0.95}px`, fontStyle: "italic" }}>{edu.school}{edu.gpa ? ` | GPA: ${edu.gpa}` : ""}</div>
                {edu.coursework && (
                  <div style={{ marginTop: "2px" }}>{edu.coursework}</div>
                )}
              </div>
            ))}
          </div>
        )}

        {projects.length > 0 && (
          <div style={{ marginBottom: `${s.sectionSpacing}px` }}>
            <h2 style={{ ...headingStyle, fontSize: `${s.headingSize * 0.85}px`, marginBottom: `${s.paragraphSpacing}px`, borderBottom: "1px solid #111", paddingBottom: "2px" }}>Projects</h2>
            {projects.map((proj, i) => (
              <div key={proj.id || i} style={{ marginBottom: `${itemSpacing}px`, breakInside: "avoid" }}>
                <div style={{ fontWeight: 600 }}>{proj.name}{proj.url ? ` (${proj.url})` : ""}</div>
                {proj.description && <div style={{ color: "#555", fontSize: `${s.bodySize * 0.95}px` }}>{proj.description}</div>}
                {bulletArray(proj.bullets).length > 0 && (
                  <ul style={{ margin: `${s.paragraphSpacing * 0.5}px 0 0 0`, paddingLeft: "16px" }}>
                    {bulletArray(proj.bullets).map((b, j) => (
                      <li key={j} style={{ marginBottom: "2px" }}>{b}</li>
                    ))}
                  </ul>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
