const STORAGE_KEYS = {
  anthropicApiKey: "anthropicApiKey",
  claudeModel: "claudeModel",
  geminiApiKey: "geminiApiKey",
  geminiModel: "geminiModel",
  instructions: "instructions",
  jobDetails: "jobDetails",
  jobMeta: "jobMeta",
  openaiApiKey: "openaiApiKey",
  openaiModel: "openaiModel",
  persistApiKey: "persistApiKey",
  provider: "provider",
  resumeFileName: "resumeFileName",
  resumeText: "resumeText"
} as const

export { STORAGE_KEYS }

export const loadFromStorage = async <T,>(
  key: string,
  fallback: T
): Promise<T> => {
  const result = await chrome.storage.local.get(key)
  return (result[key] as T | undefined) ?? fallback
}

export const saveToStorage = async (
  values: Record<string, unknown>
): Promise<void> => {
  await chrome.storage.local.set(values)
}

export const removeFromStorage = async (key: string): Promise<void> => {
  await chrome.storage.local.remove(key)
}
