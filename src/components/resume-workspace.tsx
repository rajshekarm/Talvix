import "../styles/globals.css"

import {
  startTransition,
  useEffect,
  useMemo,
  useState,
  type ChangeEvent
} from "react"

import { downloadResumeDocx } from "../lib/docx-export"
import {
  analyzeResumeWithProvider,
  DEFAULT_MODELS,
  PROVIDER_LABELS,
  rewriteResumeWithProvider
} from "../lib/llm"
import {
  extractJobDetailsFromPage,
  formatJobDetails
} from "../lib/job-extractor"
import { parseResumeFile } from "../lib/resume-parser"
import {
  STORAGE_KEYS,
  loadFromStorage,
  removeFromStorage,
  saveToStorage
} from "../lib/storage"
import type {
  ExtractedJobDetails,
  LLMProvider,
  ResumeMatchAnalysis,
  StructuredResumeDocument,
  WorkflowMode
} from "../types/extension"

const DEFAULT_INSTRUCTIONS = `Rewrite the resume into a polished, ATS-friendly version tailored to the target job.
Keep all claims truthful to the source resume.
Strengthen bullet language, improve relevance, and preserve a professional tone.
Prefer concise bullets and clear section organization.`

const renderListCard = (title: string, items: string[]) => (
  <div className="rounded-3xl border border-stone-200 bg-white/75 p-4 text-sm text-slate-700">
    <p className="label mb-2">{title}</p>
    {items.length > 0 ? (
      <ul className="space-y-2 pl-5 text-sm leading-6 text-slate-700">
        {items.map((item, index) => (
          <li key={`${title}-${index}`} className="list-disc">
            {item}
          </li>
        ))}
      </ul>
    ) : (
      <p className="text-sm text-slate-500">No items yet.</p>
    )}
  </div>
)

