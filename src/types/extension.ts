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
export type WorkflowMode = "automatic" | "controlled"

export interface ResumeJobUnderstanding {
  atsKeywords: string[]
  mustHaves: string[]
  niceToHaves: string[]
  responsibilities: string[]
  seniority: string
  targetRole: string
}

export interface ResumeCandidateUnderstanding {
  evidenceToUse: string[]
  gapsOrRisks: string[]
  relevantExperience: string[]
  relevantStrengths: string[]
  transferableStrengths: string[]
}

export interface ResumeMatchPlan {
  alignsStrongly: string[]
  bulletsToMoveDown: string[]
  bulletsToMoveUp: string[]
  deEmphasize: string[]
  doNotClaim: string[]
  emphasize: string[]
  humanReviewChoices: string[]
  missingOrWeak: string[]
  rewriteFocus: string[]
}

export interface ResumeMatchAnalysis {
  candidateUnderstanding: ResumeCandidateUnderstanding
  jobUnderstanding: ResumeJobUnderstanding
  matchPlan: ResumeMatchPlan
}

export interface ResumeRewriteRequestBody {
  analysis?: ResumeMatchAnalysis
  apiKey: string
  humanGuidance?: string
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

export interface ResumeAnalysisRequestBody {
  apiKey: string
  instructions: string
  jobDetails: string
  model: string
  provider: LLMProvider
  resumeText: string
}

export interface ResumeAnalysisResponseBody {
  analysis?: ResumeMatchAnalysis
  error?: string
  ok: boolean
  response?: string
  status?: number
}
