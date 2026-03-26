import type { ExtractedJobDetails } from "../types/extension"

export const extractJobDetailsFromPage = (): ExtractedJobDetails => {
  const clean = (value?: string | null) =>
    (value ?? "")
      .replace(/\u00a0/g, " ")
      .replace(/[ \t]+\n/g, "\n")
      .replace(/\n{3,}/g, "\n\n")
      .replace(/[ \t]{2,}/g, " ")
      .trim()

  const textFrom = (selector: string) =>
    clean(document.querySelector<HTMLElement>(selector)?.innerText)

  const firstMatch = (selectors: string[]) => {
    for (const selector of selectors) {
      const value = textFrom(selector)

      if (value) {
        return value
      }
    }

    return ""
  }

  const candidateSelectors = [
    "[data-testid*='job-description']",
    "[data-testid*='jobDescription']",
    "[data-automation*='jobDescription']",
    "[class*='job-description']",
    "[class*='jobDescription']",
    "[class*='description']",
    "[id*='job-description']",
    "[id*='jobDescription']",
    "main article",
    "article",
    "[role='main']",
    "main"
  ]

  const candidateTexts = candidateSelectors
    .map((selector) => textFrom(selector))
    .filter(Boolean)
    .sort((left, right) => right.length - left.length)

  const bodyText = clean(document.body?.innerText).slice(0, 16000)
  const description = candidateTexts[0] || bodyText

  const pageTitle = clean(document.title)
  const jobTitle =
    firstMatch([
      "h1",
      "[data-testid='job-title']",
      "[class*='job-title']",
      "[class*='top-card-layout__title']",
      "[class*='jobsearch-JobInfoHeader-title']"
    ]) || pageTitle

  const company = firstMatch([
    "[data-testid='inlineHeader-companyName']",
    "[data-testid='company-name']",
    "[class*='company']",
    "[class*='topcard__org-name-link']",
    "[class*='jobsearch-InlineCompanyRating']"
  ])

  const location = firstMatch([
    "[data-testid='job-location']",
    "[class*='location']",
    "[class*='topcard__flavor--bullet']",
    "[data-testid='jobsearch-JobInfoHeader-subtitle']"
  ])

  const salary = firstMatch([
    "[data-testid='job-salary']",
    "[class*='salary']",
    "[class*='compensation']",
    "[aria-label*='salary']"
  ])

  return {
    company,
    description,
    jobTitle,
    location,
    pageTitle,
    salary,
    url: window.location.href
  }
}

export const formatJobDetails = (job: ExtractedJobDetails) => {
  const sections = [
    `Job title: ${job.jobTitle || "Unknown"}`,
    `Company: ${job.company || "Unknown"}`,
    `Location: ${job.location || "Unknown"}`,
    `Salary: ${job.salary || "Not found"}`,
    `Page title: ${job.pageTitle}`,
    `URL: ${job.url}`,
    "",
    "Job description:",
    job.description
  ]

  return sections.join("\n")
}

