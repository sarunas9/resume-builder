"use server"

import prisma from "./prisma"
import { Resume, CoverLetter, DEFAULT_RESUME, DEFAULT_COVER_LETTER } from "./types"
import { revalidatePath } from "next/cache"

function parseResume(data: string): Resume {
  return JSON.parse(data)
}

function serializeResume(resume: Omit<Resume, "id" | "createdAt" | "updatedAt"> & Partial<Pick<Resume, "id" | "createdAt" | "updatedAt">>): string {
  return JSON.stringify(resume)
}

export async function getResumes(): Promise<Resume[]> {
  const records = await prisma.resume.findMany({ orderBy: { createdAt: "desc" } })
  return records.map((r) => ({ ...parseResume(r.data), id: r.id, createdAt: r.createdAt.toISOString(), updatedAt: r.updatedAt.toISOString(), isReference: r.isReference }))
}

export async function getResume(id: string): Promise<Resume | null> {
  const record = await prisma.resume.findUnique({ where: { id } })
  if (!record) return null
  return { ...parseResume(record.data), id: record.id, createdAt: record.createdAt.toISOString(), updatedAt: record.updatedAt.toISOString(), isReference: record.isReference }
}

export async function createResume(title: string, sourceId?: string): Promise<Resume> {
  if (sourceId) {
    const source = await getResume(sourceId)
    if (source) {
      const { ...data } = source
      const record = await prisma.resume.create({
        data: { title, data: serializeResume({ ...data, title }), isReference: false },
      })
      revalidatePath("/")
      return { ...parseResume(record.data), id: record.id, createdAt: record.createdAt.toISOString(), updatedAt: record.updatedAt.toISOString(), isReference: record.isReference }
    }
  }
  const record = await prisma.resume.create({
    data: { title, data: serializeResume({ ...DEFAULT_RESUME, title }), isReference: false },
  })
  revalidatePath("/")
  return { ...parseResume(record.data), id: record.id, createdAt: record.createdAt.toISOString(), updatedAt: record.updatedAt.toISOString(), isReference: record.isReference }
}

export async function duplicateResume(id: string, newTitle: string): Promise<Resume> {
  return createResume(newTitle, id)
}

export async function renameResume(id: string, title: string): Promise<void> {
  await prisma.resume.update({ where: { id }, data: { title } })
  revalidatePath("/")
}

export async function deleteResume(id: string): Promise<void> {
  await prisma.resume.delete({ where: { id } })
  revalidatePath("/")
}

export async function updateResumeData(id: string, data: Partial<Omit<Resume, "id" | "createdAt" | "updatedAt">>): Promise<Resume> {
  const existing = await getResume(id)
  if (!existing) throw new Error("Resume not found")
  const { ...currentData } = existing
  const updated = { ...currentData, ...data }
  await prisma.resume.update({ where: { id }, data: { data: serializeResume(updated) } })
  revalidatePath("/")
  return { ...updated, id, createdAt: existing.createdAt, updatedAt: new Date().toISOString(), isReference: existing.isReference }
}

export async function setReference(id: string, isReference: boolean): Promise<void> {
  await prisma.resume.update({ where: { id }, data: { isReference } })
  revalidatePath("/")
}

export async function updateResumeTitle(id: string, title: string): Promise<void> {
  const existing = await getResume(id)
  if (!existing) throw new Error("Resume not found")
  const { ...currentData } = existing
  await prisma.resume.update({ where: { id }, data: { title, data: serializeResume({ ...currentData, title }) } })
  revalidatePath("/")
}

// Cover Letter actions

export async function getCoverLetters(): Promise<CoverLetter[]> {
  const records = await prisma.coverLetter.findMany({ orderBy: { createdAt: "desc" } })
  return records.map((r) => ({
    id: r.id,
    title: r.title,
    content: r.content,
    jobTitle: r.jobTitle,
    jobDescription: r.jobDescription,
    resumeId: r.resumeId,
    createdAt: r.createdAt.toISOString(),
    updatedAt: r.updatedAt.toISOString(),
  }))
}

export async function getCoverLetter(id: string): Promise<CoverLetter | null> {
  const record = await prisma.coverLetter.findUnique({ where: { id } })
  if (!record) return null
  return {
    id: record.id,
    title: record.title,
    content: record.content,
    jobTitle: record.jobTitle,
    jobDescription: record.jobDescription,
    resumeId: record.resumeId,
    createdAt: record.createdAt.toISOString(),
    updatedAt: record.updatedAt.toISOString(),
  }
}

export async function createCoverLetter(title: string): Promise<CoverLetter> {
  const record = await prisma.coverLetter.create({
    data: { title, content: "", jobTitle: "", jobDescription: "", resumeId: null },
  })
  revalidatePath("/")
  return {
    id: record.id,
    title: record.title,
    content: record.content,
    jobTitle: record.jobTitle,
    jobDescription: record.jobDescription,
    resumeId: record.resumeId,
    createdAt: record.createdAt.toISOString(),
    updatedAt: record.updatedAt.toISOString(),
  }
}

export async function duplicateCoverLetter(id: string, newTitle: string): Promise<CoverLetter> {
  const source = await getCoverLetter(id)
  if (!source) throw new Error("Cover letter not found")
  const record = await prisma.coverLetter.create({
    data: {
      title: newTitle,
      content: source.content,
      jobTitle: source.jobTitle,
      jobDescription: source.jobDescription,
      resumeId: source.resumeId,
    },
  })
  revalidatePath("/")
  return {
    id: record.id,
    title: record.title,
    content: record.content,
    jobTitle: record.jobTitle,
    jobDescription: record.jobDescription,
    resumeId: record.resumeId,
    createdAt: record.createdAt.toISOString(),
    updatedAt: record.updatedAt.toISOString(),
  }
}

export async function renameCoverLetter(id: string, title: string): Promise<void> {
  await prisma.coverLetter.update({ where: { id }, data: { title } })
  revalidatePath("/")
}

export async function deleteCoverLetter(id: string): Promise<void> {
  await prisma.coverLetter.delete({ where: { id } })
  revalidatePath("/")
}

export async function updateCoverLetterData(id: string, data: Partial<Omit<CoverLetter, "id" | "createdAt" | "updatedAt">>): Promise<void> {
  await prisma.coverLetter.update({ where: { id }, data })
  revalidatePath("/")
}