const ResumeWorkspace = () => {
  const [provider, setProvider] = useState<LLMProvider>("claude")
  const [workflowMode, setWorkflowMode] = useState<WorkflowMode>("automatic")
  const [anthropicApiKey, setAnthropicApiKey] = useState("")
  const [openaiApiKey, setOpenaiApiKey] = useState("")
  const [geminiApiKey, setGeminiApiKey] = useState("")
  const [persistApiKey, setPersistApiKey] = useState(true)
  const [claudeModel, setClaudeModel] = useState(DEFAULT_MODELS.claude)
  const [openaiModel, setOpenaiModel] = useState(DEFAULT_MODELS.openai)
  const [geminiModel, setGeminiModel] = useState(DEFAULT_MODELS.gemini)
  const [instructions, setInstructions] = useState(DEFAULT_INSTRUCTIONS)
  const [humanGuidance, setHumanGuidance] = useState("")
  const [jobDetails, setJobDetails] = useState("")
  const [jobMeta, setJobMeta] = useState<ExtractedJobDetails | null>(null)
  const [resumeFileName, setResumeFileName] = useState("")
  const [resumeText, setResumeText] = useState("")
  const [analysis, setAnalysis] = useState<ResumeMatchAnalysis | null>(null)
  const [analysisResponse, setAnalysisResponse] = useState("")
  const [rewriteResponse, setRewriteResponse] = useState("")
  const [structuredResume, setStructuredResume] =
    useState<StructuredResumeDocument | null>(null)
  const [status, setStatus] = useState("Ready to capture a job page.")
  const [isAnalyzing, setIsAnalyzing] = useState(false)
  const [isCapturing, setIsCapturing] = useState(false)
  const [isDownloading, setIsDownloading] = useState(false)
  const [isUploading, setIsUploading] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)

  useEffect(() => {
    const loadState = async () => {
      const [
        storedAnthropicApiKey,
        storedProvider,
        storedWorkflowMode,
        storedPersist,
        storedClaudeModel,
        storedOpenAIKey,
        storedOpenAIModel,
        storedGeminiKey,
        storedGeminiModel,
        storedInstructions,
        storedHumanGuidance,
        storedJobDetails,
        storedJobMeta,
        storedResumeText,
        storedResumeFileName,
        storedAnalysis,
        storedAnalysisResponse,
        storedRewriteResponse,
        storedStructuredResume,
        storedStatus
      ] = await Promise.all([
        loadFromStorage(STORAGE_KEYS.anthropicApiKey, ""),
        loadFromStorage<LLMProvider>(STORAGE_KEYS.provider, "claude"),
        loadFromStorage<WorkflowMode>(STORAGE_KEYS.workflowMode, "automatic"),
        loadFromStorage(STORAGE_KEYS.persistApiKey, true),
        loadFromStorage(STORAGE_KEYS.claudeModel, DEFAULT_MODELS.claude),
        loadFromStorage(STORAGE_KEYS.openaiApiKey, ""),
        loadFromStorage(STORAGE_KEYS.openaiModel, DEFAULT_MODELS.openai),
        loadFromStorage(STORAGE_KEYS.geminiApiKey, ""),
        loadFromStorage(STORAGE_KEYS.geminiModel, DEFAULT_MODELS.gemini),
        loadFromStorage(STORAGE_KEYS.instructions, DEFAULT_INSTRUCTIONS),
        loadFromStorage(STORAGE_KEYS.humanGuidance, ""),
        loadFromStorage(STORAGE_KEYS.jobDetails, ""),
        loadFromStorage<ExtractedJobDetails | null>(STORAGE_KEYS.jobMeta, null),
        loadFromStorage(STORAGE_KEYS.resumeText, ""),
        loadFromStorage(STORAGE_KEYS.resumeFileName, ""),
        loadFromStorage<ResumeMatchAnalysis | null>(STORAGE_KEYS.analysis, null),
        loadFromStorage(STORAGE_KEYS.analysisResponse, ""),
        loadFromStorage(STORAGE_KEYS.rewriteResponse, ""),
        loadFromStorage<StructuredResumeDocument | null>(
          STORAGE_KEYS.structuredResume,
          null
        ),
        loadFromStorage(STORAGE_KEYS.status, "Ready to capture a job page.")
      ])

      startTransition(() => {
        setAnthropicApiKey(storedAnthropicApiKey)
        setProvider(storedProvider)
        setWorkflowMode(storedWorkflowMode)
        setPersistApiKey(storedPersist)
        setClaudeModel(storedClaudeModel)
        setOpenaiApiKey(storedOpenAIKey)
        setOpenaiModel(storedOpenAIModel)
        setGeminiApiKey(storedGeminiKey)
        setGeminiModel(storedGeminiModel)
        setInstructions(storedInstructions)
        setHumanGuidance(storedHumanGuidance)
        setJobDetails(storedJobDetails)
        setJobMeta(storedJobMeta)
        setResumeText(storedResumeText)
        setResumeFileName(storedResumeFileName)
        setAnalysis(storedAnalysis)
        setAnalysisResponse(storedAnalysisResponse)
        setRewriteResponse(storedRewriteResponse)
        setStructuredResume(storedStructuredResume)
        setStatus(storedStatus)
      })
    }

    void loadState()
  }, [])

  const currentApiKey =
    provider === "openai"
      ? openaiApiKey
      : provider === "gemini"
        ? geminiApiKey
        : anthropicApiKey

  const currentModel =
    provider === "openai"
      ? openaiModel
      : provider === "gemini"
        ? geminiModel
        : claudeModel

  const completionHint = useMemo(() => {
    const parts: string[] = []

    if (!jobDetails.trim()) {
      parts.push("capture a job page")
    }

    if (!resumeText.trim()) {
      parts.push("upload or paste a resume")
    }

    if (!currentApiKey.trim()) {
      parts.push(`enter your ${PROVIDER_LABELS[provider]} API key`)
    }

    if (
      workflowMode === "controlled" &&
      jobDetails.trim() &&
      resumeText.trim() &&
      currentApiKey.trim()
    ) {
      if (!analysis) {
        parts.push("run the analysis step")
      } else if (!humanGuidance.trim()) {
        parts.push("add your human guidance")
      }
    }

    return parts.length > 0 ? `Next: ${parts.join(", ")}.` : "Everything is ready."
  }, [
    analysis,
    currentApiKey,
    humanGuidance,
    jobDetails,
    provider,
    resumeText,
    workflowMode
  ])

  const setApiKeyForProvider = (nextValue: string) => {
    if (provider === "openai") {
      setOpenaiApiKey(nextValue)
      return
    }

    if (provider === "gemini") {
      setGeminiApiKey(nextValue)
      return
    }

    setAnthropicApiKey(nextValue)
  }

  const setModelForProvider = (nextValue: string) => {
    if (provider === "openai") {
      setOpenaiModel(nextValue)
      return
    }

    if (provider === "gemini") {
      setGeminiModel(nextValue)
      return
    }

    setClaudeModel(nextValue)
  }

  const persistPromptSettings = async () => {
    await saveToStorage({
      [STORAGE_KEYS.claudeModel]: claudeModel,
      [STORAGE_KEYS.geminiModel]: geminiModel,
      [STORAGE_KEYS.humanGuidance]: humanGuidance,
      [STORAGE_KEYS.instructions]: instructions,
      [STORAGE_KEYS.openaiModel]: openaiModel,
      [STORAGE_KEYS.provider]: provider,
      [STORAGE_KEYS.workflowMode]: workflowMode
    })
  }

  const persistActiveApiKey = async () => {
    if (!persistApiKey) {
      if (provider === "openai") {
        await removeFromStorage(STORAGE_KEYS.openaiApiKey)
      } else if (provider === "gemini") {
        await removeFromStorage(STORAGE_KEYS.geminiApiKey)
      } else {
        await removeFromStorage(STORAGE_KEYS.anthropicApiKey)
      }

      return
    }

    await saveToStorage(
      provider === "openai"
        ? { [STORAGE_KEYS.openaiApiKey]: currentApiKey }
        : provider === "gemini"
          ? { [STORAGE_KEYS.geminiApiKey]: currentApiKey }
          : { [STORAGE_KEYS.anthropicApiKey]: currentApiKey }
    )
  }

  const getCaptureTargetTab = async (): Promise<{ id: number; url: string }> => {
    let [tab] = await chrome.tabs.query({
      active: true,
      lastFocusedWindow: true
    })

    if (!tab?.id) {
      ;[tab] = await chrome.tabs.query({
        active: true
      })
    }

    if (!tab?.id || !tab.url) {
      throw new Error("No active browser tab was found to capture.")
    }

    if (
      tab.url.startsWith("chrome://") ||
      tab.url.startsWith("chrome-extension://") ||
      tab.url.startsWith("edge://") ||
      tab.url.startsWith("about:")
    ) {
      throw new Error(
        "This page cannot be captured. Open a normal job details page and try again."
      )
    }

    return {
      id: tab.id,
      url: tab.url
    }
  }

  const handleStatus = async (nextStatus: string) => {
    setStatus(nextStatus)

    await saveToStorage({
      [STORAGE_KEYS.status]: nextStatus
    })
  }

  const resetDerivedState = async () => {
    setAnalysis(null)
    setAnalysisResponse("")
    setStructuredResume(null)
    setRewriteResponse("")

    await saveToStorage({
      [STORAGE_KEYS.analysis]: null,
      [STORAGE_KEYS.analysisResponse]: "",
      [STORAGE_KEYS.rewriteResponse]: "",
      [STORAGE_KEYS.structuredResume]: null
    })
  }

  const captureCurrentJob = async () => {
    setIsCapturing(true)
    await handleStatus("Reading the active tab for job details...")

    try {
      const tab = await getCaptureTargetTab()

      const scriptResults = await chrome.scripting.executeScript({
        func: extractJobDetailsFromPage,
        target: { tabId: tab.id }
      })

      const result = scriptResults[0]?.result as ExtractedJobDetails | undefined

      if (!result?.description) {
        throw new Error("No job description text was detected on this page.")
      }

      const formatted = formatJobDetails(result)

      startTransition(() => {
        setJobMeta(result)
        setJobDetails(formatted)
      })

      await saveToStorage({
        [STORAGE_KEYS.jobDetails]: formatted,
        [STORAGE_KEYS.jobMeta]: result
      })

      await resetDerivedState()
      await handleStatus("Job details captured from the current page.")
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Unable to capture the active tab."

      await handleStatus(
        /Cannot access contents|Missing host permission|Frame with ID 0/.test(
          message
        )
          ? "Capture was blocked by page access permissions. Reload the extension after updating permissions, then try again on the job page."
          : message
      )
    } finally {
      setIsCapturing(false)
    }
  }

  const handleResumeUpload = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]

    if (!file) {
      return
    }

    setIsUploading(true)
    await handleStatus(`Parsing ${file.name}...`)

    try {
      const text = await parseResumeFile(file)

      startTransition(() => {
        setResumeFileName(file.name)
        setResumeText(text)
      })

      await saveToStorage({
        [STORAGE_KEYS.resumeFileName]: file.name,
        [STORAGE_KEYS.resumeText]: text
      })

      await resetDerivedState()
      await handleStatus("Resume uploaded and converted to text.")
    } catch (error) {
      await handleStatus(
        error instanceof Error
          ? error.message
          : "Unable to read the uploaded resume."
      )
    } finally {
      event.target.value = ""
      setIsUploading(false)
    }
  }

  const clearResume = async () => {
    setResumeFileName("")
    setResumeText("")
    await resetDerivedState()
    await handleStatus("Resume removed from this extension.")

    await Promise.all([
      removeFromStorage(STORAGE_KEYS.resumeFileName),
      removeFromStorage(STORAGE_KEYS.resumeText)
    ])
  }

  const validateCoreInputs = () => {
    if (!currentApiKey.trim()) {
      void handleStatus(`Add a ${PROVIDER_LABELS[provider]} API key before sending.`)
      return false
    }

    if (!jobDetails.trim()) {
      void handleStatus("Capture a job page or paste the job details first.")
      return false
    }

    if (!resumeText.trim()) {
      void handleStatus("Upload or paste resume text before sending.")
      return false
    }

    return true
  }

  const handleAnalyze = async () => {
    if (!validateCoreInputs()) {
      return
    }

    setIsAnalyzing(true)
    setAnalysis(null)
    setAnalysisResponse("")
    setStructuredResume(null)
    setRewriteResponse("")
    await saveToStorage({
      [STORAGE_KEYS.analysis]: null,
      [STORAGE_KEYS.analysisResponse]: "",
      [STORAGE_KEYS.rewriteResponse]: "",
      [STORAGE_KEYS.structuredResume]: null
    })
    await handleStatus(`Analyzing job match with ${PROVIDER_LABELS[provider]}...`)

    try {
      await persistPromptSettings()
      await persistActiveApiKey()

      const result = await analyzeResumeWithProvider({
        apiKey: currentApiKey,
        instructions,
        jobDetails,
        model: currentModel,
        provider,
        resumeText
      })

      if (!result.ok) {
        throw new Error(result.error || "Analysis did not return a response.")
      }

      const nextAnalysis = result.analysis ?? null
      const nextAnalysisResponse = result.response ?? ""

      setAnalysis(nextAnalysis)
      setAnalysisResponse(nextAnalysisResponse)

      await saveToStorage({
        [STORAGE_KEYS.analysis]: nextAnalysis,
        [STORAGE_KEYS.analysisResponse]: nextAnalysisResponse
      })

      await handleStatus(
        `${PROVIDER_LABELS[provider]} finished the analysis. Review the plan and add your decisions before generating the final resume.`
      )
    } catch (error) {
      await handleStatus(
        error instanceof Error ? error.message : "Analysis request failed."
      )
    } finally {
      setIsAnalyzing(false)
    }
  }

  const handleRewrite = async () => {
    if (!validateCoreInputs()) {
      return
    }

    if (workflowMode === "controlled" && !analysis) {
      await handleStatus("Run the analysis step first in controlled mode.")
      return
    }

    setIsSubmitting(true)
    setStructuredResume(null)
    setRewriteResponse("")
    await saveToStorage({
      [STORAGE_KEYS.rewriteResponse]: "",
      [STORAGE_KEYS.structuredResume]: null
    })
    await handleStatus(
      workflowMode === "controlled"
        ? `Generating the final resume from the approved plan with ${PROVIDER_LABELS[provider]}...`
        : `Rewriting the resume with ${PROVIDER_LABELS[provider]}...`
    )

    try {
      await persistPromptSettings()
      await persistActiveApiKey()

      const result = await rewriteResumeWithProvider({
        analysis: workflowMode === "controlled" ? analysis ?? undefined : undefined,
        apiKey: currentApiKey,
        humanGuidance: workflowMode === "controlled" ? humanGuidance : "",
        instructions,
        jobDetails,
        model: currentModel,
        provider,
        resumeText
      })

      if (!result.ok) {
        throw new Error(result.error || "The provider did not return a response.")
      }

      const nextRewriteResponse = result.response ?? ""
      const nextStructuredResume = result.resumeDocument ?? null

      setRewriteResponse(nextRewriteResponse)
      setStructuredResume(nextStructuredResume)

      await saveToStorage({
        [STORAGE_KEYS.rewriteResponse]: nextRewriteResponse,
        [STORAGE_KEYS.structuredResume]: nextStructuredResume
      })

      await handleStatus(
        `${PROVIDER_LABELS[provider]} returned the rewritten resume. You can download the DOCX now.`
      )
    } catch (error) {
      await handleStatus(
        error instanceof Error ? error.message : "Rewrite request failed."
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleDownloadDocx = async () => {
    if (!structuredResume) {
      await handleStatus("Generate a rewritten resume before downloading a DOCX.")
      return
    }

    setIsDownloading(true)
    await handleStatus("Building the Word document...")

    try {
      const filename = await downloadResumeDocx(
        structuredResume,
        jobMeta?.company
      )

      await handleStatus(`DOCX download started: ${filename}`)
    } catch (error) {
      await handleStatus(
        error instanceof Error
          ? error.message
          : "Unable to generate the DOCX file."
      )
    } finally {
      setIsDownloading(false)
    }
  }

  return (
    <main className="min-h-screen p-4 text-ink">
      <section className="panel relative overflow-hidden p-5">
        <div className="absolute inset-x-6 top-0 h-20 rounded-b-full bg-gradient-to-b from-ember/15 to-transparent blur-2xl" />

        <div className="relative flex items-start justify-between gap-4">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-ember">
              Resume Builder
            </p>
            <h1 className="mt-2 text-2xl font-semibold tracking-tight">
              Multi-LLM application workflow
            </h1>
            <p className="mt-2 text-sm leading-6 text-slate-600">
              Run a one-click automatic rewrite, or switch to a controlled
              human-in-the-loop flow with analysis, planning, and final
              generation.
            </p>
          </div>

          <div className="rounded-2xl border border-amber-200 bg-white/80 px-3 py-2 text-right text-[11px] font-medium uppercase tracking-[0.16em] text-slate-500">
            Chrome MV3
          </div>
        </div>

        <div className="mt-5 grid gap-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label" htmlFor="provider">
                LLM Provider
              </label>
              <select
                className="field"
                id="provider"
                onBlur={() => void persistPromptSettings()}
                onChange={(event) =>
                  setProvider(event.target.value as LLMProvider)
                }
                value={provider}>
                <option value="claude">Claude</option>
                <option value="openai">OpenAI</option>
                <option value="gemini">Gemini</option>
              </select>
            </div>

            <div>
              <label className="label" htmlFor="workflow-mode">
                Workflow Mode
              </label>
              <select
                className="field"
                id="workflow-mode"
                onBlur={() => void persistPromptSettings()}
                onChange={(event) =>
                  setWorkflowMode(event.target.value as WorkflowMode)
                }
                value={workflowMode}>
                <option value="automatic">Automatic</option>
                <option value="controlled">Controlled</option>
              </select>
            </div>
          </div>

          <div>
            <label className="label" htmlFor="api-key">
              {PROVIDER_LABELS[provider]} API Key
            </label>
            <input
              className="field"
              id="api-key"
              onChange={(event) => setApiKeyForProvider(event.target.value)}
              placeholder={
                provider === "openai"
                  ? "sk-..."
                  : provider === "gemini"
                    ? "AIza..."
                    : "sk-ant-..."
              }
              type="password"
              value={currentApiKey}
            />
            <label className="mt-3 flex items-center gap-2 text-sm text-slate-600">
              <input
                checked={persistApiKey}
                className="h-4 w-4 rounded border-stone-300 text-ember focus:ring-ember"
                onChange={(event) => setPersistApiKey(event.target.checked)}
                type="checkbox"
              />
              Save the active provider API key in local extension storage on this
              device
            </label>
          </div>

          <div>
            <label className="label" htmlFor="provider-model">
              {PROVIDER_LABELS[provider]} Model
            </label>
            <input
              className="field"
              id="provider-model"
              onChange={(event) => setModelForProvider(event.target.value)}
              onBlur={() => void persistPromptSettings()}
              placeholder={DEFAULT_MODELS[provider]}
              value={currentModel}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <button
              className="button-primary"
              disabled={isCapturing}
              onClick={captureCurrentJob}
              type="button">
              {isCapturing ? "Capturing..." : "Capture Job Page"}
            </button>

            <label className="button-secondary cursor-pointer">
              {isUploading ? "Uploading..." : "Upload Resume"}
              <input
                accept=".pdf,.txt,.md,.markdown"
                className="hidden"
                onChange={handleResumeUpload}
                type="file"
              />
            </label>
          </div>

          {jobMeta ? (
            <div className="rounded-3xl border border-amber-100 bg-amber-50/70 p-4 text-sm text-slate-700">
              <p className="font-semibold text-ink">
                {jobMeta.jobTitle || jobMeta.pageTitle}
              </p>
              <p className="mt-1 text-slate-600">
                {[jobMeta.company, jobMeta.location]
                  .filter(Boolean)
                  .join(" | ") || "No company/location metadata found"}
              </p>
            </div>
          ) : null}

          <div>
            <div className="mb-2 flex items-center justify-between gap-3">
              <label className="label mb-0" htmlFor="job-details">
                Job Details
              </label>
              <span className="text-xs text-slate-500">
                {jobDetails.length.toLocaleString()} chars
              </span>
            </div>
            <textarea
              className="field min-h-[150px] resize-y"
              id="job-details"
              onChange={(event) => setJobDetails(event.target.value)}
              onBlur={() =>
                void saveToStorage({
                  [STORAGE_KEYS.jobDetails]: jobDetails
                })
              }
              placeholder="Capture the active tab or paste a job description here."
              value={jobDetails}
            />
          </div>

          <div>
            <div className="mb-2 flex items-center justify-between gap-3">
              <label className="label mb-0" htmlFor="resume-text">
                Resume Text
              </label>
              <div className="flex items-center gap-3 text-xs text-slate-500">
                <span>{resumeFileName || "Manual paste"}</span>
                {resumeText ? (
                  <button
                    className="font-semibold text-ember"
                    onClick={clearResume}
                    type="button">
                    Clear
                  </button>
                ) : null}
              </div>
            </div>
            <textarea
              className="field min-h-[150px] resize-y"
              id="resume-text"
              onChange={(event) => setResumeText(event.target.value)}
              onBlur={() =>
                void saveToStorage({
                  [STORAGE_KEYS.resumeText]: resumeText
                })
              }
              placeholder="Upload a PDF/TXT resume or paste resume text here."
              value={resumeText}
            />
          </div>

          <div>
            <label className="label" htmlFor="instructions">
              Tailoring Instructions
            </label>
            <textarea
              className="field min-h-[120px] resize-y"
              id="instructions"
              onChange={(event) => setInstructions(event.target.value)}
              onBlur={() => void persistPromptSettings()}
              value={instructions}
            />
          </div>

          {workflowMode === "controlled" ? (
            <div>
              <label className="label" htmlFor="human-guidance">
                Human Guidance Before Rewrite
              </label>
              <textarea
                className="field min-h-[120px] resize-y"
                id="human-guidance"
                onChange={(event) => setHumanGuidance(event.target.value)}
                onBlur={() => void persistPromptSettings()}
                placeholder="Example: emphasize backend leadership, keep current summary shorter, do not lean too heavily on frontend work, include AWS and mentoring only where already supported by the resume."
                value={humanGuidance}
              />
            </div>
          ) : null}

          {workflowMode === "controlled" ? (
            <div className="grid grid-cols-3 gap-3">
              <button
                className="button-primary"
                disabled={isAnalyzing}
                onClick={handleAnalyze}
                type="button">
                {isAnalyzing ? "Analyzing..." : "Analyze Match"}
              </button>

              <button
                className="button-primary"
                disabled={isSubmitting || !analysis}
                onClick={handleRewrite}
                type="button">
                {isSubmitting ? "Generating..." : "Generate Final Resume"}
              </button>

              <button
                className="button-secondary"
                disabled={!structuredResume || isDownloading}
                onClick={handleDownloadDocx}
                type="button">
                {isDownloading ? "Preparing DOCX..." : "Download DOCX"}
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3">
              <button
                className="button-primary"
                disabled={isSubmitting}
                onClick={handleRewrite}
                type="button">
                {isSubmitting
                  ? `Rewriting with ${PROVIDER_LABELS[provider]}...`
                  : `Rewrite with ${PROVIDER_LABELS[provider]}`}
              </button>

              <button
                className="button-secondary"
                disabled={!structuredResume || isDownloading}
                onClick={handleDownloadDocx}
                type="button">
                {isDownloading ? "Preparing DOCX..." : "Download DOCX"}
              </button>
            </div>
          )}

          <div className="rounded-3xl border border-stone-200 bg-white/75 p-4 text-sm text-slate-600">
            <p className="font-medium text-ink">Status</p>
            <p className="mt-2 leading-6">{status}</p>
            <p className="mt-2 text-xs uppercase tracking-[0.16em] text-slate-400">
              {completionHint}
            </p>
          </div>

          {analysis ? (
            <section className="grid gap-4">
              <div className="rounded-3xl border border-sky-100 bg-sky-50/70 p-4 text-sm text-slate-700">
                <p className="font-semibold text-ink">
                  {analysis.jobUnderstanding.targetRole || "Target role"}
                </p>
                <p className="mt-1 text-slate-600">
                  Seniority: {analysis.jobUnderstanding.seniority || "Not clear"}
                </p>
                <p className="mt-3 text-xs uppercase tracking-[0.16em] text-slate-500">
                  Controlled analysis ready for review
                </p>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                {renderListCard(
                  "Job Must-Haves",
                  analysis.jobUnderstanding.mustHaves
                )}
                {renderListCard(
                  "ATS Keywords",
                  analysis.jobUnderstanding.atsKeywords
                )}
                {renderListCard(
                  "Relevant Strengths",
                  analysis.candidateUnderstanding.relevantStrengths
                )}
                {renderListCard(
                  "Evidence To Use",
                  analysis.candidateUnderstanding.evidenceToUse
                )}
                {renderListCard(
                  "Aligns Strongly",
                  analysis.matchPlan.alignsStrongly
                )}
                {renderListCard("Missing Or Weak", analysis.matchPlan.missingOrWeak)}
                {renderListCard("Emphasize", analysis.matchPlan.emphasize)}
                {renderListCard("De-Emphasize", analysis.matchPlan.deEmphasize)}
                {renderListCard(
                  "Bullets To Move Up",
                  analysis.matchPlan.bulletsToMoveUp
                )}
                {renderListCard(
                  "Bullets To Move Down",
                  analysis.matchPlan.bulletsToMoveDown
                )}
                {renderListCard("Do Not Claim", analysis.matchPlan.doNotClaim)}
                {renderListCard(
                  "Human Review Choices",
                  analysis.matchPlan.humanReviewChoices
                )}
              </div>
            </section>
          ) : null}

          {structuredResume ? (
            <div className="rounded-3xl border border-emerald-100 bg-emerald-50/70 p-4 text-sm text-slate-700">
              <p className="font-semibold text-ink">
                {structuredResume.fullName}
              </p>
              <p className="mt-1 text-slate-600">
                {structuredResume.headline || "Structured rewritten resume ready"}
              </p>
              <p className="mt-3 text-xs uppercase tracking-[0.16em] text-slate-500">
                Experience {structuredResume.experience?.length || 0} | Skills{" "}
                {structuredResume.skills?.length || 0} | Projects{" "}
                {structuredResume.projects?.length || 0} | Education{" "}
                {structuredResume.education?.length || 0}
              </p>
            </div>
          ) : null}

          {analysisResponse ? (
            <div>
              <div className="mb-2 flex items-center justify-between gap-3">
                <p className="label mb-0">Analysis JSON</p>
                <span className="text-xs text-slate-500">
                  {analysisResponse.length.toLocaleString()} chars
                </span>
              </div>
              <textarea
                className="field min-h-[220px] resize-y"
                readOnly
                value={analysisResponse}
              />
            </div>
          ) : null}

          {rewriteResponse ? (
            <div>
              <div className="mb-2 flex items-center justify-between gap-3">
                <p className="label mb-0">Rewritten Resume JSON</p>
                <span className="text-xs text-slate-500">
                  {rewriteResponse.length.toLocaleString()} chars
                </span>
              </div>
              <textarea
                className="field min-h-[220px] resize-y"
                readOnly
                value={rewriteResponse}
              />
            </div>
          ) : null}
        </div>
      </section>
    </main>
  )
}

export default ResumeWorkspace
