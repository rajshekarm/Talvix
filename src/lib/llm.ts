import type {
  LLMProvider,
  ResumeAnalysisRequestBody,
  ResumeAnalysisResponseBody,
  ResumeCandidateUnderstanding,
  ResumeJobUnderstanding,
  ResumeMatchAnalysis,
  ResumeMatchPlan,
  ResumeRewriteRequestBody,
  ResumeRewriteResponseBody,
  StructuredResumeDocument
} from "../types/extension"

export const PROVIDER_LABELS: Record<LLMProvider, string> = {
  claude: "Claude",
  gemini: "Gemini",
  openai: "OpenAI"
}

export const DEFAULT_MODELS: Record<LLMProvider, string> = {
  claude: "claude-sonnet-4-0",
  gemini: "gemini-2.5-flash",
  openai: "gpt-5"
}

const ANALYSIS_JSON_SCHEMA = {
  properties: {
    candidateUnderstanding: {
      properties: {
        evidenceToUse: { items: { type: "string" }, type: "array" },
        gapsOrRisks: { items: { type: "string" }, type: "array" },
        relevantExperience: { items: { type: "string" }, type: "array" },
        relevantStrengths: { items: { type: "string" }, type: "array" },
        transferableStrengths: { items: { type: "string" }, type: "array" }
      },
      required: [
        "relevantStrengths",
        "relevantExperience",
        "transferableStrengths",
        "evidenceToUse",
        "gapsOrRisks"
      ],
      type: "object"
    },
    jobUnderstanding: {
      properties: {
        atsKeywords: { items: { type: "string" }, type: "array" },
        mustHaves: { items: { type: "string" }, type: "array" },
        niceToHaves: { items: { type: "string" }, type: "array" },
        responsibilities: { items: { type: "string" }, type: "array" },
        seniority: { type: "string" },
        targetRole: { type: "string" }
      },
      required: [
        "targetRole",
        "seniority",
        "mustHaves",
        "niceToHaves",
        "responsibilities",
        "atsKeywords"
      ],
      type: "object"
    },
    matchPlan: {
      properties: {
        alignsStrongly: { items: { type: "string" }, type: "array" },
        bulletsToMoveDown: { items: { type: "string" }, type: "array" },
        bulletsToMoveUp: { items: { type: "string" }, type: "array" },
        deEmphasize: { items: { type: "string" }, type: "array" },
        doNotClaim: { items: { type: "string" }, type: "array" },
        emphasize: { items: { type: "string" }, type: "array" },
        humanReviewChoices: { items: { type: "string" }, type: "array" },
        missingOrWeak: { items: { type: "string" }, type: "array" },
        rewriteFocus: { items: { type: "string" }, type: "array" }
      },
      required: [
        "alignsStrongly",
        "missingOrWeak",
        "emphasize",
        "deEmphasize",
        "bulletsToMoveUp",
        "bulletsToMoveDown",
        "doNotClaim",
        "humanReviewChoices",
        "rewriteFocus"
      ],
      type: "object"
    }
  },
  required: ["jobUnderstanding", "candidateUnderstanding", "matchPlan"],
  type: "object"
} as const

