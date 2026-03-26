export interface ExtractedJobDetails {
  company?: string
  description: string
  jobTitle?: string
  location?: string
  pageTitle: string
  salary?: string
  url: string
}

export type LLMProvider = "claude" | "openai" | "gemini"

export interface ResumeRewriteRequestBody {
  apiKey: string
  instructions: string
  jobDetails: string
  model: string
  provider: LLMProvider
  resumeText: string
}

export interface ResumeSkillGroup {
  category: string
  items: string[]
}

export interface ResumeExperienceItem {
  bullets: string[]
  company: string
  dateRange?: string
  location?: string
  title: string
}

export interface ResumeProjectItem {
  bullets: string[]
  dateRange?: string
  name: string
  subtitle?: string
}

export interface ResumeEducationItem {
  dateRange?: string
  degree?: string
  details?: string[]
  institution: string
  location?: string
}

export interface ResumeAdditionalSection {
  items: string[]
  title: string
}

export interface StructuredResumeDocument {
  additionalSections?: ResumeAdditionalSection[]
  certifications?: string[]
  education?: ResumeEducationItem[]
  email?: string
  experience?: ResumeExperienceItem[]
  fullName: string
  headline?: string
  linkedin?: string
  location?: string
  phone?: string
  portfolio?: string
  projects?: ResumeProjectItem[]
  skills?: ResumeSkillGroup[]
  summary?: string
}

export interface ResumeRewriteResponseBody {
  ok: boolean
  response?: string
  error?: string
  resumeDocument?: StructuredResumeDocument
  status?: number
}
