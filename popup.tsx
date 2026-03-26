import "./src/styles/globals.css"

import {
  startTransition,
  useEffect,
  useMemo,
  useState,
  type ChangeEvent
} from "react"

import {
  extractJobDetailsFromPage,
  formatJobDetails
} from "./src/lib/job-extractor"
import { sendToClaude } from "./src/lib/claude"
import { downloadResumeDocx } from "./src/lib/docx-export"
import { parseResumeFile } from "./src/lib/resume-parser"
import {
  STORAGE_KEYS,
  loadFromStorage,
  removeFromStorage,
  saveToStorage
} from "./src/lib/storage"
import type {
  ExtractedJobDetails,
  StructuredResumeDocument
} from "./src/types/extension"

const DEFAULT_MODEL = "claude-3-5-sonnet-latest"
const DEFAULT_INSTRUCTIONS = `Rewrite the resume into a polished, ATS-friendly version tailored to the target job.
Keep all claims truthful to the source resume.
Strengthen bullet language, improve relevance, and preserve a professional tone.
Prefer concise bullets and clear section organization.`

const Popup = () => {
  const [apiKey, setApiKey] = useState("")
  const [persistApiKey, setPersistApiKey] = useState(true)
  const [claudeModel, setClaudeModel] = useState(DEFAULT_MODEL)
  const [instructions, setInstructions] = useState(DEFAULT_INSTRUCTIONS)
  const [jobDetails, setJobDetails] = useState("")
  const [jobMeta, setJobMeta] = useState<ExtractedJobDetails | null>(null)
  const [resumeFileName, setResumeFileName] = useState("")
  const [resumeText, setResumeText] = useState("")
  const [response, setResponse] = useState("")
  const [structuredResume, setStructuredResume] =
    useState<StructuredResumeDocument | null>(null)
  const [status, setStatus] = useState("Ready to capture a job page.")
  const [isCapturing, setIsCapturing] = useState(false)
  const [isDownloading, setIsDownloading] = useState(false)
  const [isUploading, setIsUploading] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)

  useEffect(() => {
    const loadState = async () => {
      const [
        storedApiKey,
        storedPersist,
        storedModel,
        storedInstructions,
        storedJobDetails,
        storedJobMeta,
        storedResumeText,
        storedResumeFileName
      ] = await Promise.all([
        loadFromStorage(STORAGE_KEYS.anthropicApiKey, ""),
        loadFromStorage(STORAGE_KEYS.persistApiKey, true),
        loadFromStorage(STORAGE_KEYS.claudeModel, DEFAULT_MODEL),
        loadFromStorage(STORAGE_KEYS.instructions, DEFAULT_INSTRUCTIONS),
        loadFromStorage(STORAGE_KEYS.jobDetails, ""),
        loadFromStorage<ExtractedJobDetails | null>(STORAGE_KEYS.jobMeta, null),
        loadFromStorage(STORAGE_KEYS.resumeText, ""),
        loadFromStorage(STORAGE_KEYS.resumeFileName, "")
      ])

      startTransition(() => {
        setApiKey(storedApiKey)
        setPersistApiKey(storedPersist)
        setClaudeModel(storedModel)
        setInstructions(storedInstructions)
        setJobDetails(storedJobDetails)
        setJobMeta(storedJobMeta)
        setResumeText(storedResumeText)
        setResumeFileName(storedResumeFileName)
      })
    }

    void loadState()
  }, [])

  const completionHint = useMemo(() => {
    const parts: string[] = []

    if (!jobDetails.trim()) {
      parts.push("capture a job page")
    }

    if (!resumeText.trim()) {
      parts.push("upload or paste a resume")
    }

    if (!apiKey.trim()) {
      parts.push("enter your Claude API key")
    }

    return parts.length > 0 ? `Next: ${parts.join(", ")}.` : "Everything is ready."
  }, [apiKey, jobDetails, resumeText])

  const captureCurrentJob = async () => {
    setIsCapturing(true)
    setStatus("Reading the active tab for job details...")

    try {
      const [tab] = await chrome.tabs.query({
        active: true,
        currentWindow: true
      })

      if (!tab?.id) {
        throw new Error("No active tab was found.")
      }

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
        setStatus("Job details captured from the current page.")
      })

      await saveToStorage({
        [STORAGE_KEYS.jobDetails]: formatted,
        [STORAGE_KEYS.jobMeta]: result
      })
    } catch (error) {
      setStatus(
        error instanceof Error
          ? error.message
          : "Unable to capture the active tab."
      )
    } finally {
      setIsCapturing(false)
    }
  }

  const persistPromptSettings = async () => {
    await saveToStorage({
      [STORAGE_KEYS.claudeModel]: claudeModel,
      [STORAGE_KEYS.instructions]: instructions
    })
  }

  const handleResumeUpload = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]

    if (!file) {
      return
    }

    setIsUploading(true)
    setStatus(`Parsing ${file.name}...`)

    try {
      const text = await parseResumeFile(file)

      startTransition(() => {
        setResumeFileName(file.name)
        setResumeText(text)
        setStatus("Resume uploaded and converted to text.")
      })

      await saveToStorage({
        [STORAGE_KEYS.resumeFileName]: file.name,
        [STORAGE_KEYS.resumeText]: text
      })
    } catch (error) {
      setStatus(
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
    setStatus("Resume removed from this extension.")

    await Promise.all([
      removeFromStorage(STORAGE_KEYS.resumeFileName),
      removeFromStorage(STORAGE_KEYS.resumeText)
    ])
  }

  const handleSubmit = async () => {
    if (!apiKey.trim()) {
      setStatus("Add a Claude API key before sending.")
      return
    }

    if (!jobDetails.trim()) {
      setStatus("Capture a job page or paste the job details first.")
      return
    }

    if (!resumeText.trim()) {
      setStatus("Upload or paste resume text before sending.")
      return
    }

    setIsSubmitting(true)
    setResponse("")
    setStructuredResume(null)
    setStatus("Sending job details and resume to Claude...")

    try {
      await saveToStorage({
        [STORAGE_KEYS.claudeModel]: claudeModel,
        [STORAGE_KEYS.instructions]: instructions,
        [STORAGE_KEYS.persistApiKey]: persistApiKey
      })

      if (persistApiKey) {
        await saveToStorage({
          [STORAGE_KEYS.anthropicApiKey]: apiKey
        })
      } else {
        await removeFromStorage(STORAGE_KEYS.anthropicApiKey)
      }

      const result = await sendToClaude({
        apiKey,
        instructions,
        jobDetails,
        model: claudeModel,
        resumeText
      })

      if (!result?.ok) {
        throw new Error(result?.error || "Claude did not return a response.")
      }

      setResponse(result.response ?? "")
      setStructuredResume(result.resumeDocument ?? null)
      setStatus("Rewritten resume received. You can download the DOCX now.")
    } catch (error) {
      setStatus(
        error instanceof Error ? error.message : "Claude request failed."
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleDownloadDocx = async () => {
    if (!structuredResume) {
      setStatus("Generate a rewritten resume before downloading a DOCX.")
      return
    }

    setIsDownloading(true)
    setStatus("Building the Word document...")

    try {
      const filename = await downloadResumeDocx(
        structuredResume,
        jobMeta?.company
      )

      setStatus(`DOCX download started: ${filename}`)
    } catch (error) {
      setStatus(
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
              Claude job-match assistant
            </h1>
            <p className="mt-2 text-sm leading-6 text-slate-600">
              Capture the current job page, add your resume, and send both to
              Claude from one popup.
            </p>
          </div>

          <div className="rounded-2xl border border-amber-200 bg-white/80 px-3 py-2 text-right text-[11px] font-medium uppercase tracking-[0.16em] text-slate-500">
            Chrome MV3
          </div>
        </div>

        <div className="mt-5 grid gap-4">
          <div>
            <label className="label" htmlFor="api-key">
              Claude API Key
            </label>
            <input
              className="field"
              id="api-key"
              onChange={(event) => setApiKey(event.target.value)}
              placeholder="sk-ant-..."
              type="password"
              value={apiKey}
            />
            <label className="mt-3 flex items-center gap-2 text-sm text-slate-600">
              <input
                checked={persistApiKey}
                className="h-4 w-4 rounded border-stone-300 text-ember focus:ring-ember"
                onChange={(event) => setPersistApiKey(event.target.checked)}
                type="checkbox"
              />
              Save the API key in local extension storage on this device
            </label>
          </div>

          <div>
            <label className="label" htmlFor="claude-model">
              Claude Model
            </label>
            <input
              className="field"
              id="claude-model"
              onChange={(event) => setClaudeModel(event.target.value)}
              onBlur={() => void persistPromptSettings()}
              placeholder="claude-3-5-sonnet-latest"
              value={claudeModel}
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
              Rewrite Instructions
            </label>
            <textarea
              className="field min-h-[120px] resize-y"
              id="instructions"
              onChange={(event) => setInstructions(event.target.value)}
              onBlur={() => void persistPromptSettings()}
              value={instructions}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <button
              className="button-primary"
              disabled={isSubmitting}
              onClick={handleSubmit}
              type="button">
              {isSubmitting ? "Rewriting..." : "Rewrite Resume"}
            </button>

            <button
              className="button-secondary"
              disabled={!structuredResume || isDownloading}
              onClick={handleDownloadDocx}
              type="button">
              {isDownloading ? "Preparing DOCX..." : "Download DOCX"}
            </button>
          </div>

          <div className="rounded-3xl border border-stone-200 bg-white/75 p-4 text-sm text-slate-600">
            <p className="font-medium text-ink">Status</p>
            <p className="mt-2 leading-6">{status}</p>
            <p className="mt-2 text-xs uppercase tracking-[0.16em] text-slate-400">
              {completionHint}
            </p>
          </div>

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

          {response ? (
            <div>
              <div className="mb-2 flex items-center justify-between gap-3">
                <p className="label mb-0">Structured Resume JSON</p>
                <span className="text-xs text-slate-500">
                  {response.length.toLocaleString()} chars
                </span>
              </div>
              <textarea
                className="field min-h-[220px] resize-y"
                readOnly
                value={response}
              />
            </div>
          ) : null}
        </div>
      </section>
    </main>
  )
}

export default Popup