const RESUME_JSON_SCHEMA = {
  properties: {
    additionalSections: {
      items: {
        properties: {
          items: { items: { type: "string" }, type: "array" },
          title: { type: "string" }
        },
        required: ["title", "items"],
        type: "object"
      },
      type: "array"
    },
    certifications: {
      items: { type: "string" },
      type: "array"
    },
    education: {
      items: {
        properties: {
          dateRange: { type: "string" },
          degree: { type: "string" },
          details: { items: { type: "string" }, type: "array" },
          institution: { type: "string" },
          location: { type: "string" }
        },
        required: ["institution"],
        type: "object"
      },
      type: "array"
    },
    email: { type: "string" },
    experience: {
      items: {
        properties: {
          bullets: { items: { type: "string" }, type: "array" },
          company: { type: "string" },
          dateRange: { type: "string" },
          location: { type: "string" },
          title: { type: "string" }
        },
        required: ["title", "company", "bullets"],
        type: "object"
      },
      type: "array"
    },
    fullName: { type: "string" },
    headline: { type: "string" },
    linkedin: { type: "string" },
    location: { type: "string" },
    phone: { type: "string" },
    portfolio: { type: "string" },
    projects: {
      items: {
        properties: {
          bullets: { items: { type: "string" }, type: "array" },
          dateRange: { type: "string" },
          name: { type: "string" },
          subtitle: { type: "string" }
        },
        required: ["name", "bullets"],
        type: "object"
      },
      type: "array"
    },
    skills: {
      items: {
        properties: {
          category: { type: "string" },
          items: { items: { type: "string" }, type: "array" }
        },
        required: ["category", "items"],
        type: "object"
      },
      type: "array"
    },
    summary: { type: "string" }
  },
  required: [
    "fullName",
    "skills",
    "experience",
    "projects",
    "education",
    "certifications",
    "additionalSections"
  ],
  type: "object"
} as const

const analysisShapeText = `{
  "jobUnderstanding": {
    "targetRole": "string",
    "seniority": "string",
    "mustHaves": ["string"],
    "niceToHaves": ["string"],
    "responsibilities": ["string"],
    "atsKeywords": ["string"]
  },
  "candidateUnderstanding": {
    "relevantStrengths": ["string"],
    "relevantExperience": ["string"],
    "transferableStrengths": ["string"],
    "evidenceToUse": ["string"],
    "gapsOrRisks": ["string"]
  },
  "matchPlan": {
    "alignsStrongly": ["string"],
    "missingOrWeak": ["string"],
    "emphasize": ["string"],
    "deEmphasize": ["string"],
    "bulletsToMoveUp": ["string"],
    "bulletsToMoveDown": ["string"],
    "doNotClaim": ["string"],
    "humanReviewChoices": ["string"],
    "rewriteFocus": ["string"]
  }
}`

const resumeShapeText = `{
  "fullName": "string",
  "headline": "string",
  "email": "string",
  "phone": "string",
  "location": "string",
  "linkedin": "string",
  "portfolio": "string",
  "summary": "string",
  "skills": [{ "category": "string", "items": ["string"] }],
  "experience": [{ "title": "string", "company": "string", "location": "string", "dateRange": "string", "bullets": ["string"] }],
  "projects": [{ "name": "string", "subtitle": "string", "dateRange": "string", "bullets": ["string"] }],
  "education": [{ "institution": "string", "degree": "string", "location": "string", "dateRange": "string", "details": ["string"] }],
  "certifications": ["string"],
  "additionalSections": [{ "title": "string", "items": ["string"] }]
}`

const asText = (value: unknown) =>
  typeof value === "string" ? value.trim() : ""

const asTextArray = (value: unknown) =>
  Array.isArray(value)
    ? value.map((item) => asText(item)).filter(Boolean)
    : []

const extractJsonCandidate = (rawResponse: string) => {
  const fencedMatch = rawResponse.match(/```(?:json)?\s*([\s\S]*?)```/i)
  const candidate = fencedMatch?.[1]?.trim() || rawResponse.trim()
  const firstBrace = candidate.indexOf("{")
  const lastBrace = candidate.lastIndexOf("}")

  if (firstBrace === -1 || lastBrace === -1 || lastBrace <= firstBrace) {
    return null
  }

  return candidate.slice(firstBrace, lastBrace + 1)
}

const normalizeJobUnderstanding = (value: unknown): ResumeJobUnderstanding => {
  const input = value && typeof value === "object"
    ? (value as Record<string, unknown>)
    : {}

  return {
    atsKeywords: asTextArray(input.atsKeywords),
    mustHaves: asTextArray(input.mustHaves),
    niceToHaves: asTextArray(input.niceToHaves),
    responsibilities: asTextArray(input.responsibilities),
    seniority: asText(input.seniority),
    targetRole: asText(input.targetRole)
  }
}

