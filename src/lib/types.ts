export type ResumeSettings = {
  fontFamily: string
  headingSize: number
  bodySize: number
  lineHeight: number
  paragraphSpacing: number
  sectionSpacing: number
  itemSpacing: number
  pageMargin: number
  pageMarginLeft: number
  pageMarginRight: number
  maxWidth: number
}

export type Contact = {
  email: string
  phone: string
  linkedin: string
  website: string
}

export type Experience = {
  id: string
  company: string
  role: string
  startDate: string
  endDate: string
  bullets: string[]
}

export type Education = {
  id: string
  school: string
  degree: string
  field: string
  coursework?: string
  startDate: string
  endDate: string
  gpa?: string
}

export type Project = {
  id: string
  name: string
  url?: string
  description: string
  bullets: string[]
}

export type Resume = {
  id: string
  title: string
  name: string
  contact: Contact
  summary: string
  skills: string[]
  experience: Experience[]
  education: Education[]
  projects: Project[]
  settings: ResumeSettings
  createdAt: string
  updatedAt: string
  isReference: boolean
}

export type ProposedEdit = {
  action?: "update_field" | "add_item" | "add_bullet"
  section: string
  original: string
  proposed: string
  index?: number
  field?: string
  bulletIndex?: number
  item?: Record<string, unknown>
}

export const DEFAULT_SETTINGS: ResumeSettings = {
  fontFamily: "Inter, system-ui, sans-serif",
  headingSize: 16,
  bodySize: 11,
  lineHeight: 1.4,
  paragraphSpacing: 6,
  sectionSpacing: 16,
  itemSpacing: 12,
  pageMargin: 48,
  pageMarginLeft: 12,
  pageMarginRight: 12,
  maxWidth: 640,
}

export type CoverLetter = {
  id: string
  title: string
  content: string
  jobTitle: string
  jobDescription: string
  resumeId: string | null
  createdAt: string
  updatedAt: string
}

export const DEFAULT_COVER_LETTER: Omit<CoverLetter, "id" | "createdAt" | "updatedAt"> = {
  title: "Untitled Cover Letter",
  content: "",
  jobTitle: "",
  jobDescription: "",
  resumeId: null,
}

export const DEFAULT_RESUME: Omit<Resume, "id" | "createdAt" | "updatedAt"> = {
  title: "Untitled CV",
  name: "",
  contact: {
    email: "",
    phone: "",
    linkedin: "",
    website: "",
  },
  summary: "",
  skills: [],
  experience: [],
  education: [],
  projects: [],
  settings: { ...DEFAULT_SETTINGS },
  isReference: false,
}
