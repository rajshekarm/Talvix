import type {
  LLMProvider,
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
  openai: "gpt-5.4"
}

const RESUME_JSON_SCHEMA = {
  properties: {
    additionalSections: {
      items: {
        properties: {
          items: {
            items: {
              type: "string"
            },
            type: "array"
          },
          title: {
            type: "string"
          }
        },
        required: ["title", "items"],
        type: "object"
      },
      type: "array"
    },
    certifications: {
      items: {
        type: "string"
      },
      type: "array"
    },
    education: {
      items: {
        properties: {
          dateRange: {
            type: "string"
          },
          degree: {
            type: "string"
          },
          details: {
            items: {
              type: "string"
            },
            type: "array"
          },
          institution: {
            type: "string"
          },
          location: {
            type: "string"
          }
        },
        required: ["institution"],
        type: "object"
      },
      type: "array"
    },
    email: {
      type: "string"
    },
    experience: {
      items: {
        properties: {
          bullets: {
            items: {
              type: "string"
            },
            type: "array"
          },
          company: {
            type: "string"
          },
          dateRange: {
            type: "string"
          },
          location: {
            type: "string"
          },
          title: {
            type: "string"
          }
        },
        required: ["title", "company", "bullets"],
        type: "object"
      },
      type: "array"
    },
    fullName: {
      type: "string"
    },
    headline: {
      type: "string"
    },
    linkedin: {
      type: "string"
    },
    location: {
      type: "string"
    },
    phone: {
      type: "string"
    },
    portfolio: {
      type: "string"
    },
    projects: {
      items: {
        properties: {
          bullets: {
            items: {
              type: "string"
            },
            type: "array"
          },
          dateRange: {
            type: "string"
          },
          name: {
            type: "string"
          },
          subtitle: {
            type: "string"
          }
        },
        required: ["name", "bullets"],
        type: "object"
      },
      type: "array"
    },
    skills: {
      items: {
        properties: {
          category: {
            type: "string"
          },
          items: {
            items: {
              type: "string"
            },
            type: "array"
          }
        },
        required: ["category", "items"],
        type: "object"
      },
      type: "array"
    },
    summary: {
      type: "string"
    }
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

const asText = (value: unknown) =>
  typeof value === "string" ? value.trim() : ""

const asTextArray = (value: unknown) =>
  Array.isArray(value)
    ? value
        .map((item) => asText(item))
        .filter(Boolean)
    : []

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

            if (!title || items.length === 0) {
              return null
            }

            return { items, title }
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

            if (!institution) {
              return null
            }

            return {
              dateRange: asText(item.dateRange),
              degree: asText(item.degree),
              details: asTextArray(item.details),
              institution,
              location: asText(item.location)
            }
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

            if (!title || !company || bullets.length === 0) {
              return null
            }

            return {
              bullets,
              company,
              dateRange: asText(item.dateRange),
              location: asText(item.location),
              title
            }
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

            if (!name || bullets.length === 0) {
              return null
            }

            return {
              bullets,
              dateRange: asText(item.dateRange),
              name,
              subtitle: asText(item.subtitle)
            }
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

            if (!category || items.length === 0) {
              return null
            }

            return { category, items }
          })
          .filter(Boolean) as StructuredResumeDocument["skills"]
      : [],
    summary: asText(input.summary)
  }
}

const buildRewritePrompt = ({
  instructions,
  jobDetails,
  resumeText
}: ResumeRewriteRequestBody) =>
  [
    "Rewrite the candidate's resume so it is tailored to the target job while staying truthful to the provided resume.",
    "Do not invent employers, dates, degrees, certifications, or achievements that are not supported by the resume.",
    "Use strong ATS-friendly wording and concise bullets.",
    "Return only valid JSON that matches the requested schema.",
    "",
    "<rewrite_instructions>",
    instructions ||
      "Target the job closely, improve bullet quality, and preserve the candidate's facts.",
    "</rewrite_instructions>",
    "",
    "<job_details>",
    jobDetails,
    "</job_details>",
    "",
    "<resume>",
    resumeText,
    "</resume>"
  ].join("\n")

const systemPrompt =
  "You are an expert resume writer and recruiter. Tailor resumes to the target role while remaining strictly faithful to the candidate's real experience. Respond using the requested JSON schema only."

const parseStructuredResponse = (
  rawText: string
): ResumeRewriteResponseBody => {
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
  const resumeDocument = normalizeResumeDocument(parsed)

  if (!resumeDocument) {
    return {
      error: "The provider returned JSON, but it did not match the resume format.",
      ok: false,
      response: rawText,
      status: 422
    }
  }

  return {
    ok: true,
    response: JSON.stringify(resumeDocument, null, 2),
    resumeDocument
  }
}