const normalizeCandidateUnderstanding = (
  value: unknown
): ResumeCandidateUnderstanding => {
  const input = value && typeof value === "object"
    ? (value as Record<string, unknown>)
    : {}

  return {
    evidenceToUse: asTextArray(input.evidenceToUse),
    gapsOrRisks: asTextArray(input.gapsOrRisks),
    relevantExperience: asTextArray(input.relevantExperience),
    relevantStrengths: asTextArray(input.relevantStrengths),
    transferableStrengths: asTextArray(input.transferableStrengths)
  }
}

const normalizeMatchPlan = (value: unknown): ResumeMatchPlan => {
  const input = value && typeof value === "object"
    ? (value as Record<string, unknown>)
    : {}

  return {
    alignsStrongly: asTextArray(input.alignsStrongly),
    bulletsToMoveDown: asTextArray(input.bulletsToMoveDown),
    bulletsToMoveUp: asTextArray(input.bulletsToMoveUp),
    deEmphasize: asTextArray(input.deEmphasize),
    doNotClaim: asTextArray(input.doNotClaim),
    emphasize: asTextArray(input.emphasize),
    humanReviewChoices: asTextArray(input.humanReviewChoices),
    missingOrWeak: asTextArray(input.missingOrWeak),
    rewriteFocus: asTextArray(input.rewriteFocus)
  }
}

const normalizeMatchAnalysis = (value: unknown): ResumeMatchAnalysis | null => {
  if (!value || typeof value !== "object") {
    return null
  }

  const input = value as Record<string, unknown>

  return {
    candidateUnderstanding: normalizeCandidateUnderstanding(
      input.candidateUnderstanding
    ),
    jobUnderstanding: normalizeJobUnderstanding(input.jobUnderstanding),
    matchPlan: normalizeMatchPlan(input.matchPlan)
  }
}

const normalizeResumeDocument = (
  value: unknown
): StructuredResumeDocument | null => {
  if (!value || typeof value !== "object") {
    return null
  }

  const input = value as Record<string, unknown>
  const fullName = asText(input.fullName) || "Candidate Name"

  return {
    additionalSections: Array.isArray(input.additionalSections)
      ? input.additionalSections
          .map((section) => {
            if (!section || typeof section !== "object") {
              return null
            }

            const item = section as Record<string, unknown>
            const title = asText(item.title)
            const items = asTextArray(item.items)

            return title && items.length > 0 ? { items, title } : null
          })
          .filter(Boolean) as StructuredResumeDocument["additionalSections"]
      : [],
    certifications: asTextArray(input.certifications),
    education: Array.isArray(input.education)
      ? input.education
          .map((entry) => {
            if (!entry || typeof entry !== "object") {
              return null
            }

            const item = entry as Record<string, unknown>
            const institution = asText(item.institution)

            return institution
              ? {
                  dateRange: asText(item.dateRange),
                  degree: asText(item.degree),
                  details: asTextArray(item.details),
                  institution,
                  location: asText(item.location)
                }
              : null
          })
          .filter(Boolean) as StructuredResumeDocument["education"]
      : [],
    email: asText(input.email),
    experience: Array.isArray(input.experience)
      ? input.experience
          .map((entry) => {
            if (!entry || typeof entry !== "object") {
              return null
            }

            const item = entry as Record<string, unknown>
            const title = asText(item.title)
            const company = asText(item.company)
            const bullets = asTextArray(item.bullets)

            return title && company && bullets.length > 0
              ? {
                  bullets,
                  company,
                  dateRange: asText(item.dateRange),
                  location: asText(item.location),
                  title
                }
              : null
          })
          .filter(Boolean) as StructuredResumeDocument["experience"]
      : [],
    fullName,
    headline: asText(input.headline),
    linkedin: asText(input.linkedin),
    location: asText(input.location),
    phone: asText(input.phone),
    portfolio: asText(input.portfolio),
    projects: Array.isArray(input.projects)
      ? input.projects
          .map((entry) => {
            if (!entry || typeof entry !== "object") {
              return null
            }

            const item = entry as Record<string, unknown>
            const name = asText(item.name)
            const bullets = asTextArray(item.bullets)

            return name && bullets.length > 0
              ? {
                  bullets,
                  dateRange: asText(item.dateRange),
                  name,
                  subtitle: asText(item.subtitle)
                }
              : null
          })
          .filter(Boolean) as StructuredResumeDocument["projects"]
      : [],
    skills: Array.isArray(input.skills)
      ? input.skills
          .map((entry) => {
            if (!entry || typeof entry !== "object") {
              return null
            }

            const item = entry as Record<string, unknown>
            const category = asText(item.category)
            const items = asTextArray(item.items)

            return category && items.length > 0 ? { category, items } : null
          })
          .filter(Boolean) as StructuredResumeDocument["skills"]
      : [],
    summary: asText(input.summary)
  }
}

