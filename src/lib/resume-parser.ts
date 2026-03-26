import { GlobalWorkerOptions, getDocument } from "pdfjs-dist"

GlobalWorkerOptions.workerSrc = new URL(
  "pdfjs-dist/build/pdf.worker.min.mjs",
  import.meta.url
).toString()

const normalizeWhitespace = (value: string) =>
  value
    .replace(/\u0000/g, "")
    .replace(/\r/g, "")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim()

const parsePdf = async (file: File) => {
  const data = await file.arrayBuffer()
  const pdf = await getDocument({ data }).promise
  const pages: string[] = []

  for (let index = 1; index <= pdf.numPages; index += 1) {
    const page = await pdf.getPage(index)
    const content = await page.getTextContent()
    const text = content.items
      .map((item) => ("str" in item ? item.str : ""))
      .join(" ")

    pages.push(text)
  }

  return normalizeWhitespace(pages.join("\n\n"))
}

const parseTextFile = async (file: File) => {
  const raw = await file.text()
  return normalizeWhitespace(raw)
}

export const parseResumeFile = async (file: File) => {
  const lowerName = file.name.toLowerCase()

  if (lowerName.endsWith(".pdf")) {
    return parsePdf(file)
  }

  if (
    lowerName.endsWith(".txt") ||
    lowerName.endsWith(".md") ||
    lowerName.endsWith(".markdown")
  ) {
    return parseTextFile(file)
  }

  throw new Error(
    "Unsupported resume format. Please upload a PDF, TXT, or Markdown file."
  )
}