const extractOpenAIText = (data: Record<string, unknown>) => {
  const directText = asText(data.output_text)

  if (directText) {
    return directText
  }

  const outputs = Array.isArray(data.output) ? data.output : []
  const chunks = outputs.flatMap((entry) => {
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

        if (typed.type === "output_text") {
          return asText(typed.text)
        }

        return ""
      })
      .filter(Boolean)
  })

  return chunks.join("\n").trim()
}

const extractGeminiText = (data: Record<string, unknown>) => {
  const candidates = Array.isArray(data.candidates) ? data.candidates : []
  const parts = candidates.flatMap((candidate) => {
    if (!candidate || typeof candidate !== "object") {
      return []
    }

    const content = (candidate as Record<string, unknown>).content

    if (!content || typeof content !== "object") {
      return []
    }

    const candidateParts = Array.isArray(
      (content as Record<string, unknown>).parts
    )
      ? (((content as Record<string, unknown>).parts as unknown[]) ?? [])
      : []

    return candidateParts
      .map((part) => {
        if (!part || typeof part !== "object") {
          return ""
        }

        return asText((part as Record<string, unknown>).text)
      })
      .filter(Boolean)
  })

  return parts.join("\n").trim()
}

const sendToClaude = async ({
  apiKey,
  instructions,
  jobDetails,
  model,
  provider,
  resumeText
}: ResumeRewriteRequestBody): Promise<ResumeRewriteResponseBody> => {
  const response = await fetch("https://api.anthropic.com/v1/messages", {
    body: JSON.stringify({
      max_tokens: 3200,
      messages: [
        {
          content: [
            {
              text: buildRewritePrompt({
                apiKey,
                instructions,
                jobDetails,
                model,
                provider,
                resumeText
              }),
              type: "text"
            }
          ],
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
        .filter((item) => {
          if (!item || typeof item !== "object") {
            return false
          }

          return (item as Record<string, unknown>).type === "text"
        })
        .map((item) => asText((item as Record<string, unknown>).text))
        .join("\n\n")
        .trim()
    : ""

  return parseStructuredResponse(content)
}

const sendToOpenAI = async ({
  apiKey,
  instructions,
  jobDetails,
  model,
  provider,
  resumeText
}: ResumeRewriteRequestBody): Promise<ResumeRewriteResponseBody> => {
  const response = await fetch("https://api.openai.com/v1/responses", {
    body: JSON.stringify({
      input: [
        {
          content: [
            {
              text: systemPrompt,
              type: "input_text"
            }
          ],
          role: "system"
        },
        {
          content: [
            {
              text: buildRewritePrompt({
                apiKey,
                instructions,
                jobDetails,
                model,
                provider,
                resumeText
              }),
              type: "input_text"
            }
          ],
          role: "user"
        }
      ],
      model,
      temperature: 0.2,
      text: {
        format: {
          name: "structured_resume_document",
          schema: RESUME_JSON_SCHEMA,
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

  if (!response.ok) {
    return {
      error:
        asText((data.error as Record<string, unknown> | undefined)?.message) ||
        asText(data.message) ||
        "OpenAI request failed unexpectedly.",
      ok: false,
      status: response.status
    }
  }

  return parseStructuredResponse(extractOpenAIText(data))
}

const sendToGemini = async ({
  apiKey,
  instructions,
  jobDetails,
  model,
  provider,
  resumeText
}: ResumeRewriteRequestBody): Promise<ResumeRewriteResponseBody> => {
  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
    {
      body: JSON.stringify({
        contents: [
          {
            parts: [
              {
                text: buildRewritePrompt({
                  apiKey,
                  instructions,
                  jobDetails,
                  model,
                  provider,
                  resumeText
                })
              }
            ],
            role: "user"
          }
        ],
        generationConfig: {
          responseJsonSchema: RESUME_JSON_SCHEMA,
          responseMimeType: "application/json",
          temperature: 0.2
        },
        systemInstruction: {
          parts: [
            {
              text: systemPrompt
            }
          ]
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

  if (!response.ok) {
    return {
      error:
        asText((data.error as Record<string, unknown> | undefined)?.message) ||
        asText(data.message) ||
        "Gemini request failed unexpectedly.",
      ok: false,
      status: response.status
    }
  }

  return parseStructuredResponse(extractGeminiText(data))
}

export const rewriteResumeWithProvider = async ({
  apiKey,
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
    if (provider === "openai") {
      return await sendToOpenAI({
        apiKey,
        instructions,
        jobDetails,
        model,
        provider,
        resumeText
      })
    }

    if (provider === "gemini") {
      return await sendToGemini({
        apiKey,
        instructions,
        jobDetails,
        model,
        provider,
        resumeText
      })
    }

    return await sendToClaude({
      apiKey,
      instructions,
      jobDetails,
      model,
      provider,
      resumeText
    })
  } catch (error) {
    return {
      error:
        error instanceof Error ? error.message : "Unknown provider request error.",
      ok: false,
      status: 500
    }
  }
}