const analysisSystemPrompt =
  "You are an expert recruiter and resume strategist. Analyze the target job and candidate resume, identify fit and gaps, and produce a grounded plan for a truthful resume rewrite. Respond using only the requested JSON shape."

const rewriteSystemPrompt =
  "You are an expert resume writer and recruiter. Tailor resumes to the target role while remaining strictly faithful to the candidate's real experience. Respond using only the requested JSON shape."

const buildAnalysisPrompt = ({
  instructions,
  jobDetails,
  resumeText
}: ResumeAnalysisRequestBody) =>
  [
    "Analyze the target job and the candidate resume before any rewrite.",
    "Focus on three stages:",
    "1. Understand the job.",
    "2. Understand the candidate.",
    "3. Produce a match plan for a truthful tailored resume.",
    "Return only valid JSON.",
    "",
    "Use this exact JSON shape:",
    analysisShapeText,
    "",
    "For matchPlan, explicitly cover:",
    "- what aligns strongly",
    "- what is missing or weak",
    "- which experiences should be emphasized",
    "- which experiences or bullet types should be moved down",
    "- what should not be claimed",
    "- which choices a human should review before the rewrite",
    "",
    "<extra_instructions>",
    instructions ||
      "Be practical, ATS-aware, and strict about truthfulness.",
    "</extra_instructions>",
    "",
    "<job_details>",
    jobDetails,
    "</job_details>",
    "",
    "<resume>",
    resumeText,
    "</resume>"
  ].join("\n")

const buildRewritePrompt = ({
  analysis,
  humanGuidance,
  instructions,
  jobDetails,
  resumeText
}: ResumeRewriteRequestBody) => {
  const sections = [
    "Rewrite the candidate's resume so it is tailored to the target job while staying truthful to the provided resume.",
    "Do not invent employers, dates, degrees, certifications, or achievements that are not supported by the resume.",
    "Use strong ATS-friendly wording and concise bullets.",
    "Return only valid JSON.",
    "",
    "Use this exact JSON shape:",
    resumeShapeText,
    "",
    "<rewrite_instructions>",
    instructions ||
      "Target the job closely, improve bullet quality, and preserve the candidate's facts.",
    "</rewrite_instructions>"
  ]

  if (analysis) {
    sections.push(
      "",
      "Use this approved analysis plan as guidance for the rewrite:",
      "<analysis_plan>",
      JSON.stringify(analysis, null, 2),
      "</analysis_plan>"
    )
  }

  if (humanGuidance?.trim()) {
    sections.push(
      "",
      "Follow these human decisions carefully as long as they remain truthful to the source resume:",
      "<human_guidance>",
      humanGuidance.trim(),
      "</human_guidance>"
    )
  }

  sections.push(
    "",
    "<job_details>",
    jobDetails,
    "</job_details>",
    "",
    "<resume>",
    resumeText,
    "</resume>"
  )

  return sections.join("\n")
}

const extractOpenAIText = (data: Record<string, unknown>) => {
  const directText = asText(data.output_text)

  if (directText) {
    return directText
  }

  const outputs = Array.isArray(data.output) ? data.output : []

  return outputs
    .flatMap((entry) => {
      if (!entry || typeof entry !== "object") {
        return []
      }

      const content = Array.isArray((entry as Record<string, unknown>).content)
        ? ((entry as Record<string, unknown>).content as unknown[])
        : []

      return content
        .map((item) => {
          if (!item || typeof item !== "object") {
            return ""
          }

          const typed = item as Record<string, unknown>
          return typed.type === "output_text" ? asText(typed.text) : ""
        })
        .filter(Boolean)
    })
    .join("\n")
    .trim()
}

const extractGeminiText = (data: Record<string, unknown>) => {
  const candidates = Array.isArray(data.candidates) ? data.candidates : []

  return candidates
    .flatMap((candidate) => {
      if (!candidate || typeof candidate !== "object") {
        return []
      }

      const content = (candidate as Record<string, unknown>).content

      if (!content || typeof content !== "object") {
        return []
      }

      const parts = Array.isArray((content as Record<string, unknown>).parts)
        ? ((content as Record<string, unknown>).parts as unknown[])
        : []

      return parts
        .map((part) => {
          if (!part || typeof part !== "object") {
            return ""
          }

          return asText((part as Record<string, unknown>).text)
        })
        .filter(Boolean)
    })
    .join("\n")
    .trim()
}

const sendStructuredPromptToProvider = async ({
  apiKey,
  model,
  provider,
  schema,
  schemaName,
  systemPrompt,
  userPrompt
}: {
  apiKey: string
  model: string
  provider: LLMProvider
  schema: Record<string, unknown>
  schemaName: string
  systemPrompt: string
  userPrompt: string
}): Promise<{
  error?: string
  ok: boolean
  status?: number
  text?: string
}> => {
  if (provider === "openai") {
    const response = await fetch("https://api.openai.com/v1/responses", {
      body: JSON.stringify({
        input: [
          {
            content: [{ text: systemPrompt, type: "input_text" }],
            role: "system"
          },
          {
            content: [{ text: userPrompt, type: "input_text" }],
            role: "user"
          }
        ],
        model,
        temperature: 0.2,
        text: {
          format: {
            name: schemaName,
            schema,
            strict: true,
            type: "json_schema"
          }
        }
      }),
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "content-type": "application/json"
      },
      method: "POST"
    })

    const data = (await response.json()) as Record<string, unknown>

    return response.ok
      ? { ok: true, text: extractOpenAIText(data) }
      : {
          error:
            asText((data.error as Record<string, unknown> | undefined)?.message) ||
            asText(data.message) ||
            "OpenAI request failed unexpectedly.",
          ok: false,
          status: response.status
        }
  }

  if (provider === "gemini") {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
      {
        body: JSON.stringify({
          contents: [
            {
              parts: [{ text: userPrompt }],
              role: "user"
            }
          ],
          generationConfig: {
            responseJsonSchema: schema,
            responseMimeType: "application/json",
            temperature: 0.2
          },
          systemInstruction: {
            parts: [{ text: systemPrompt }]
          }
        }),
        headers: {
          "content-type": "application/json",
          "x-goog-api-key": apiKey
        },
        method: "POST"
      }
    )

    const data = (await response.json()) as Record<string, unknown>

    return response.ok
      ? { ok: true, text: extractGeminiText(data) }
      : {
          error:
            asText((data.error as Record<string, unknown> | undefined)?.message) ||
            asText(data.message) ||
            "Gemini request failed unexpectedly.",
          ok: false,
          status: response.status
        }
  }

  const response = await fetch("https://api.anthropic.com/v1/messages", {
    body: JSON.stringify({
      max_tokens: 3200,
      messages: [
        {
          content: [{ text: userPrompt, type: "text" }],
          role: "user"
        }
      ],
      model,
      system: systemPrompt,
      temperature: 0.2
    }),
    headers: {
      "anthropic-dangerous-direct-browser-access": "true",
      "anthropic-version": "2023-06-01",
      "content-type": "application/json",
      "x-api-key": apiKey
    },
    method: "POST"
  })

  const data = (await response.json()) as Record<string, unknown>

  if (!response.ok) {
    return {
      error:
        asText((data.error as Record<string, unknown> | undefined)?.message) ||
        asText(data.message) ||
        "Claude request failed unexpectedly.",
      ok: false,
      status: response.status
    }
  }

  const content = Array.isArray(data.content)
    ? data.content
        .filter(
          (item) =>
            !!item &&
            typeof item === "object" &&
            (item as Record<string, unknown>).type === "text"
        )
        .map((item) => asText((item as Record<string, unknown>).text))
        .join("\n\n")
        .trim()
    : ""

  return { ok: true, text: content }
}

const parsePayload = <T,>(
  rawText: string,
  normalize: (value: unknown) => T | null,
  invalidMessage: string
) => {
  const jsonCandidate = extractJsonCandidate(rawText)

  if (!jsonCandidate) {
    return {
      error: "The provider did not return valid JSON output.",
      ok: false,
      response: rawText,
      status: 422
    }
  }

  const parsed = JSON.parse(jsonCandidate) as unknown
  const normalized = normalize(parsed)

  if (!normalized) {
    return {
      error: invalidMessage,
      ok: false,
      response: rawText,
      status: 422
    }
  }

  return {
    ok: true,
    parsed: normalized,
    response: JSON.stringify(normalized, null, 2)
  }
}

export const analyzeResumeWithProvider = async ({
  apiKey,
  instructions,
  jobDetails,
  model,
  provider,
  resumeText
}: ResumeAnalysisRequestBody): Promise<ResumeAnalysisResponseBody> => {
  if (!apiKey || !jobDetails || !resumeText) {
    return {
      error: "API key, job details, and resume text are all required.",
      ok: false,
      status: 400
    }
  }

  try {
    const providerResult = await sendStructuredPromptToProvider({
      apiKey,
      model,
      provider,
      schema: ANALYSIS_JSON_SCHEMA as unknown as Record<string, unknown>,
      schemaName: "resume_match_analysis",
      systemPrompt: analysisSystemPrompt,
      userPrompt: buildAnalysisPrompt({
        apiKey,
        instructions,
        jobDetails,
        model,
        provider,
        resumeText
      })
    })

    if (!providerResult.ok) {
      return providerResult
    }

    const parsed = parsePayload(
      providerResult.text ?? "",
      normalizeMatchAnalysis,
      "The provider returned JSON, but it did not match the analysis format."
    )

    return parsed.ok
      ? {
          analysis: parsed.parsed,
          ok: true,
          response: parsed.response
        }
      : parsed
  } catch (error) {
    return {
      error:
        error instanceof Error ? error.message : "Unknown analysis request error.",
      ok: false,
      status: 500
    }
  }
}

export const rewriteResumeWithProvider = async ({
  analysis,
  apiKey,
  humanGuidance,
  instructions,
  jobDetails,
  model,
  provider,
  resumeText
}: ResumeRewriteRequestBody): Promise<ResumeRewriteResponseBody> => {
  if (!apiKey || !jobDetails || !resumeText) {
    return {
      error: "API key, job details, and resume text are all required.",
      ok: false,
      status: 400
    }
  }

  try {
    const providerResult = await sendStructuredPromptToProvider({
      apiKey,
      model,
      provider,
      schema: RESUME_JSON_SCHEMA as unknown as Record<string, unknown>,
      schemaName: "structured_resume_document",
      systemPrompt: rewriteSystemPrompt,
      userPrompt: buildRewritePrompt({
        analysis,
        apiKey,
        humanGuidance,
        instructions,
        jobDetails,
        model,
        provider,
        resumeText
      })
    })

    if (!providerResult.ok) {
      return providerResult
    }

    const parsed = parsePayload(
      providerResult.text ?? "",
      normalizeResumeDocument,
      "The provider returned JSON, but it did not match the resume format."
    )

    return parsed.ok
      ? {
          ok: true,
          response: parsed.response,
          resumeDocument: parsed.parsed
        }
      : parsed
  } catch (error) {
    return {
      error:
        error instanceof Error ? error.message : "Unknown provider request error.",
      ok: false,
      status: 500
    }
  }
}
